import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/**
 * runtime — 19 tools that talk to the RUNNING game (SPEC §6).
 *
 * Every tool round-trips through the editor addon's game IPC (SPEC §3.4): the editor
 * writes <game_user_dir>/mcp_game_request and polls mcp_game_response, which the
 * MCPGameInspector autoload answers. All require a running game (play_scene first);
 * otherwise the editor answers -32000 "Game is not running".
 *
 * Node paths: absolute "/root/..." paths are preferred; a relative path is tried against
 * the tree root, then the current scene. Values come back as structured objects
 * (Vector2 -> {x,y}, Color -> {r,g,b,a,html}) because runtime data is consumed numerically.
 *
 * All 19 are resultKind "json" (default). capture_frames deliberately stays "json" too:
 * its result is an ARRAY of base64 PNGs and imageField addresses a single field only
 * (documented deviation, specs/B07-runtime.md).
 */

/** A world position: {x, y} (z defaults to 0), {x, y, z}, or a node path to read global_position from. */
const positionParam = z.union([
  z.string(),
  z.object({ x: z.number(), y: z.number(), z: z.number().optional() }).passthrough(),
]);

export const tools: ToolDef[] = [
  defineTool({
    name: "get_game_scene_tree",
    description:
      "Dump the live scene tree of the running game from the tree root, including autoloads",
    params: z.object({
      max_depth: z.number().int().default(-1),
      script_filter: z.string().default(""),
      type_filter: z.string().default(""),
      named_only: z.boolean().default(false),
    }),
  }),

  defineTool({
    name: "get_game_node_properties",
    description: "Read live property values of a node in the running game",
    params: z.object({
      node_path: z.string(),
      properties: z.array(z.string()).optional(),
    }),
  }),

  defineTool({
    name: "set_game_node_property",
    description:
      "Set one property on a live node in the running game and return its old and new value",
    params: z.object({
      node_path: z.string(),
      property: z.string(),
      value: z.union([
        z.string(),
        z.number(),
        z.boolean(),
        z.record(z.string(), z.unknown()),
        z.array(z.unknown()),
      ]),
    }),
  }),

  defineTool({
    name: "capture_frames",
    description:
      "Capture a burst of viewport frames from the running game as base64 PNGs, spaced by frame_interval frames",
    params: z.object({
      count: z.number().int().default(5),
      frame_interval: z.number().int().default(10),
      half_resolution: z.boolean().default(true),
    }),
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "monitor_properties",
    description:
      "Sample properties of a live node over several frames to observe how they change over time",
    params: z.object({
      node_path: z.string(),
      properties: z.array(z.string()).min(1),
      frame_count: z.number().int().default(60),
      frame_interval: z.number().int().default(1),
    }),
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "execute_game_script",
    description:
      "Run GDScript inside the running game process; code runs as the body of run(root: Node), use print() for output, no top-level func definitions and no await",
    params: z.object({
      code: z.string(),
    }),
    timeoutMs: 60_000,
  }),

  defineTool({
    name: "start_recording",
    description:
      "Start recording player input events in the running game; mouse motion is recorded unfiltered and can be voluminous",
    params: z.object({}),
  }),

  defineTool({
    name: "stop_recording",
    description: "Stop input recording in the running game and return the recorded event list",
    params: z.object({}),
  }),

  defineTool({
    name: "replay_recording",
    description:
      "Replay recorded input events into the running game, honoring their time_ms timeline scaled by speed",
    params: z.object({
      events: z.array(z.record(z.string(), z.unknown())).min(1),
      speed: z.number().default(1.0),
    }),
    timeoutMs: 150_000,
  }),

  defineTool({
    name: "find_nodes_by_script",
    description:
      "Find live nodes in the running game whose attached script path contains the given substring",
    params: z.object({
      script: z.string(),
      properties: z.array(z.string()).optional(),
    }),
  }),

  defineTool({
    name: "get_autoload",
    description: "Read an autoload singleton at /root/<name> in the running game",
    params: z.object({
      name: z.string(),
      properties: z.array(z.string()).optional(),
    }),
  }),

  defineTool({
    name: "batch_get_properties",
    description:
      "Read properties of several live nodes in one round trip; missing nodes report inline instead of failing",
    params: z.object({
      nodes: z
        .array(
          z.object({
            node_path: z.string(),
            properties: z.array(z.string()).optional(),
          }),
        )
        .min(1),
    }),
  }),

  defineTool({
    name: "find_ui_elements",
    description:
      "List visible Control nodes in the running game with their text, global rect and center point in screen pixels",
    params: z.object({
      type_filter: z.string().default(""),
    }),
  }),

  defineTool({
    name: "click_button_by_text",
    description:
      "Press the first visible button in the running game whose text matches, programmatically rather than via the mouse",
    params: z.object({
      text: z.string(),
      partial: z.boolean().default(true),
    }),
  }),

  defineTool({
    name: "wait_for_node",
    description:
      "Poll the running game until a node exists at the given path or the timeout in seconds elapses",
    params: z.object({
      node_path: z.string(),
      timeout: z.number().default(5.0),
      poll_frames: z.number().int().default(5),
    }),
  }),

  defineTool({
    name: "find_nearby_nodes",
    description:
      "List Node2D/Node3D nodes within a radius in world units of a position or node, nearest first",
    params: z.object({
      position: positionParam,
      radius: z.number().default(20.0),
      type_filter: z.string().default(""),
      group_filter: z.string().default(""),
      max_results: z.number().int().default(10),
    }),
  }),

  defineTool({
    name: "navigate_to",
    description:
      "Start walking the 3D player toward a target node or world position and return immediately",
    params: z.object({
      target: positionParam,
      player_path: z.string().default(""),
      camera_path: z.string().default(""),
      move_speed: z.number().default(5.0),
    }),
  }),

  defineTool({
    name: "move_to",
    description:
      "Walk the 3D player toward a target node or world position and wait for arrival within arrival_radius, or timeout",
    params: z.object({
      target: positionParam,
      player_path: z.string().default(""),
      camera_path: z.string().default(""),
      arrival_radius: z.number().default(1.5),
      timeout: z.number().default(15.0),
      run: z.boolean().default(false),
      look_at_target: z.boolean().default(true),
    }),
    timeoutMs: 150_000,
  }),

  defineTool({
    name: "watch_signals",
    description:
      "Record every signal emitted by the given live nodes for a duration in milliseconds",
    params: z.object({
      node_paths: z.array(z.string()).min(1),
      signal_filter: z.array(z.string()).optional(),
      duration_ms: z.number().int().default(5000),
    }),
    timeoutMs: 150_000,
  }),
];
