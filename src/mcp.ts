import { createMcpHandler, Server } from "@modelcontextprotocol/server";
import { z } from "zod";

import type { Config } from "./config.js";
import { formatError, formatResult } from "./format.js";
import { runCommand } from "./queue.js";
import { byName, categories } from "./registry.js";
import { GodotError } from "./types.js";

const READ_ONLY = /^(get_|list_|find_|search_|read_|analyze_|detect_)|^(validate_script|uid_to_project_path|project_path_to_uid)$/;

export function createHandler(c: Config) {
  const enabled = categories
    .filter((x) => c.categories.length === 0 || c.categories.includes(x.category))
    .flatMap((x) => x.tools);
  const tools = enabled.map((def) => {
    const schema = z.toJSONSchema(def.params, { io: "input" }) as Record<string, unknown>;
    delete schema["$schema"];
    return {
      name: def.name,
      description: def.description,
      inputSchema: schema as { type: "object" },
      annotations: { readOnlyHint: READ_ONLY.test(def.name), openWorldHint: false },
    };
  });
  const allowed = new Set(enabled.map((t) => t.name));

  return createMcpHandler(() => {
    const server = new Server({ name: "godot-mcp-cloud", version: "0.1.0" }, { capabilities: { tools: {} } });
    server.setRequestHandler("tools/list", async () => ({ tools }));
    server.setRequestHandler("tools/call", async (request) => {
      const name = request.params.name;
      const def = allowed.has(name) ? byName.get(name) : undefined;
      if (!def) return formatError(-32601, `Unknown tool: ${name}`);
      let params: unknown;
      try {
        params = def.params.parse(request.params.arguments ?? {});
      } catch (err) {
        const message = err instanceof z.ZodError
          ? err.issues.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ")
          : String(err);
        return formatError(-32602, message);
      }
      try {
        const timeout = Math.min(Math.max(def.timeoutMs ?? 60_000, 60_000), 280_000);
        return { content: formatResult(def, await runCommand(c, def.method ?? def.name, params, timeout)) };
      } catch (err) {
        if (err instanceof GodotError) return formatError(err.code, err.message);
        console.error("tool failed", name, err);
        return formatError(-32603, "Internal server error");
      }
    });
    return server;
  });
}
