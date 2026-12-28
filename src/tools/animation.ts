import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** Value params accept a constructor string ("Vector2(1, 2)", "#ff0000"), a number, or a bool. */
const animValue = z.union([z.string(), z.number(), z.boolean()]);

export const tools: ToolDef[] = [
  defineTool({
    name: "list_animations",
    description:
      "List the animations in an AnimationPlayer's default library with length, loop mode and track count",
    params: z.object({
      node_path: z.string(),
    }),
  }),

  defineTool({
    name: "create_animation",
    description:
      "Create an empty Animation in an AnimationPlayer's default library with a length in seconds and a loop mode (0 none, 1 linear, 2 pingpong)",
    params: z.object({
      node_path: z.string(),
      name: z.string(),
      length: z.number().default(1.0),
      loop_mode: z.number().int().default(0),
    }),
  }),

  defineTool({
    name: "add_animation_track",
    description:
      "Append a track to an animation, targeting a node property path relative to the AnimationPlayer root node (e.g. Sprite2D:position)",
    params: z.object({
      node_path: z.string(),
      animation: z.string(),
      track_path: z.string(),
      track_type: z
        .enum([
          "value",
          "position_2d",
          "rotation_2d",
          "scale_2d",
          "method",
          "bezier",
          "blend_shape",
        ])
        .default("value"),
      update_mode: z.enum(["continuous", "discrete", "capture"]).optional(),
    }),
  }),

  defineTool({
    name: "set_animation_keyframe",
    description:
      "Insert or replace a keyframe at a time in seconds on an animation track, with an easing transition curve",
    params: z.object({
      node_path: z.string(),
      animation: z.string(),
      track_index: z.number().int().default(0),
      time: z.number().default(0),
      value: animValue,
      easing: z.number().default(1.0),
    }),
  }),

  defineTool({
    name: "get_animation_info",
    description:
      "Get one animation's length, loop mode, step and every track with its keyframe times, values and easings",
    params: z.object({
      node_path: z.string(),
      animation: z.string(),
    }),
  }),

  defineTool({
    name: "remove_animation",
    description: "Remove an animation from an AnimationPlayer's default library",
    params: z.object({
      node_path: z.string(),
      name: z.string(),
    }),
  }),
];
