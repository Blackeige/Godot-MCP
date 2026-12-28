import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** scene — 10 tools (SPEC §6): create / open / save / delete / play scene files and inspect them. */
export const tools: ToolDef[] = [
  defineTool({
    name: "get_scene_tree",
    description:
      "Get the node tree of the currently edited scene as nested name/type/path/script records",
    params: z.object({
      max_depth: z.number().int().default(-1),
    }),
  }),

  defineTool({
    name: "get_scene_file_content",
    description: "Read the raw .tscn text of a scene file on disk",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "create_scene",
    description:
      "Create a new scene file on disk with the given root node type, without opening it in the editor",
    params: z.object({
      path: z.string(),
      root_type: z.string().default("Node2D"),
      root_name: z.string().default(""),
    }),
  }),

  defineTool({
    name: "open_scene",
    description: "Open an existing scene file in the editor and make it the edited scene",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "delete_scene",
    description: "Delete a scene file from disk together with its .import sidecar",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "add_scene_instance",
    description: "Instance a packed scene as a child node of the currently edited scene",
    params: z.object({
      scene_path: z.string(),
      parent_path: z.string().default("."),
      name: z.string().default(""),
    }),
  }),

  defineTool({
    name: "play_scene",
    description:
      "Run the project: mode 'main', 'current', or a res:// scene path to play that scene",
    params: z.object({
      mode: z.string().default("main"),
    }),
  }),

  defineTool({
    name: "stop_scene",
    description: "Stop the running game and clean up the bridge IPC temp files in its user dir",
    params: z.object({}),
  }),

  defineTool({
    name: "save_scene",
    description:
      "Save the currently edited scene, optionally to a new res:// path (save-as); refuses to overwrite a scene open in another inactive tab",
    params: z.object({
      path: z.string().default(""),
    }),
  }),

  defineTool({
    name: "get_scene_exports",
    description:
      "List every node's exported script variables in a scene file, with current values, Variant types and hints",
    params: z.object({
      path: z.string(),
    }),
  }),
];
