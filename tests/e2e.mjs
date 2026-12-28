// End to end: OAuth -> MCP -> queue -> real Godot editor (headless). Set GODOT=/path/to/godot.
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { cpSync, mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

const PORT = 8787, base = `http://127.0.0.1:${PORT}`;
Object.assign(process.env, { ALLOW_MEMORY_STORE: "1", PUBLIC_URL: base, ADMIN_PASSWORD: "test-password-123",
  BRIDGE_TOKEN: "b".repeat(40), SIGNING_SECRET: "s".repeat(40) });
const api = (await import("../dist/api/index.js")).default;

const server = createServer(async (rq, rs) => {
  const chunks = []; for await (const c of rq) chunks.push(c);
  const url = new URL(rq.url, base); // mimic the vercel.json rewrite
  url.searchParams.set("__path", url.pathname.slice(1)); url.pathname = "/api/index";
  const res = await api.fetch(new Request(url, { method: rq.method, headers: rq.headers,
    body: ["GET", "HEAD"].includes(rq.method) ? undefined : Buffer.concat(chunks) }));
  rs.writeHead(res.status, Object.fromEntries(res.headers)); rs.end(Buffer.from(await res.arrayBuffer()));
}).listen(PORT);

let failed = 0;
const check = (name, ok, extra = "") => { if (!ok) failed++; console.log(`${ok ? "PASS" : "FAIL"} ${name} ${ok ? "" : extra}`); };
const post = (path, body, headers = {}) => fetch(base + path, { method: "POST", redirect: "manual", body, headers });
const form = { "content-type": "application/x-www-form-urlencoded" };

check("mcp without token is 401", (await post("/mcp", "{}")).status === 401);
check("bridge with bad token is 401", (await post("/bridge/poll", "{}", { authorization: "Bearer x" })).status === 401);
check("foreign redirect refused", (await post("/register", JSON.stringify({ redirect_uris: ["https://evil.example/cb"] }))).status === 400);
const cb = "https://claude.ai/api/mcp/auth_callback";
const { client_id } = await (await post("/register", JSON.stringify({ redirect_uris: [cb] }))).json();
const verifier = randomBytes(32).toString("base64url");
const authz = { client_id, redirect_uri: cb, state: "xyz", response_type: "code", code_challenge_method: "S256",
  code_challenge: createHash("sha256").update(verifier).digest("base64url") };
check("wrong password refused", (await post("/authorize", new URLSearchParams({ ...authz, password: "nope" }), form)).status === 401);
const redirect = await post("/authorize", new URLSearchParams({ ...authz, password: "test-password-123" }), form);
const code = new URL(redirect.headers.get("location")).searchParams.get("code");
const exchange = () => post("/token", new URLSearchParams({ grant_type: "authorization_code", client_id, redirect_uri: cb, code, code_verifier: verifier }), form);
const tokens = await (await exchange()).json();
check("token issued", !!tokens.access_token);
check("code is single use", (await exchange()).status === 400);
const refresh = () => post("/token", new URLSearchParams({ grant_type: "refresh_token", client_id, refresh_token: tokens.refresh_token }), form);
check("refresh works once", (await refresh()).status === 200 && (await refresh()).status === 400);

const connect = async (mode) => {
  const client = new Client({ name: "e2e", version: "1" }, mode ? { versionNegotiation: { mode } } : {});
  await client.connect(new StreamableHTTPClientTransport(new URL(base + "/mcp"),
    { requestInit: { headers: { authorization: `Bearer ${tokens.access_token}` } } }));
  return client;
};
const legacy = await connect();
check("174 tools listed (2025 protocol)", (await legacy.listTools()).tools.length === 174);
const modern = await connect({ pin: "2026-07-28" });
check("174 tools listed (2026-07-28 protocol)", (await modern.listTools()).tools.length === 174);
const call = async (name, args = {}, client = legacy) => {
  const r = await client.callTool({ name, arguments: args });
  return { error: !!r.isError, text: r.content.map((c) => c.text ?? `[${c.type}]`).join(" ").replace(/\s+/g, " ") };
};
check("offline editor reported", (await call("get_project_info")).text.includes("-32003"));

const project = mkdtempSync(join(tmpdir(), "gmcp-"));
cpSync("addons", join(project, "addons"), { recursive: true });
writeFileSync(join(project, "project.godot"), 'config_version=5\n\n[application]\nconfig/name="e2e"\nconfig/features=PackedStringArray("4.8")\n\n[rendering]\nrenderer/rendering_method="gl_compatibility"\n\n[editor_plugins]\nenabled=PackedStringArray("res://addons/godot_mcp_bridge/plugin.cfg")\n');
let log = "";
const startGodot = (level) => {
  const p = spawn(process.env.GODOT, ["--headless", "--editor", "--path", project], { env: { ...process.env,
    GODOT_MCP_URL: base, GODOT_MCP_TOKEN: process.env.BRIDGE_TOKEN, GODOT_MCP_LEVEL: String(level) } });
  p.stdout.on("data", (d) => (log += d)); p.stderr.on("data", (d) => (log += d));
  return p;
};
const online = async () => { for (let i = 0; i < 60; i++) { const r = await call("get_project_info"); if (!r.error) return r; await new Promise((s) => setTimeout(s, 1000)); } return { error: true, text: "never online" }; };
const expect = async (name, args, { error = false, contains = "" } = {}, client) => {
  const r = await call(name, args, client);
  check(`${name} ${JSON.stringify(args).slice(0, 60)}`, r.error === error && r.text.includes(contains), r.text.slice(0, 260));
};

let godot = startGodot(0);
check("Godot 4.8 editor connects", !(await online()).error, log.slice(-1500));
await expect("create_scene", { path: "res://a.tscn" }, { error: true, contains: "editing" });
godot.kill(); await new Promise((s) => godot.on("exit", s));

godot = startGodot(1); await online();
await new Promise((s) => setTimeout(s, 3000));
await expect("create_scene", { path: "res://main.tscn", root_type: "Node3D", root_name: "Main" });
check("scene exists on disk", existsSync(join(project, "main.tscn")));
await expect("open_scene", { path: "res://main.tscn" });
await expect("add_node", { type: "MeshInstance3D", name: "Cube", parent_path: "." });
await expect("get_scene_tree", {}, { contains: "Cube" }, modern);
await expect("save_scene", {});
check("node saved in .tscn", readFileSync(join(project, "main.tscn"), "utf8").includes("Cube"));
await expect("create_script", { path: "res://cube.gd", content: "extends MeshInstance3D\n\nfunc _ready() -> void:\n\tprint(\"hi\")\n" });
await expect("read_script", { path: "res://cube.gd" }, { contains: "extends MeshInstance3D" });
await expect("validate_script", { path: "res://cube.gd" });
await expect("get_project_settings", {});
await expect("create_script", { path: "res://t.gd", content: "@tool\nextends Node\n" }, { error: true, contains: "full" });
await expect("execute_editor_script", { code: "print(1)" }, { error: true, contains: "full" });
await expect("read_script", { path: "user://secret" }, { error: true, contains: "res://" });
await expect("read_script", { path: "res://../x.gd" }, { error: true, contains: "Parent" });
await expect("create_script", { path: "res://addons/godot_mcp_bridge/policy.gd", content: "extends Node" }, { error: true, contains: "protected" });
await expect("play_scene", { mode: "current" });
await new Promise((s) => setTimeout(s, 6000));
await expect("get_game_scene_tree", {}, { contains: "Cube" });
await expect("get_game_screenshot", { half_resolution: true }, { contains: "[image]" });
await expect("stop_scene", {});

godot.kill(); server.close();
if (failed) console.log(log.split("\n").filter((l) => /ERROR|WARNING|MCP/.test(l)).slice(-30).join("\n"));
console.log(failed ? `${failed} FAILED` : "ALL PASSED");
process.exit(failed ? 1 : 0);
