import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "find_unused_resources",
    description:
      "List resource files under a path that no scene, script or config file text-references — advisory only, uid:// and dynamic references are false positives, never auto-delete",
    params: z.object({
      path: z.string().default("res://"),
      include_addons: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "analyze_signal_flow",
    description:
      "Map every connected signal in the currently edited scene, grouped by emitter node with target and method",
    params: z.object({}),
  }),

  defineTool({
    name: "analyze_scene_complexity",
    description:
      "Report node count, max depth, per-class histogram, attached scripts and complexity warnings for a scene file or the edited scene",
    params: z.object({
      path: z.string().default(""),
    }),
  }),

  defineTool({
    name: "find_script_references",
    description:
      "Grep project scene, script, resource and config files for a case-sensitive substring and return file, 1-based line number and text",
    params: z.object({
      query: z.string(),
      path: z.string().default("res://"),
      include_addons: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "detect_circular_dependencies",
    description:
      "Detect cycles among scenes by parsing ext_resource scene references textually and return each cycle path",
    params: z.object({
      path: z.string().default("res://"),
      include_addons: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "get_project_statistics",
    description:
      "Summarize the project: file counts by extension, GDScript line count, scene and resource counts, autoloads and plugins",
    params: z.object({
      path: z.string().default("res://"),
      include_addons: z.boolean().default(false),
    }),
  }),
];
