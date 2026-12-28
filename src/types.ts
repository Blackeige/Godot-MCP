import { z } from "zod";

export interface ToolDef {
  /** MCP tool name == JSON-RPC method name on the wire. ^[a-z][a-z0-9_]*$ */
  name: string;
  /** One line, imperative, ends without period. */
  description: string;
  params: z.ZodTypeAny;
  /** Override wire method if it differs from name (rare; default: name). */
  method?: string;
  /** How to shape the MCP result. Default "json". */
  resultKind?: "json" | "text" | "image";
  /** Dot-path into the result object holding base64 PNG (resultKind "image"). */
  imageField?: string;
  /** Per-tool bridge timeout in ms. Default 30_000. Must exceed any editor-side internal timeout. */
  timeoutMs?: number;
}

export const defineTool = (def: ToolDef): ToolDef => def;

export class GodotError extends Error {
  constructor(
    public code: number,
    message: string,
    public data?: unknown,
  ) {
    super(message);
    this.name = "GodotError";
  }
}
