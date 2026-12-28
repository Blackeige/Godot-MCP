import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/**
 * Vector param: "Vector3(1, 2, 3)" / "Vector2(1, 2)" string, [x, y(, z)] array, or {x, y, z?}
 * object. Coerced editor-side by utils/property_parser.gd.
 */
const vec = z.union([
  z.string(),
  z.array(z.number()),
  z.object({ x: z.number(), y: z.number(), z: z.number().optional() }).passthrough(),
]);

/** "#rrggbb", "#rrggbbaa" or "Color(r, g, b, a)". */
const color = z.string();

/**
 * particles — 5 tools (SPEC §6). Targets GPUParticles2D / GPUParticles3D in the edited scene.
 *
 * The editor side always duplicates a shared ParticleProcessMaterial before mutating it, so tuning
 * one emitter never rewrites its siblings. Optional material params are set-only-if-provided.
 */
export const tools: ToolDef[] = [
  defineTool({
    name: "create_particles",
    description:
      "Add a GPUParticles2D/3D node with a fresh ParticleProcessMaterial under parent_path",
    params: z.object({
      parent_path: z.string(),
      name: z.string().default("Particles"),
      is_3d: z.boolean().default(false),
      amount: z.number().int().default(16),
      lifetime: z.number().default(1.0),
      one_shot: z.boolean().default(false),
      explosiveness: z.number().default(0.0),
      randomness: z.number().default(0.0),
      emitting: z.boolean().default(true),
    }),
  }),

  defineTool({
    name: "set_particle_material",
    description:
      "Set ParticleProcessMaterial properties on a GPUParticles node; spread is in degrees and velocities are pixels/s in 2D, metres/s in 3D",
    params: z.object({
      node_path: z.string(),
      direction: vec.optional(),
      spread: z.number().optional(),
      initial_velocity_min: z.number().optional(),
      initial_velocity_max: z.number().optional(),
      gravity: vec.optional(),
      scale_min: z.number().optional(),
      scale_max: z.number().optional(),
      color: color.optional(),
      emission_shape: z.enum(["point", "sphere", "sphere_surface", "box", "ring"]).optional(),
      emission_sphere_radius: z.number().optional(),
      emission_box_extents: vec.optional(),
      emission_ring_radius: z.number().optional(),
      emission_ring_inner_radius: z.number().optional(),
      emission_ring_height: z.number().optional(),
      angular_velocity_min: z.number().optional(),
      angular_velocity_max: z.number().optional(),
      orbit_velocity_min: z.number().optional(),
      orbit_velocity_max: z.number().optional(),
      damping_min: z.number().optional(),
      damping_max: z.number().optional(),
      attractor_interaction_enabled: z.boolean().optional(),
    }),
  }),

  defineTool({
    name: "set_particle_color_gradient",
    description:
      "Build a color ramp from ordered offset/color stops and assign it to the particle material",
    params: z.object({
      node_path: z.string(),
      stops: z.array(z.object({ offset: z.number(), color: z.string() })).min(2),
    }),
  }),

  defineTool({
    name: "apply_particle_preset",
    description:
      "Apply a tuned particle preset (node params plus a fresh material) sized for the node's 2D or 3D dimension",
    params: z.object({
      node_path: z.string(),
      preset: z.enum([
        "explosion",
        "fire",
        "smoke",
        "sparks",
        "rain",
        "snow",
        "magic",
        "dust",
      ]),
    }),
  }),

  defineTool({
    name: "get_particle_info",
    description:
      "Read a GPUParticles node's emission settings, process material properties and color gradient stops",
    params: z.object({
      node_path: z.string(),
    }),
  }),
];
