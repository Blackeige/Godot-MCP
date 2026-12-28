import { loadConfig, type Config } from "./config.js";
import { createHandler } from "./mcp.js";
import * as oauth from "./oauth.js";
import { poll, result } from "./queue.js";

const MAX_BODY = 4_000_000;

export function createApp(c: Config): (req: Request) => Promise<Response> {
  const mcp = createHandler(c);
  return async (req) => {
    const path = new URL(req.url).pathname.replace(/\/+$/, "") || "/";
    const post = req.method === "POST";
    if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY) return oauth.json({ error: "too large" }, 413);
    try {
      if (path === "/mcp") {
        if (!oauth.validAccessToken(req, c)) {
          return oauth.json({ error: "invalid_token" }, 401, {
            "www-authenticate": `Bearer resource_metadata="${c.publicUrl}/.well-known/oauth-protected-resource/mcp", scope="godot"`,
          });
        }
        return await mcp.fetch(req);
      }
      if (path.startsWith("/.well-known/oauth-protected-resource")) return oauth.json(oauth.resourceMetadata(c));
      if (path === "/.well-known/oauth-authorization-server") return oauth.json(oauth.serverMetadata(c));
      if (path === "/register" && post) return await oauth.register(req, c);
      if (path === "/authorize" && (post || req.method === "GET")) return await oauth.authorize(req, c);
      if (path === "/token" && post) return await oauth.token(req, c);
      if (path === "/bridge/poll" && post) return await poll(req, c);
      if (path === "/bridge/result" && post) return await result(req, c);
      if (path === "/") return oauth.json({ name: "godot-mcp-cloud", mcp: `${c.publicUrl}/mcp` });
      return oauth.json({ error: "not found" }, 404);
    } catch (err) {
      console.error(err);
      return oauth.json({ error: "server_error" }, 500);
    }
  };
}

let app: ((req: Request) => Promise<Response>) | undefined;

export async function handle(req: Request): Promise<Response> {
  try {
    app ??= createApp(loadConfig());
  } catch (err) {
    // Fail closed: report which setting is missing, never its value.
    return new Response(`Configuration error: ${(err as Error).message}`, { status: 500 });
  }
  return app(req);
}
