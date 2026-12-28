import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

const OPERATORS = ["eq", "neq", "gt", "lt", "gte", "lte", "contains", "type_is"] as const;

/**
 * One scenario step. The mode inside a `type` is chosen editor-side by key presence:
 * input → action wins over keycode; wait → node_path wins over seconds;
 * assert → text mode when `text` is present, node mode when node_path+property are.
 */
const STEP = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("input"),
    action: z.string().optional(),
    keycode: z.string().optional(),
    pressed: z.boolean().default(true),
    strength: z.number().default(1.0),
    auto_release: z.boolean().default(true),
    shift: z.boolean().default(false),
    ctrl: z.boolean().default(false),
    alt: z.boolean().default(false),
    frame_delay: z.number().int().default(1),
  }),
  z.object({
    type: z.literal("wait"),
    seconds: z.number().optional(),
    node_path: z.string().optional(),
    timeout: z.number().default(5.0),
    poll_frames: z.number().int().default(5),
  }),
  z.object({
    type: z.literal("assert"),
    text: z.string().optional(),
    partial: z.boolean().default(true),
    node_path: z.string().optional(),
    property: z.string().optional(),
    expected: z.unknown().optional(),
    operator: z.enum(OPERATORS).default("eq"),
  }),
  z.object({
    type: z.literal("screenshot"),
    half_resolution: z.boolean().default(true),
  }),
]);

export const tools: ToolDef[] = [
  defineTool({
    name: "run_test_scenario",
    description:
      "Run an ordered input/wait/assert/screenshot scenario against the running game, optionally launching a scene first",
    params: z.object({
      steps: z.array(STEP).min(1),
      scene_path: z.string().default(""),
    }),
    timeoutMs: 150_000,
  }),

  defineTool({
    name: "assert_node_state",
    description:
      "Assert a property of a node in the running game against an expected value using the given operator",
    params: z.object({
      node_path: z.string(),
      property: z.string(),
      // zod cannot require the presence of an unknown-typed key (undefined always
      // passes) — the GDScript handler re-checks params.has("expected") → -32602.
      expected: z.unknown(),
      operator: z.enum(OPERATORS).default("eq"),
    }),
  }),

  defineTool({
    name: "assert_screen_text",
    description: "Assert that text is visible in any Control element of the running game",
    params: z.object({
      text: z.string(),
      partial: z.boolean().default(true),
      case_sensitive: z.boolean().default(true),
    }),
  }),

  defineTool({
    name: "run_stress_test",
    description:
      "Hammer the running game with random input actions for a duration in seconds and report crashes and new log errors",
    params: z.object({
      duration: z.number().default(5.0),
      actions: z.array(z.string()).default([]),
    }),
    timeoutMs: 150_000,
  }),

  defineTool({
    name: "get_test_report",
    description:
      "Summarize every assertion recorded this plugin session and optionally clear the collected results",
    params: z.object({
      clear: z.boolean().default(true),
    }),
  }),
];
