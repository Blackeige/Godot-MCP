import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "get_performance_monitors",
    description:
      "Dump raw Performance monitors of the editor process (not a running game); time_* in seconds except time_fps, memory and VRAM in bytes, optionally filtered by key prefix",
    params: z.object({
      category: z.string().default(""),
    }),
  }),

  defineTool({
    name: "get_editor_performance",
    description:
      "Get a compact performance digest of the editor process (not a running game): fps, frame time in ms, draw calls, node and orphan counts, memory in MB",
    params: z.object({}),
  }),
];
