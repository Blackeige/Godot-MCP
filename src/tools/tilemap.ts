import { z } from "zod";
import { defineTool, type ToolDef } from "../types.js";

/**
 * B09 — tilemap tools (6).
 *
 * Every tool resolves `node_path` to a TileMapLayer (Godot 4.3+, preferred) or a legacy
 * TileMap. On a TileMapLayer the `layer` param is accepted but ignored (single implicit
 * layer, echoed back as 0); on a legacy TileMap it selects the layer and is validated.
 */
export const tools: ToolDef[] = [
  defineTool({
    name: "tilemap_set_cell",
    description: "Place one tile in a TileMapLayer or legacy TileMap at grid x,y",
    params: z.object({
      node_path: z.string(),
      layer: z.number().int().default(0),
      x: z.number().int().default(0),
      y: z.number().int().default(0),
      source_id: z.number().int().default(0),
      atlas_x: z.number().int().default(0),
      atlas_y: z.number().int().default(0),
      alternative: z.number().int().default(0),
    }),
  }),

  defineTool({
    name: "tilemap_fill_rect",
    description:
      "Fill the inclusive grid rectangle between corners x1,y1 and x2,y2 with one tile (corners in any order)",
    params: z.object({
      node_path: z.string(),
      layer: z.number().int().default(0),
      x1: z.number().int().default(0),
      y1: z.number().int().default(0),
      x2: z.number().int().default(0),
      y2: z.number().int().default(0),
      source_id: z.number().int().default(0),
      atlas_x: z.number().int().default(0),
      atlas_y: z.number().int().default(0),
      alternative: z.number().int().default(0),
    }),
  }),

  defineTool({
    name: "tilemap_get_cell",
    description:
      "Read the tile at grid x,y of a TileMapLayer or legacy TileMap layer, reporting its source, atlas coords and alternative",
    params: z.object({
      node_path: z.string(),
      layer: z.number().int().default(0),
      x: z.number().int().default(0),
      y: z.number().int().default(0),
    }),
  }),

  defineTool({
    name: "tilemap_clear",
    description:
      "Clear a TileMapLayer, or one layer of a legacy TileMap when layer is given and every layer when it is omitted",
    params: z.object({
      node_path: z.string(),
      layer: z.number().int().optional(),
    }),
  }),

  defineTool({
    name: "tilemap_get_info",
    description:
      "Get the layers, used cell counts, TileSet sources and tile size in pixels of a TileMapLayer or legacy TileMap",
    params: z.object({
      node_path: z.string(),
    }),
  }),

  defineTool({
    name: "tilemap_get_used_cells",
    description:
      "List the used cells of a TileMapLayer or legacy TileMap layer as grid x,y with source_id, capped at max_count",
    params: z.object({
      node_path: z.string(),
      layer: z.number().int().default(0),
      max_count: z.number().int().default(500),
    }),
  }),
];
