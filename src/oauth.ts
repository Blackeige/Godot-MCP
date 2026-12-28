import type { Config } from "./config.js";
import { randomId, safeEqual, sha256, sign, verify } from "./security.js";

const ACCESS_TTL = 3600;
const REFRESH_TTL = 30 * 24 * 3600;

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
const oauthError = (error: string, description: string, status = 400) =>
  json({ error, error_description: description }, status);

/** Only the callbacks of Claude, ChatGPT and local tools may receive codes. */
export function allowedRedirect(uri: string): boolean {
  let u: URL;
  try { u = new URL(uri); } catch { return false; }
  if (u.hash || u.username || u.password) return false;
  if (u.protocol === "http:") return ["127.0.0.1", "localhost"].includes(u.hostname);
  if (u.protocol !== "https:") return false;
  if (["claude.ai", "claude.com"].includes(u.host)) return u.pathname === "/api/mcp/auth_callback";
  if (u.host === "chatgpt.com") {
    return u.pathname === "/connector_platform_oauth_redirect" || u.pathname.startsWith("/connector/oauth/");
  }
  return false;
}

export const resourceMetadata = (c: Config) => ({
  resource: `${c.publicUrl}/mcp`,
  authorization_servers: [c.publicUrl],
  scopes_supported: ["godot"],
  bearer_methods_supported: ["header"],
});

export const serverMetadata = (c: Config) => ({
  issuer: c.publicUrl,
  authorization_endpoint: `${c.publicUrl}/authorize`,
  token_endpoint: `${c.publicUrl}/token`,
  registration_endpoint: `${c.publicUrl}/register`,
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  code_challenge_methods_supported: ["S256"],
  token_endpoint_auth_methods_supported: ["none"],
  authorization_response_iss_parameter_supported: true,
  scopes_supported: ["godot"],
});

