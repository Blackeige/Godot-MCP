import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "create_shader",
    description: "Create a shader file, generating a template for the given shader_type when content is empty",
    params: z.object({
      path: z.string(),
      content: z.string().default(""),
      shader_type: z.enum(["spatial", "canvas_item", "particles", "sky"]).default("spatial"),
      force: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "read_shader",
    description: "Read the full source code of a shader file",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "edit_shader",
    description:
      "Edit a shader file using exactly one mode: content for a full replace, or a replacements list of literal search/replace items",
    params: z.object({
      path: z.string(),
      content: z.string().optional(),
      replacements: z
        .array(
          z.object({
            search: z.string(),
            replace: z.string(),
          }),
        )
        .optional(),
      force: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "assign_shader_material",
    description: "Wrap a shader in a new ShaderMaterial and assign it to a node in the edited scene",
    params: z.object({
      node_path: z.string(),
      shader_path: z.string(),
    }),
  }),

  defineTool({
    name: "set_shader_param",
    description: "Set one shader uniform on a node's existing ShaderMaterial",
    params: z.object({
      node_path: z.string(),
      param: z.string(),
      value: z.unknown(),
    }),
  }),

  defineTool({
    name: "get_shader_params",
    description: "List every shader uniform and its current value on a node's ShaderMaterial",
    params: z.object({
      node_path: z.string(),
    }),
  }),
];
