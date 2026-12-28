import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** Free-form property dict: name -> value in the frozen property value format (SPEC §3.4). */
const propsRecord = z.record(z.string(), z.unknown()).default({});

/** Generic scalar value; compound types travel as constructor strings ("Vector2(1, 2)", "#ff0000"). */
const scalarValue = z.union([z.string(), z.number(), z.boolean()]);

/** Control.LayoutPreset, 1:1 with the engine enum names. */
const anchorPresets = [
  "top_left",
  "top_right",
  "bottom_left",
  "bottom_right",
  "center_left",
  "center_top",
  "center_right",
  "center_bottom",
  "center",
  "left_wide",
  "top_wide",
  "right_wide",
  "bottom_wide",
  "vcenter_wide",
  "hcenter_wide",
  "full_rect",
] as const;

export const tools: ToolDef[] = [
  defineTool({
    name: "add_node",
    description:
      "Add a node of a ClassDB class or project class_name script under a parent in the edited scene",
    params: z.object({
      type: z.string(),
      parent_path: z.string().default("."),
      name: z.string().default(""),
      properties: propsRecord,
    }),
  }),

  defineTool({
    name: "delete_node",
    description: "Delete a node from the edited scene (the scene root cannot be deleted)",
    params: z.object({
      node_path: z.string(),
    }),
  }),

  defineTool({
    name: "duplicate_node",
    description: "Duplicate a node with its children under the same parent in the edited scene",
    params: z.object({
      node_path: z.string(),
      name: z.string().default(""),
    }),
  }),

  defineTool({
    name: "move_node",
    description: "Reparent a node to a new parent in the edited scene",
    params: z.object({
      node_path: z.string(),
      new_parent_path: z.string(),
    }),
  }),

  defineTool({
    name: "update_property",
    description:
      "Set one property on a node; compound values travel as constructor strings like Vector2(100, 200) or #ff0000",
    params: z.object({
      node_path: z.string(),
      property: z.string(),
      value: scalarValue,
    }),
  }),

  defineTool({
    name: "get_node_properties",
    description: "List a node's editor-visible properties, optionally filtered by name prefix",
    params: z.object({
      node_path: z.string(),
      category: z.string().default(""),
    }),
  }),

  defineTool({
    name: "add_resource",
    description: "Create a Resource subclass instance and assign it to a node property",
    params: z.object({
      node_path: z.string(),
      property: z.string(),
      resource_type: z.string(),
      resource_properties: propsRecord,
    }),
  }),

  defineTool({
    name: "set_anchor_preset",
    description: "Apply a Control layout anchor preset to a Control node",
    params: z.object({
      node_path: z.string(),
      preset: z.enum(anchorPresets),
      keep_offsets: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "rename_node",
    description: "Rename a node in the edited scene",
    params: z.object({
      node_path: z.string(),
      new_name: z.string(),
    }),
  }),

  defineTool({
    name: "connect_signal",
    description: "Connect a node signal to a method on a target node, persisted into the scene file",
    params: z.object({
      source_path: z.string(),
      signal_name: z.string(),
      target_path: z.string(),
      method_name: z.string(),
    }),
  }),

  defineTool({
    name: "disconnect_signal",
    description: "Disconnect a node signal from a method on a target node",
    params: z.object({
      source_path: z.string(),
      signal_name: z.string(),
      target_path: z.string(),
      method_name: z.string(),
    }),
  }),

  defineTool({
    name: "get_node_groups",
    description: "List the groups a node belongs to",
    params: z.object({
      node_path: z.string(),
    }),
  }),

  defineTool({
    name: "set_node_groups",
    description: "Set a node's full group membership, adding and removing to match the desired set",
    params: z.object({
      node_path: z.string(),
      groups: z.array(z.string()),
    }),
  }),

  defineTool({
    name: "find_nodes_in_group",
    description: "Find every node in the edited scene that belongs to a group",
    params: z.object({
      group: z.string(),
    }),
  }),

  defineTool({
    name: "get_editor_selection",
    description: "List the nodes currently selected in the editor scene tree",
    params: z.object({
      top_only: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "select_nodes",
    description:
      "Select nodes in the editor scene tree and optionally show them in the Inspector",
    params: z.object({
      node_paths: z.array(z.string()).optional(),
      node_path: z.string().optional(),
      mode: z.enum(["replace", "add", "remove"]).default("replace"),
      inspect: z.boolean().default(true),
      focus: z.boolean().optional(),
      inspector_only: z.boolean().default(false),
      for_property: z.string().default(""),
    }),
  }),

  defineTool({
    name: "clear_editor_selection",
    description: "Clear the editor scene tree selection",
    params: z.object({}),
  }),
];
