import { MemoryStore, UpstashStore, type Store } from "./store.js";

export interface Config {
  publicUrl: string;
  adminPassword: string;
  bridgeToken: string;
  signingSecret: string;
  tokenVersion: string;
  categories: string[];
  store: Store;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const need = (name: string, min: number): string => {
    const v = env[name] ?? "";
    if (v.length < min) throw new Error(`${name} is missing or shorter than ${min} characters`);
    return v;
  };
  const url = env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN;
  let store: Store;
  if (url && token) store = new UpstashStore(url, token);
  else if (env.ALLOW_MEMORY_STORE === "1" && !env.VERCEL) store = new MemoryStore();
  else throw new Error("Redis is not configured (UPSTASH_REDIS_REST_URL / _TOKEN)");

  return {
    publicUrl: need("PUBLIC_URL", 8).replace(/\/+$/, ""),
    adminPassword: need("ADMIN_PASSWORD", 12),
    bridgeToken: need("BRIDGE_TOKEN", 32),
    signingSecret: need("SIGNING_SECRET", 32),
    tokenVersion: env.TOKEN_VERSION ?? "1",
    categories: (env.GODOT_TOOL_CATEGORIES ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    store,
  };
}
