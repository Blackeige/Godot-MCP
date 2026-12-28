import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** "Vector3(x, y, z)" string, [x, y, z] array, or {x, y, z} object (omitted fields keep defaults). */
const vec3 = z.union([
  z.string(),
  z.array(z.number()),
  z.object({ x: z.number(), y: z.number(), z: z.number() }).partial().passthrough(),
]);

/** "#rrggbb(aa)" / "Color(r, g, b, a)" string, or {r, g, b, a} object. */
const color = z.union([
  z.string(),
  z.object({ r: z.number(), g: z.number(), b: z.number(), a: z.number() })
    .partial()
    .passthrough(),
]);

/** scene_3d — 6 tools (SPEC §6): 3D node authoring in the currently edited scene. */
export const tools: ToolDef[] = [
  defineTool({
    name: "add_mesh_instance",
    description:
      "Add a MeshInstance3D using a primitive mesh_type or a mesh loaded from mesh_file; rotation is in degrees",
    params: z.object({
      parent_path: z.string().default("."),
      name: z.string().default("MeshInstance3D"),
      mesh_type: z
        .enum([
          "BoxMesh",
          "SphereMesh",
          "CylinderMesh",
          "CapsuleMesh",
          "PlaneMesh",
          "PrismMesh",
          "TorusMesh",
          "QuadMesh",
        ])
        .optional(),
      mesh_file: z.string().optional(),
      mesh_properties: z.record(z.string(), z.unknown()).default({}),
      position: vec3.optional(),
      rotation: vec3.optional(),
      scale: vec3.optional(),
    }),
  }),

  defineTool({
    name: "setup_lighting",
    description:
      "Add a 3D light from a light_type or a preset (sun, indoor, dramatic); rotation and spot_angle are in degrees",
    params: z.object({
      parent_path: z.string().default("."),
      light_type: z.enum(["DirectionalLight3D", "OmniLight3D", "SpotLight3D"]).optional(),
      preset: z.enum(["sun", "indoor", "dramatic"]).optional(),
      name: z.string().default(""),
      color: color.optional(),
      energy: z.number().optional(),
      shadows: z.boolean().optional(),
      range: z.number().optional(),
      attenuation: z.number().optional(),
      spot_angle: z.number().optional(),
      spot_angle_attenuation: z.number().optional(),
      position: vec3.optional(),
      rotation: vec3.optional(),
    }),
  }),

  defineTool({
    name: "set_material_3d",
    description:
      "Set a fresh StandardMaterial3D as a MeshInstance3D surface override — omitted params reset to class defaults, replacing any previous override",
    params: z.object({
      node_path: z.string(),
      surface_index: z.number().int().default(0),
      albedo_color: color.optional(),
      albedo_texture: z.string().optional(),
      metallic: z.number().default(0.0),
      roughness: z.number().default(1.0),
      metallic_texture: z.string().optional(),
      roughness_texture: z.string().optional(),
      normal_texture: z.string().optional(),
      emission: color.optional(),
      emission_color: color.optional(),
      emission_energy: z.number().optional(),
      emission_texture: z.string().optional(),
      transparency: z.union([z.string(), z.number().int()]).optional(),
      cull_mode: z.union([z.string(), z.number().int()]).optional(),
    }),
  }),

  defineTool({
    name: "setup_environment",
    description:
      "Create or reconfigure a WorldEnvironment with sky, ambient, tonemap, fog, glow, SSAO, SSR and SDFGI settings; reconfiguring an existing node is not undoable",
    params: z.object({
      parent_path: z.string().default("."),
      node_path: z.string().default(""),
      name: z.string().default("WorldEnvironment"),
      background_mode: z.enum(["sky", "color", "canvas", "clear_color"]).default("sky"),
      background_color: color.optional(),
      sky: z
        .object({
          sky_top_color: color,
          sky_horizon_color: color,
          ground_bottom_color: color,
          ground_horizon_color: color,
          sun_angle_max: z.number(),
          sky_curve: z.number(),
        })
        .partial()
        .passthrough()
        .optional(),
      ambient_light_color: color.optional(),
      ambient_light_energy: z.number().optional(),
      ambient_light_source: z.enum(["background", "disabled", "color", "sky"]).optional(),
      tonemap_mode: z.enum(["linear", "reinhardt", "filmic", "aces", "agx"]).optional(),
      tonemap_exposure: z.number().optional(),
      tonemap_white: z.number().optional(),
      fog_enabled: z.boolean().optional(),
      fog_light_color: color.optional(),
      fog_density: z.number().optional(),
      fog_light_energy: z.number().optional(),
      glow_enabled: z.boolean().optional(),
      glow_intensity: z.number().optional(),
      glow_strength: z.number().optional(),
      glow_bloom: z.number().optional(),
      ssao_enabled: z.boolean().optional(),
      ssao_radius: z.number().optional(),
      ssao_intensity: z.number().optional(),
      ssr_enabled: z.boolean().optional(),
      ssr_max_steps: z.number().int().optional(),
      ssr_fade_in: z.number().optional(),
      ssr_fade_out: z.number().optional(),
      sdfgi_enabled: z.boolean().optional(),
    }),
  }),

  defineTool({
    name: "setup_camera_3d",
    description:
      "Create or reconfigure a Camera3D; fov, rotation are in degrees and look_at is a world-space target; reconfiguring an existing node is not undoable",
    params: z.object({
      parent_path: z.string().default("."),
      node_path: z.string().default(""),
      name: z.string().default("Camera3D"),
      projection: z.enum(["perspective", "orthogonal", "orthographic", "frustum"]).optional(),
      fov: z.number().optional(),
      size: z.number().optional(),
      near: z.number().optional(),
      far: z.number().optional(),
      cull_mask: z.number().int().optional(),
      current: z.boolean().default(false),
      position: vec3.optional(),
      rotation: vec3.optional(),
      look_at: vec3.optional(),
      environment_path: z.string().optional(),
    }),
  }),

  defineTool({
    name: "add_gridmap",
    description:
      "Create or reconfigure a GridMap with a MeshLibrary and paint cells; painted cells are not undoable",
    params: z.object({
      parent_path: z.string().default("."),
      node_path: z.string().default(""),
      name: z.string().default("GridMap"),
      mesh_library_path: z.string().optional(),
      cell_size: vec3.optional(),
      position: vec3.optional(),
      cells: z
        .array(
          z.object({
            x: z.number().int().default(0),
            y: z.number().int().default(0),
            z: z.number().int().default(0),
            item: z.number().int().default(0),
            orientation: z.number().int().default(0),
          }),
        )
        .default([]),
    }),
  }),
];
