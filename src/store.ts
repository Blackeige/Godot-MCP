/** Minimal key/value + list operations needed by the queue and OAuth. */
export interface Store {
  get(key: string): Promise<string | null>;
  /** Returns false when nx is set and the key already exists. */
  set(key: string, value: string, ttlSec: number, nx?: boolean): Promise<boolean>;
  getDel(key: string): Promise<string | null>;
  push(key: string, value: string, ttlSec: number): Promise<number>;
  pop(key: string): Promise<string | null>;
  incr(key: string, ttlSec: number): Promise<number>;
}

export class UpstashStore implements Store {
  constructor(private url: string, private token: string) {}

  private async cmd(...args: (string | number)[]): Promise<unknown> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { authorization: `Bearer ${this.token}`, "content-type": "application/json" },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(10_000),
    });
    const body = (await res.json()) as { result?: unknown; error?: string };
    if (!res.ok || body.error) throw new Error(`Redis error: ${body.error ?? res.status}`);
    return body.result;
  }

  async get(k: string) { return (await this.cmd("GET", k)) as string | null; }
  async set(k: string, v: string, ttl: number, nx = false) {
    return (await this.cmd("SET", k, v, "EX", ttl, ...(nx ? ["NX"] : []))) === "OK";
  }
  async getDel(k: string) { return (await this.cmd("GETDEL", k)) as string | null; }
  async push(k: string, v: string, ttl: number) {
    const n = (await this.cmd("RPUSH", k, v)) as number;
    await this.cmd("EXPIRE", k, ttl);
    return n;
  }
  async pop(k: string) { return (await this.cmd("LPOP", k)) as string | null; }
  async incr(k: string, ttl: number) {
    const n = (await this.cmd("INCR", k)) as number;
    if (n === 1) await this.cmd("EXPIRE", k, ttl);
    return n;
  }
}

/** Single-process store for local tests only. */
export class MemoryStore implements Store {
  private data = new Map<string, { v: string | string[]; exp: number }>();
  private live(k: string) {
    const e = this.data.get(k);
    if (e && e.exp < Date.now()) { this.data.delete(k); return undefined; }
    return e;
  }
  async get(k: string) { return (this.live(k)?.v as string) ?? null; }
  async set(k: string, v: string, ttl: number, nx = false) {
    if (nx && this.live(k)) return false;
    this.data.set(k, { v, exp: Date.now() + ttl * 1000 });
    return true;
  }
  async getDel(k: string) { const v = await this.get(k); this.data.delete(k); return v; }
  async push(k: string, v: string, ttl: number) {
    const list = (this.live(k)?.v as string[]) ?? [];
    list.push(v);
    this.data.set(k, { v: list, exp: Date.now() + ttl * 1000 });
    return list.length;
  }
  async pop(k: string) { return (this.live(k)?.v as string[] | undefined)?.shift() ?? null; }
  async incr(k: string, ttl: number) {
    const e = this.live(k);
    const n = Number(e?.v ?? 0) + 1;
    this.data.set(k, { v: String(n), exp: e?.exp ?? Date.now() + ttl * 1000 });
    return n;
  }
}
