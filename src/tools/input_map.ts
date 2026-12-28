import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** InputMap binding definitions — NOT the runtime event shapes used by src/tools/input.ts. */
const MAP_EVENT = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("key"),
    keycode: z.string().optional(),
    physical_keycode: z.string().optional(),
    ctrl: z.boolean().default(false),
    shift: z.boolean().default(false),
    alt: z.boolean().default(false),
    meta: z.boolean().default(false),
  }),
  z.object({
    type: z.literal("mouse_button"),
    button_index: z.number().int().default(1),
  }),
  z.object({
    type: z.literal("joypad_button"),
    button_index: z.number().int().default(0),
  }),
  z.object({
    type: z.literal("joypad_motion"),
    axis: z.number().int().default(0),
    axis_value: z.number().default(1.0),
  }),
]);

export const tools: ToolDef[] = [
  defineTool({
    name: "get_input_actions",
    description:
      "List InputMap actions with their deadzone and bound events, optionally including builtin ui_* actions",
    params: z.object({
      filter: z.string().default(""),
      include_builtin: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "set_input_action",
    description:
      "Create or replace an InputMap action's bindings in project settings and in the live editor InputMap",
    params: z.object({
      action: z.string(),
      events: z.array(MAP_EVENT),
      deadzone: z.number().default(0.5),
    }),
  }),
];
