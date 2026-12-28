import type { ToolDef } from "./types.js";

export interface TextContent {
  type: "text";
  text: string;
}
export interface ImageContent {
  type: "image";
  data: string;
  mimeType: string;
}
export type Content = TextContent | ImageContent;

/** Resolve a dot-path such as "a.b.c" inside an unknown value. */
function dotGet(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const key of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}

/** Compact "k=v" summary of the scalar siblings of the image field. */
function scalarSummary(result: unknown, imageField: string): string {
  if (result === null || typeof result !== "object") return "";
  const head = imageField.split(".")[0]!;
  const parts: string[] = [];
  for (const [k, v] of Object.entries(result as Record<string, unknown>)) {
    if (k === head) continue;
    if (v === null) {
      parts.push(`${k}=null`);
    } else if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      parts.push(`${k}=${String(v)}`);
    }
  }
  return parts.join(" ");
}

export function formatResult(def: ToolDef, result: unknown): Content[] {
  const kind = def.resultKind ?? "json";

  if (kind === "image") {
    const field = def.imageField;
    const data = field ? dotGet(result, field) : undefined;
    if (typeof data === "string" && data.length > 0) {
      const content: Content[] = [{ type: "image", data, mimeType: "image/png" }];
      const summary = scalarSummary(result, field!);
      if (summary) content.push({ type: "text", text: summary });
      return content;
    }
    // Missing / non-string image field degrades to text — never throws.
    return [{ type: "text", text: jsonText(def, result) }];
  }

  if (kind === "text") {
    if (result === null || result === undefined) {
      return [{ type: "text", text: `${def.name}: ok` }];
    }
    return [{ type: "text", text: String(result) }];
  }

  return [{ type: "text", text: jsonText(def, result) }];
}

function jsonText(def: ToolDef, result: unknown): string {
  if (result === null || result === undefined) return `${def.name}: ok`;
  try {
    const text = JSON.stringify(result, null, 2);
    return text === undefined ? `${def.name}: ok` : text;
  } catch {
    return String(result);
  }
}

/** Uniform MCP error payload: `[<code>] <message>` with isError. */
export function formatError(code: number, message: string): {
  isError: true;
  content: Content[];
} {
  return { isError: true, content: [{ type: "text", text: `[${code}] ${message}` }] };
}
