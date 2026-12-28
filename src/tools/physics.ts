import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** Bitmask int, or a list of layer numbers 1-32 that are OR-ed together into the mask. */
const layers = z.union([z.number().int(), z.array(z.number().int())]);

/**
 * physics — 6 tools (SPEC §6). All operate on the currently edited scene.
 *
 * 2D vs 3D is resolved from the node itself (Node2D / Node3D); the `dimension` param is only a
 * fallback for ambiguous parents. Optional numeric params are set-only-if-provided so the engine's
 * dimension-dependent defaults are never silently overwritten.
 */
export const tools: ToolDef[] = [
  defineTool({
    name: "setup_collision",
    description:
      "Add a CollisionShape2D/3D child holding a built shape resource to a physics body or Area; 2D sizes are in pixels, 3D in metres",
    params: z.object({
      node_path: z.string(),
      shape: z.enum([
        "rectangle",
        "rect",
        "circle",
        "capsule",
        "segment",
        "custom",
        "box",
        "sphere",
        "cylinder",
        "convex",
      ]),
      dimension: z.enum(["2d", "3d"]).default("2d"),
      name: z.string().default("CollisionShape"),
      width: z.number().optional(),
      height: z.number().optional(),
      depth: z.number().optional(),
      radius: z.number().optional(),
      ax: z.number().default(0),
      ay: z.number().default(0),
      bx: z.number().default(0),
      by: z.number().default(0),
      points: z.array(z.array(z.number())).optional(),
      disabled: z.boolean().default(false),
      one_way_collision: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "set_physics_layers",
    description:
      "Set collision_layer and/or collision_mask on a collision object, area or raycast, as a bitmask int or a list of layer numbers 1-32",
    params: z.object({
      node_path: z.string(),
      collision_layer: layers.optional(),
      collision_mask: layers.optional(),
    }),
  }),

  defineTool({
    name: "get_physics_layers",
    description:
      "Read collision_layer and collision_mask of a node, decoded bit by bit with the project's physics layer names",
    params: z.object({
      node_path: z.string(),
    }),
  }),

  defineTool({
    name: "add_raycast",
    description:
      "Add a RayCast2D/3D child whose target_position is in the raycast's local space (pixels in 2D, metres in 3D)",
    params: z.object({
      node_path: z.string(),
      dimension: z.enum(["2d", "3d"]).default("2d"),
      name: z.string().default("RayCast"),
      enabled: z.boolean().default(true),
      collision_mask: z.number().int().default(1),
      collide_with_areas: z.boolean().default(false),
      collide_with_bodies: z.boolean().default(true),
      hit_from_inside: z.boolean().default(false),
      target_x: z.number().default(0),
      target_y: z.number().optional(),
      target_z: z.number().default(0),
    }),
  }),

  defineTool({
    name: "setup_physics_body",
    description:
      "Configure simulation properties of an existing CharacterBody2D/3D or RigidBody2D/3D; angles are in degrees and only provided params are written",
    params: z.object({
      node_path: z.string(),
      // CharacterBody2D / CharacterBody3D
      floor_stop_on_slope: z.boolean().optional(),
      floor_max_angle: z.number().optional(),
      floor_snap_length: z.number().optional(),
      wall_min_slide_angle: z.number().optional(),
      motion_mode: z.union([z.enum(["grounded", "floating"]), z.number().int()]).optional(),
      max_slides: z.number().int().optional(),
      slide_on_ceiling: z.boolean().optional(),
      // RigidBody2D / RigidBody3D
      mass: z.number().optional(),
      gravity_scale: z.number().optional(),
      linear_damp: z.number().optional(),
      angular_damp: z.number().optional(),
      freeze: z.boolean().optional(),
      freeze_mode: z.union([z.enum(["static", "kinematic"]), z.number().int()]).optional(),
      continuous_cd: z.union([z.string(), z.boolean(), z.number().int()]).optional(),
      contact_monitor: z.boolean().optional(),
      max_contacts_reported: z.number().int().optional(),
    }),
  }),

  defineTool({
    name: "get_collision_info",
    description:
      "Report physics layers, body simulation properties, collision shapes, polygons and raycasts on a node and optionally its whole subtree",
    params: z.object({
      node_path: z.string(),
      include_children: z.boolean().default(true),
    }),
  }),
];
