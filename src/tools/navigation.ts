import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/**
 * B09 — navigation tools (5).
 *
 * `mode` picks the dimension: "2d"/"3d" force it, "auto" infers it from the target node
 * (Node3D -> 3D, Node2D -> 2D, else the nearest Node2D/Node3D ancestor, else 2D).
 * Params with no default are applied editor-side only when present — Godot's own 2D and 3D
 * navigation defaults differ, so a bridge-side default would leak one mode's value into the other.
 */

/** One outline vertex: [x, y] or {x, y}. */
const outlinePoint = z.union([
  z.array(z.number()).length(2),
  z.object({ x: z.number(), y: z.number() }),
]);

export const tools: ToolDef[] = [
  defineTool({
    name: "setup_navigation_region",
    description:
      "Add a NavigationRegion2D or NavigationRegion3D under a parent node with a configured navigation polygon or mesh (agent_max_slope in degrees)",
    params: z.object({
      node_path: z.string(),
      mode: z.enum(["2d", "3d", "auto"]).default("auto"),
      name: z.string().min(1).optional(),
      navigation_layers: z.number().int().optional(),
      agent_radius: z.number().optional(),
      cell_size: z.number().optional(),
      agent_height: z.number().default(1.5),
      agent_max_climb: z.number().default(0.25),
      agent_max_slope: z.number().default(45.0),
      cell_height: z.number().default(0.25),
      source_geometry_mode: z
        .enum(["root_node", "groups_with_children", "groups_explicit"])
        .optional(),
    }),
  }),

  defineTool({
    name: "bake_navigation_mesh",
    description:
      "Bake the navigation mesh or polygon of a NavigationRegion2D/3D, optionally rebuilding the 2D region from an explicit outline",
    params: z.object({
      node_path: z.string(),
      outline: z.array(outlinePoint).optional(),
    }),
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "setup_navigation_agent",
    description:
      "Add a NavigationAgent2D or NavigationAgent3D under a parent node, applying only the pathfinding and avoidance properties given",
    params: z.object({
      node_path: z.string(),
      mode: z.enum(["2d", "3d", "auto"]).default("auto"),
      name: z.string().min(1).optional(),
      path_desired_distance: z.number().optional(),
      target_desired_distance: z.number().optional(),
      radius: z.number().optional(),
      neighbor_distance: z.number().optional(),
      max_neighbors: z.number().int().optional(),
      max_speed: z.number().optional(),
      avoidance_enabled: z.boolean().optional(),
      navigation_layers: z.number().int().optional(),
    }),
  }),

  defineTool({
    name: "set_navigation_layers",
    description:
      "Set the navigation_layers bitmask of a navigation region or agent from a raw mask, 1-based bit numbers, or project layer names (give exactly one)",
    params: z.object({
      node_path: z.string(),
      layers: z.number().int().optional(),
      layer_bits: z.array(z.number().int()).optional(),
      layer_names: z.array(z.string()).optional(),
    }),
  }),

  defineTool({
    name: "get_navigation_info",
    description:
      "List the navigation regions and agents under a node with their settings, plus the project's named navigation layers",
    params: z.object({
      node_path: z.string(),
    }),
  }),
];
