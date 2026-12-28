import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

const vec3 = z.object({ x: z.number(), y: z.number(), z: z.number() });

export const tools: ToolDef[] = [
  defineTool({
    name: "get_editor_errors",
    description:
      "Collect recent editor errors and warnings from the editor log file, script editor compile markers and the debugger Errors tab",
    params: z.object({
      max_lines: z.number().int().default(50),
    }),
  }),

  defineTool({
    name: "get_output_log",
    description:
      "Tail the editor's log file (user://logs/godot.log), keeping only lines containing a case-sensitive substring filter",
    params: z.object({
      max_lines: z.number().int().default(100),
      filter: z.string().default(""),
    }),
  }),

  defineTool({
    name: "get_editor_screenshot",
    description:
      "Capture a PNG screenshot of the Godot editor window; empty save_path returns base64, otherwise the image is written to disk",
    params: z.object({
      save_path: z.string().default(""),
    }),
    resultKind: "image",
    imageField: "image",
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "get_game_screenshot",
    description:
      "Capture a PNG screenshot of the running game's viewport; empty save_path returns base64, otherwise the image is written to disk",
    params: z.object({
      save_path: z.string().default(""),
    }),
    resultKind: "image",
    imageField: "image",
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "execute_editor_script",
    description:
      "Run GDScript in the editor process as the body of run(); call _mcp_print(v) to emit output and return a value to send it back; file and resource write APIs are refused unless allow_unsafe_editor_io is true",
    params: z.object({
      code: z.string(),
      allow_unsafe_editor_io: z.boolean().default(false),
    }),
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "clear_output",
    description:
      "Push old content out of view in the editor Output panel by printing blank lines (cosmetic only, nothing is deleted)",
    params: z.object({}),
  }),

  defineTool({
    name: "reload_plugin",
    description:
      "Reload the Godot MCP Bridge plugin; the WebSocket connection drops briefly and auto-reconnects",
    params: z.object({}),
  }),

  defineTool({
    name: "reload_project",
    description: "Trigger a rescan of the project filesystem in the editor",
    params: z.object({}),
  }),

  defineTool({
    name: "get_signals",
    description:
      "List every signal declared by a node in the open scene with its argument types and current connections",
    params: z.object({
      node_path: z.string(),
    }),
  }),

  defineTool({
    name: "compare_screenshots",
    description:
      "Compare two PNG images (res:// or user:// path, or raw base64) pixel by pixel and return the change count plus a red-highlighted diff image",
    params: z.object({
      image_a: z.string(),
      image_b: z.string(),
      threshold: z.number().int().default(10),
    }),
    resultKind: "image",
    imageField: "diff_image",
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "set_auto_dismiss",
    description:
      "Enable or disable automatic dismissal of blocking modal dialogs in the editor",
    params: z.object({
      enabled: z.boolean().default(true),
    }),
  }),

  defineTool({
    name: "get_editor_camera",
    description:
      "Get the 3D editor viewport camera global position, rotation in degrees, fov and clip planes",
    params: z.object({}),
  }),

  defineTool({
    name: "set_editor_camera",
    description:
      "Move the 3D editor viewport camera in world space; look_at is applied after rotation_degrees and overrides it",
    params: z.object({
      position: vec3.optional(),
      rotation_degrees: vec3.optional(),
      look_at: vec3.optional(),
      fov: z.number().optional(),
    }),
  }),
];
