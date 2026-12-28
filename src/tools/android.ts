import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "list_android_devices",
    description: "List Android devices visible to adb with serial, state, product and model",
    params: z.object({}),
  }),

  defineTool({
    name: "get_android_preset_info",
    description: "Get an Android export preset's name, index, export path and package unique name",
    params: z.object({
      preset_name: z.string().default(""),
      preset_index: z.number().int().default(-1),
    }),
  }),

  defineTool({
    name: "deploy_to_android",
    description:
      "Export the APK then adb-install and launch it on a device (blocks the editor while running)",
    params: z.object({
      preset_name: z.string().default(""),
      preset_index: z.number().int().default(-1),
      device_serial: z.string().default(""),
      debug: z.boolean().default(true),
      launch: z.boolean().default(true),
      skip_export: z.boolean().default(false),
    }),
    timeoutMs: 150_000,
  }),
];
