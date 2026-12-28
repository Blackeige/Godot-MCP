import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "list_export_presets",
    description: "List the export presets in export_presets.cfg with platform, runnable and path",
    params: z.object({}),
  }),

  defineTool({
    name: "export_project",
    description:
      "Build the headless CLI command to export a preset (returns the command string, does not run the export)",
    params: z.object({
      preset_index: z.number().int().default(-1),
      preset_name: z.string().default(""),
      debug: z.boolean().default(true),
    }),
  }),

  defineTool({
    name: "get_export_info",
    description:
      "Get export environment info: Godot executable, project path and export templates directory",
    params: z.object({}),
  }),
];
