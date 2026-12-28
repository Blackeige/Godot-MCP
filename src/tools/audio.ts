import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/** AudioEffect classes exposed by add_audio_bus_effect. */
const effectTypes = [
  "reverb",
  "chorus",
  "delay",
  "compressor",
  "limiter",
  "phaser",
  "distortion",
  "lowpass",
  "highpass",
  "bandpass",
  "amplify",
  "eq",
] as const;

/** The three AudioStreamPlayer flavors. */
const playerTypes = ["AudioStreamPlayer", "AudioStreamPlayer2D", "AudioStreamPlayer3D"] as const;

export const tools: ToolDef[] = [
  defineTool({
    name: "get_audio_bus_layout",
    description:
      "List every AudioServer bus with its volume, routing, flags and effect chain",
    params: z.object({}),
  }),

  defineTool({
    name: "add_audio_bus",
    description:
      "Add an audio bus to the AudioServer; changes live audio state; save the bus layout manually to persist",
    params: z.object({
      name: z.string(),
      at_position: z.number().int().default(-1),
      volume_db: z.number().optional(),
      send: z.string().default("Master"),
      solo: z.boolean().optional(),
      mute: z.boolean().optional(),
    }),
  }),

  defineTool({
    name: "set_audio_bus",
    description:
      "Update an audio bus's volume, flags, send target or name; changes live audio state; save the bus layout manually to persist",
    params: z.object({
      name: z.string(),
      volume_db: z.number().optional(),
      solo: z.boolean().optional(),
      mute: z.boolean().optional(),
      bypass_effects: z.boolean().optional(),
      send: z.string().optional(),
      rename: z.string().optional(),
    }),
  }),

  defineTool({
    name: "add_audio_bus_effect",
    description:
      "Add an audio effect to a bus's effect chain; changes live audio state; save the bus layout manually to persist",
    params: z.object({
      bus: z.string(),
      effect_type: z.enum(effectTypes),
      params: z.record(z.string(), z.unknown()).default({}),
      at_position: z.number().int().default(-1),
    }),
  }),

  defineTool({
    name: "add_audio_player",
    description:
      "Add an AudioStreamPlayer, AudioStreamPlayer2D or AudioStreamPlayer3D under a parent node in the edited scene",
    params: z.object({
      node_path: z.string(),
      name: z.string(),
      type: z.enum(playerTypes).default("AudioStreamPlayer"),
      stream: z.string().optional(),
      volume_db: z.number().optional(),
      bus: z.string().optional(),
      autoplay: z.boolean().optional(),
      max_distance: z.number().optional(),
      attenuation: z.number().optional(),
      attenuation_model: z.number().int().optional(),
      unit_size: z.number().optional(),
    }),
  }),

  defineTool({
    name: "get_audio_info",
    description:
      "List every audio stream player under a node in the edited scene with its stream, bus and volume",
    params: z.object({
      node_path: z.string(),
    }),
  }),
];
