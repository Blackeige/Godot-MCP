import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const randomId = (n = 24) => randomBytes(n).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("base64url");

export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
}

export function sign(payload: object, secret: string): string {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${createHmac("sha256", secret).update(body).digest("base64url")}`;
}

export function verify<T>(token: string, secret: string): T | null {
  const [body, mac, extra] = token.split(".");
  if (!body || !mac || extra !== undefined) return null;
  if (!safeEqual(mac, createHmac("sha256", secret).update(body).digest("base64url"))) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString()) as T & { exp?: number };
    return p.exp !== undefined && p.exp < Date.now() / 1000 ? null : p;
  } catch {
    return null;
  }
}
