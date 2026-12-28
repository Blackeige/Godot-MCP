import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "list_scripts",
    description: "List .gd/.cs/.gdshader files under a project path with their class_name or extends",
    params: z.object({
      path: z.string().default("res://"),
      recursive: z.boolean().default(true),
    }),
  }),

  defineTool({
    name: "read_script",
    description: "Read the full text of a script or shader file from the project",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "create_script",
    description: "Create a .gd or .cs script file, generating a GDScript template when content is empty",
    params: z.object({
      path: z.string(),
      content: z.string().default(""),
      extends: z.string().default("Node"),
      class_name: z.string().default(""),
      force: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "edit_script",
    description:
      "Edit a script file using exactly one mode: replacements list, content+start_line line-range replace, content alone full replace, or insert_at_line+text",
    params: z.object({
      path: z.string(),
      replacements: z
        .array(
          z.object({
            search: z.string(),
            replace: z.string(),
            regex: z.boolean().default(false),
          }),
        )
        .optional(),
      content: z.string().optional(),
      start_line: z.number().int().optional(),
      end_line: z.number().int().optional(),
      insert_at_line: z.number().int().optional(),
      text: z.string().optional(),
      force: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "attach_script",
    description: "Attach an existing script resource to a node in the edited scene",
    params: z.object({
      node_path: z.string(),
      script_path: z.string(),
    }),
  }),

  defineTool({
    name: "get_open_scripts",
    description: "List the scripts currently open in the Godot script editor",
    params: z.object({}),
  }),

  defineTool({
    name: "validate_script",
    description: "Compile-check a GDScript file without attaching it, returning validity as data",
    params: z.object({
      path: z.string(),
    }),
  }),
];
