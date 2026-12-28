import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** Value params accept a constructor string ("Vector2(1, 2)", "#ff0000"), a number, or a bool. */
const treeValue = z.union([z.string(), z.number(), z.boolean()]);

export const tools: ToolDef[] = [
  defineTool({
    name: "create_animation_tree",
    description:
      "Add an active AnimationTree with a state machine root under a parent node and wire it to an AnimationPlayer",
    params: z.object({
      node_path: z.string(),
      anim_player: z.string().default(""),
      name: z.string().default("AnimationTree"),
    }),
  }),

  defineTool({
    name: "get_animation_tree_structure",
    description:
      "Dump an AnimationTree's root graph recursively: state machine states and transitions, blend tree nodes and connections",
    params: z.object({
      node_path: z.string(),
    }),
  }),

  defineTool({
    name: "add_state_machine_state",
    description:
      "Add a state (animation, blend tree or nested state machine) to an AnimationTree state machine at a graph position",
    params: z.object({
      node_path: z.string(),
      state_name: z.string(),
      state_machine_path: z.string().default(""),
      state_type: z.enum(["animation", "blend_tree", "state_machine"]).default("animation"),
      animation: z.string().default(""),
      position_x: z.number().default(0.0),
      position_y: z.number().default(0.0),
    }),
  }),

  defineTool({
    name: "remove_state_machine_state",
    description:
      "Remove a state from an AnimationTree state machine (Godot also drops transitions touching it; undo does not restore them)",
    params: z.object({
      node_path: z.string(),
      state_name: z.string(),
      state_machine_path: z.string().default(""),
    }),
  }),

  defineTool({
    name: "add_state_machine_transition",
    description:
      "Add a transition between two states (Start/End accepted) with switch mode, advance mode and an optional advance expression that needs advance_expression_base_node set on the AnimationTree",
    params: z.object({
      node_path: z.string(),
      from_state: z.string(),
      to_state: z.string(),
      state_machine_path: z.string().default(""),
      switch_mode: z.enum(["at_end", "immediate", "sync"]).default("immediate"),
      advance_mode: z.enum(["disabled", "enabled", "auto"]).default("enabled"),
      advance_expression: z.string().default(""),
      xfade_time: z.number().optional(),
    }),
  }),

  defineTool({
    name: "remove_state_machine_transition",
    description: "Remove the transition between two states of an AnimationTree state machine",
    params: z.object({
      node_path: z.string(),
      from_state: z.string(),
      to_state: z.string(),
      state_machine_path: z.string().default(""),
    }),
  }),

  defineTool({
    name: "set_blend_tree_node",
    description:
      "Add or replace a node inside a blend tree state and optionally wire its output into another node's input port",
    params: z.object({
      node_path: z.string(),
      blend_tree_state: z.string(),
      bt_node_name: z.string(),
      bt_node_type: z.enum([
        "Animation",
        "Add2",
        "Blend2",
        "Add3",
        "Blend3",
        "TimeScale",
        "TimeSeek",
        "Transition",
        "OneShot",
        "Sub2",
      ]),
      state_machine_path: z.string().default(""),
      animation: z.string().default(""),
      position_x: z.number().default(0.0),
      position_y: z.number().default(0.0),
      connect_to: z.string().default(""),
      connect_port: z.number().int().default(0),
    }),
  }),

  defineTool({
    name: "set_tree_parameter",
    description:
      "Set an AnimationTree parameter such as a condition or blend amount, auto-prefixing parameters/ when missing",
    params: z.object({
      node_path: z.string(),
      parameter: z.string(),
      value: treeValue,
    }),
  }),
];