export async function register(req: Request, c: Config): Promise<Response> {
  const body = (await req.json().catch(() => null)) as { redirect_uris?: unknown; client_name?: unknown } | null;
  const uris = body?.redirect_uris;
  if (!Array.isArray(uris) || uris.length === 0 || uris.length > 5 ||
      !uris.every((u) => typeof u === "string" && allowedRedirect(u))) {
    return oauthError("invalid_redirect_uri", "redirect_uris must be Claude, ChatGPT or localhost callbacks");
  }
  return json({
    client_id: sign({ typ: "client", uris }, c.signingSecret),
    redirect_uris: uris,
    token_endpoint_auth_method: "none",
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
  }, 201);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
const FIELDS = ["client_id", "redirect_uri", "state", "code_challenge", "code_challenge_method", "response_type"] as const;

function checkAuthorize(p: URLSearchParams, c: Config): string | null {
  const client = verify<{ typ: string; uris: string[] }>(p.get("client_id") ?? "", c.signingSecret);
  if (client?.typ !== "client") return "Unknown client";
  const uri = p.get("redirect_uri") ?? "";
  if (!client.uris.includes(uri) || !allowedRedirect(uri)) return "Redirect URI not registered";
  if (p.get("response_type") !== "code") return "Unsupported response_type";
  if (p.get("code_challenge_method") !== "S256" || !p.get("code_challenge")) return "PKCE S256 required";
  return null;
}

function page(p: URLSearchParams, message = "", status = 200): Response {
  const hidden = FIELDS.map((f) => `<input type="hidden" name="${f}" value="${esc(p.get(f) ?? "")}">`).join("");
  const target = esc(new URL(p.get("redirect_uri")!).host);
  return new Response(
    `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Godot MCP Cloud</title><body style="font-family:sans-serif;max-width:24rem;margin:2rem auto;padding:0 1rem">
<h1>Autoriser l’accès à Godot</h1><p>L’application à <b>${target}</b> demande à piloter votre éditeur.</p>
<p style="color:#b00">${esc(message)}</p><form method="post" action="/authorize">${hidden}
<input type="password" name="password" placeholder="Mot de passe administrateur" required style="width:100%;padding:.8rem">
<button style="width:100%;padding:.8rem;margin-top:.8rem">Autoriser</button></form></body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
        "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
        "referrer-policy": "no-referrer" } },
  );
}

export async function authorize(req: Request, c: Config): Promise<Response> {
  const p = req.method === "POST"
    ? new URLSearchParams(await req.text())
    : new URL(req.url).searchParams;
  const problem = checkAuthorize(p, c);
  if (problem) return oauthError("invalid_request", problem);
  if (req.method !== "POST") return page(p);

  const ip = (req.headers.get("x-forwarded-for") ?? "?").split(",")[0]!.trim();
  const attempts = await c.store.incr(`gmcp:login:${sha256(ip)}`, 900);
  const total = await c.store.incr("gmcp:login:all", 900);
  if (attempts > 10 || total > 50) return page(p, "Trop d’essais. Réessayez dans 15 minutes.", 429);
  if (!safeEqual(p.get("password") ?? "", c.adminPassword)) return page(p, "Mot de passe incorrect.", 401);

  const code = randomId();
  await c.store.set(`gmcp:code:${code}`, JSON.stringify({
    client: p.get("client_id"), uri: p.get("redirect_uri"), challenge: p.get("code_challenge"),
  }), 120);
  const to = new URL(p.get("redirect_uri")!);
  to.searchParams.set("code", code);
  if (p.get("state")) to.searchParams.set("state", p.get("state")!);
  to.searchParams.set("iss", c.publicUrl);
  return new Response(null, { status: 302, headers: { location: to.href } });
}

async function issue(c: Config, client: string): Promise<Response> {
  const now = Math.floor(Date.now() / 1000);
  const access = sign({ typ: "access", aud: `${c.publicUrl}/mcp`, ver: c.tokenVersion, exp: now + ACCESS_TTL }, c.signingSecret);
  const refresh = randomId(32);
  await c.store.set(`gmcp:refresh:${sha256(refresh)}`, JSON.stringify({ client, ver: c.tokenVersion }), REFRESH_TTL);
  return json({ access_token: access, token_type: "Bearer", expires_in: ACCESS_TTL, refresh_token: refresh, scope: "godot" });
}

export async function token(req: Request, c: Config): Promise<Response> {
  const p = new URLSearchParams(await req.text());
  const client = p.get("client_id") ?? "";
  if (p.get("grant_type") === "authorization_code") {
    const raw = await c.store.getDel(`gmcp:code:${p.get("code") ?? ""}`);
    const saved = raw ? (JSON.parse(raw) as { client: string; uri: string; challenge: string }) : null;
    const verifier = p.get("code_verifier") ?? "";
    if (!saved || saved.client !== client || saved.uri !== p.get("redirect_uri") ||
        !verifier || !safeEqual(sha256(verifier), saved.challenge)) {
      return oauthError("invalid_grant", "Invalid or expired code");
    }
    return issue(c, client);
  }
  if (p.get("grant_type") === "refresh_token") {
    const raw = await c.store.getDel(`gmcp:refresh:${sha256(p.get("refresh_token") ?? "")}`);
    const saved = raw ? (JSON.parse(raw) as { client: string; ver: string }) : null;
    if (!saved || saved.client !== client || saved.ver !== c.tokenVersion) {
      return oauthError("invalid_grant", "Invalid or expired refresh token");
    }
    return issue(c, client);
  }
  return oauthError("unsupported_grant_type", "Unsupported grant type");
}

export function validAccessToken(req: Request, c: Config): boolean {
  const m = /^Bearer (.+)$/i.exec(req.headers.get("authorization") ?? "");
  const t = m ? verify<{ typ: string; aud: string; ver: string }>(m[1]!, c.signingSecret) : null;
  return t?.typ === "access" && t.aud === `${c.publicUrl}/mcp` && t.ver === c.tokenVersion;
}
