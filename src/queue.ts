import type { Config } from "./config.js";
import { json } from "./oauth.js";
import { randomId, safeEqual } from "./security.js";
import { GodotError } from "./types.js";

const QUEUE = "gmcp:queue";
const DEVICE = "gmcp:device";
const MAX_QUEUE = 20;
const DEVICE_TTL = 45;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Job { id: string; method: string; params: unknown; deadline: number }

/** MCP side: enqueue one command and wait for the tablet's answer. */
export async function runCommand(c: Config, method: string, params: unknown, timeoutMs: number): Promise<unknown> {
  if (!(await c.store.get(DEVICE))) {
    throw new GodotError(-32003, "Godot editor not connected. Open Godot on the tablet and keep it in the foreground.");
  }
  const job: Job = { id: randomId(), method, params, deadline: Date.now() + timeoutMs };
  const length = await c.store.push(QUEUE, JSON.stringify(job), 600);
  if (length > MAX_QUEUE) {
    // The job is still in the list: mark it expired so it never runs.
    await c.store.set(`gmcp:cancel:${job.id}`, "1", 600);
    throw new GodotError(-32006, "Too many pending commands");
  }
  let delay = 150;
  while (Date.now() < job.deadline) {
    await sleep(delay);
    delay = Math.min(1000, Math.round(delay * 1.4));
    const raw = await c.store.getDel(`gmcp:result:${job.id}`);
    if (!raw) continue;
    const msg = JSON.parse(raw) as { result?: unknown; error?: { code?: number; message?: string } };
    if (msg.error) throw new GodotError(msg.error.code ?? -32603, msg.error.message ?? "Unknown error");
    return msg.result;
  }
  await c.store.set(`gmcp:cancel:${job.id}`, "1", 600);
  throw new GodotError(-32004, `Timed out after ${timeoutMs}ms: ${method}. The command may still have run; check before retrying.`);
}

const fromDevice = (req: Request, c: Config) =>
  safeEqual(req.headers.get("authorization") ?? "", `Bearer ${c.bridgeToken}`);

/** Godot side: heartbeat + take at most one command (delivered once). */
export async function poll(req: Request, c: Config): Promise<Response> {
  if (!fromDevice(req, c)) return json({ error: "unauthorized" }, 401);
  const body = (await req.json().catch(() => ({}))) as { heartbeat?: boolean };
  if (body.heartbeat) await c.store.set(DEVICE, "1", DEVICE_TTL);
  for (let i = 0; i < 5; i++) {
    const raw = await c.store.pop(QUEUE);
    if (!raw) break;
    const job = JSON.parse(raw) as Job;
    const ttl = job.deadline - Date.now();
    if (ttl <= 0 || (await c.store.get(`gmcp:cancel:${job.id}`))) continue;
    const lease = Math.ceil(ttl / 1000) + 30;
    await c.store.set(`gmcp:lease:${job.id}`, "1", lease);
    await c.store.set(DEVICE, "1", Math.max(DEVICE_TTL, lease));
    return json({ command: { id: job.id, method: job.method, params: job.params } });
  }
  return json({ command: null });
}

export async function result(req: Request, c: Config): Promise<Response> {
  if (!fromDevice(req, c)) return json({ error: "unauthorized" }, 401);
  const body = (await req.json().catch(() => null)) as { id?: unknown; result?: unknown; error?: unknown } | null;
  if (!body || typeof body.id !== "string") return json({ error: "bad request" }, 400);
  if (!(await c.store.getDel(`gmcp:lease:${body.id}`))) return json({ error: "unknown or expired command" }, 410);
  await c.store.set(`gmcp:result:${body.id}`, JSON.stringify({ result: body.result, error: body.error }), 120, true);
  await c.store.set(DEVICE, "1", DEVICE_TTL);
  return json({ ok: true });
}
