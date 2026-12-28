import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/**
 * Runtime input event shapes (FROZEN, mirror `services/mcp_input_service.gd`).
 * Flat x/y — never a nested `position` dict.
 */
const RUNTIME_EVENT = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("key"),
    keycode: z.string(),
    pressed: z.boolean().default(true),
    shift: z.boolean().default(false),
    ctrl: z.boolean().default(false),
    alt: z.boolean().default(false),
  }),
  z.object({
    type: z.literal("mouse_button"),
    button: z.number().int().default(1),
    pressed: z.boolean().default(true),
    double_click: z.boolean().default(false),
    x: z.number().default(0),
    y: z.number().default(0),
  }),
  z.object({
    type: z.literal("mouse_motion"),
    x: z.number().default(0),
    y: z.number().default(0),
    relative_x: z.number().default(0),
    relative_y: z.number().default(0),
    button_mask: z.number().int().default(0),
    // No default: the key must stay absent unless the caller passed it, so the
    // addon can auto-route drags (button_mask > 0) to _unhandled_input.
    unhandled: z.boolean().optional(),
  }),
  z.object({
    type: z.literal("action"),
    action: z.string(),
    pressed: z.boolean().default(true),
    strength: z.number().default(1.0),
  }),
]);

export const tools: ToolDef[] = [
  defineTool({
    name: "simulate_key",
    description:
      "Send a keyboard event to the running game by key name such as W, SPACE, ESCAPE or F1 (dropped if no game is running)",
    params: z.object({
      keycode: z.string(),
      pressed: z.boolean().default(true),
      shift: z.boolean().default(false),
      ctrl: z.boolean().default(false),
      alt: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "simulate_mouse_click",
    description:
      "Click a mouse button at viewport pixel x,y in the running game, auto-releasing so UI buttons fire (dropped if no game is running)",
    params: z.object({
      button: z.number().int().default(1),
      pressed: z.boolean().default(true),
      double_click: z.boolean().default(false),
      auto_release: z.boolean().default(true),
      x: z.number().default(0),
      y: z.number().default(0),
    }),
  }),

  defineTool({
    name: "simulate_mouse_move",
    description:
      "Move the mouse to viewport pixel x,y in the running game with an optional motion delta and held-button mask (dropped if no game is running)",
    params: z.object({
      x: z.number().default(0),
      y: z.number().default(0),
      relative_x: z.number().default(0),
      relative_y: z.number().default(0),
      button_mask: z.number().int().default(0),
      unhandled: z.boolean().optional(),
    }),
  }),

  defineTool({
    name: "simulate_action",
    description:
      "Press or release a named InputMap action in the running game (dropped if no game is running)",
    params: z.object({
      action: z.string(),
      pressed: z.boolean().default(true),
      strength: z.number().default(1.0),
    }),
  }),

  defineTool({
    name: "simulate_sequence",
    description:
      "Send an ordered batch of input events to the running game, one event every frame_delay frames (dropped if no game is running)",
    params: z.object({
      events: z.array(RUNTIME_EVENT),
      frame_delay: z.number().int().default(1),
    }),
  }),
];
