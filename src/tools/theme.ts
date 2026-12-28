import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** Control.LayoutPreset, 1:1 with the engine enum names (same set as node's set_anchor_preset). */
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

/** Control.SizeFlags subset exposed by setup_control. */
const sizeFlags = ["fill", "expand", "fill_expand", "shrink_center", "shrink_end"] as const;

/** Control.GrowDirection, 1:1 with GROW_DIRECTION_*. */
const growDirections = ["begin", "end", "both"] as const;

/** Vector2-ish value: "Vector2(w, h)" constructor string or {x, y} object (SPEC §4). */
const vector2Value = z.union([
  z.string(),
  z.object({ x: z.number(), y: z.number() }).passthrough(),
]);

export const tools: ToolDef[] = [
  defineTool({
    name: "create_theme",
    description: "Create a Theme resource and save it to a res:// path",
    params: z.object({
      path: z.string(),
      default_font_size: z.number().int().optional(),
    }),
  }),

  defineTool({
    name: "set_theme_color",
    description:
      "Add a theme color override on a Control; color travels as #rrggbb[aa] or Color(r, g, b, a)",
    params: z.object({
      node_path: z.string(),
      name: z.string(),
      color: z.string(),
    }),
  }),

  defineTool({
    name: "set_theme_constant",
    description: "Add a theme constant override on a Control, such as separation or margin_left",
    params: z.object({
      node_path: z.string(),
      name: z.string(),
      value: z.number().int().default(0),
    }),
  }),

  defineTool({
    name: "set_theme_font_size",
    description: "Add a theme font size override on a Control, in pixels",
    params: z.object({
      node_path: z.string(),
      name: z.string(),
      size: z.number().int().default(16),
    }),
  }),

  defineTool({
    name: "set_theme_stylebox",
    description:
      "Add a StyleBoxFlat theme override on a Control, setting only the supplied background, border, corner radius and padding in pixels",
    params: z.object({
      node_path: z.string(),
      name: z.string(),
      bg_color: z.string().optional(),
      border_color: z.string().optional(),
      border_width: z.number().int().optional(),
      corner_radius: z.number().int().optional(),
      padding: z.number().int().optional(),
    }),
  }),

  defineTool({
    name: "setup_control",
    description:
      "Configure a Control's layout: anchor preset, minimum size, size flags, grow directions, container margins and separation",
    params: z.object({
      node_path: z.string(),
      anchor_preset: z.enum(anchorPresets).optional(),
      min_size: vector2Value.optional(),
      size_flags_h: z.enum(sizeFlags).optional(),
      size_flags_v: z.enum(sizeFlags).optional(),
      margins: z
        .object({
          left: z.number().int().optional(),
          top: z.number().int().optional(),
          right: z.number().int().optional(),
          bottom: z.number().int().optional(),
        })
        .optional(),
      separation: z.number().int().optional(),
      grow_h: z.enum(growDirections).optional(),
      grow_v: z.enum(growDirections).optional(),
    }),
  }),

  defineTool({
    name: "get_theme_info",
    description:
      "Read a Control's assigned theme plus every theme override it carries: colors, constants, font sizes and styleboxes",
    params: z.object({
      node_path: z.string(),
    }),
  }),
];
