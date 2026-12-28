import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "read_resource",
    description: "Load a resource file and return its class and editor-visible properties",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "edit_resource",
    description: "Set properties on an existing resource file and save it back to disk",
    params: z.object({
      path: z.string(),
      properties: z.record(z.string(), z.unknown()),
    }),
  }),

  defineTool({
    name: "create_resource",
    description: "Create a resource of the given class, apply properties and save it to disk",
    params: z.object({
      path: z.string(),
      type: z.string(),
      properties: z.record(z.string(), z.unknown()).default({}),
      overwrite: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "get_resource_preview",
    description:
      "Render an image or texture resource to a base64 PNG, downscaled so its longest side is at most max_size pixels",
    params: z.object({
      path: z.string(),
      max_size: z.number().int().default(256),
    }),
    resultKind: "image",
    imageField: "image",
    timeoutMs: 60_000,
  }),
];
