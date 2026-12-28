import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

export const tools: ToolDef[] = [
  defineTool({
    name: "get_project_info",
    description:
      "Get Godot project name, engine version, main scene, viewport size, renderer and autoloads",
    params: z.object({}),
  }),

  defineTool({
    name: "get_filesystem_tree",
    description: "List the project filesystem as a nested tree of directories and files",
    params: z.object({
      path: z.string().default("res://"),
      filter: z.string().default(""),
      max_depth: z.number().int().default(10),
    }),
  }),

  defineTool({
    name: "search_files",
    description: "Search project file names by case-insensitive substring or glob pattern",
    params: z.object({
      query: z.string(),
      path: z.string().default("res://"),
      file_type: z.string().default(""),
      max_results: z.number().int().default(50),
    }),
  }),

  defineTool({
    name: "search_in_files",
    description: "Grep project file contents and return matching file, 1-based line number and text",
    params: z.object({
      query: z.string(),
      path: z.string().default("res://"),
      max_results: z.number().int().default(50),
      regex: z.boolean().default(false),
      file_type: z.string().default(""),
    }),
  }),

  defineTool({
    name: "get_project_settings",
    description: "Read one project setting by key, or dump all settings matching a section prefix",
    params: z.object({
      section: z.string().default(""),
      key: z.string().default(""),
    }),
  }),

  defineTool({
    name: "set_project_setting",
    description: "Set one project setting and save project.godot",
    params: z.object({
      key: z.string(),
      // Spec marks `value*` required. z.unknown() would be treated as optional by zod and
      // dropped from the emitted JSON schema's `required` array, so spell the JSON value
      // space out explicitly to keep the param genuinely required (SPEC §2: bridge zod
      // failures are never sent to the editor).
      value: z.union([
        z.string(),
        z.number(),
        z.boolean(),
        z.array(z.unknown()),
        z.record(z.string(), z.unknown()),
      ]),
    }),
  }),

  defineTool({
    name: "uid_to_project_path",
    description: "Resolve a uid:// identifier to its res:// project path",
    params: z.object({
      uid: z.string(),
    }),
  }),

  defineTool({
    name: "project_path_to_uid",
    description: "Resolve a res:// project path to its uid:// identifier",
    params: z.object({
      path: z.string(),
    }),
  }),

  defineTool({
    name: "add_autoload",
    description: "Register a scene or script as an autoload singleton and save project settings",
    params: z.object({
      name: z.string(),
      path: z.string(),
    }),
  }),

  defineTool({
    name: "remove_autoload",
    description: "Remove an autoload singleton by name and save project settings",
    params: z.object({
      name: z.string(),
    }),
  }),
];
