import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "find_nodes_by_type",
    description:
      "Find nodes in the edited scene whose engine class matches a type, inheritance-aware — script class_name values do not match",
    params: z.object({
      type: z.string(),
      recursive: z.boolean().default(true),
    }),
  }),

  defineTool({
    name: "find_signal_connections",
    description:
      "List every signal connection in the edited scene as flat source, signal, target and method rows, optionally filtered by signal name or source path substring",
    params: z.object({
      signal_name: z.string().default(""),
      node_path: z.string().default(""),
    }),
  }),

  defineTool({
    name: "batch_set_property",
    description:
      "Set one property on every node of a given engine class in the edited scene, in a single undoable action",
    params: z.object({
      type: z.string(),
      property: z.string(),
      value: z.union([z.string(), z.number(), z.boolean()]),
    }),
  }),

  defineTool({
    name: "batch_add_nodes",
    description:
      "Add several nodes to the edited scene in one undoable action; a later entry may parent onto a node created by an earlier one",
    params: z.object({
      nodes: z
        .array(
          z.object({
            type: z.string(),
            parent_path: z.string().default("."),
            name: z.string().default(""),
            properties: z.record(z.string(), z.unknown()).default({}),
          }),
        )
        .min(1),
    }),
  }),

  defineTool({
    name: "find_node_references",
    description:
      "Search all project scene, script, resource and shader files for a substring and return matching files with up to 5 line numbers each",
    params: z.object({
      pattern: z.string(),
    }),
  }),

  defineTool({
    name: "get_scene_dependencies",
    description:
      "List the resources a scene or resource file depends on, with path, uid and type",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "cross_scene_set_property",
    description:
      "Set one property on every node of a given engine class across all scene files on disk; previews by default, requires force=true to write",
    params: z.object({
      type: z.string(),
      property: z.string(),
      value: z.union([z.string(), z.number(), z.boolean()]),
      path_filter: z.string().default("res://"),
      exclude_addons: z.boolean().default(true),
      force: z.boolean().default(false),
      dry_run: z.boolean().optional(),
    }),
  }),
];
