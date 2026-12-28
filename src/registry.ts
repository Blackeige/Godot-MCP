import type { ToolDef } from "./types.js";

import { tools as projectTools } from "./tools/project.js";
import { tools as resourceTools } from "./tools/resource.js";
import { tools as sceneTools } from "./tools/scene.js";
import { tools as scene3dTools } from "./tools/scene_3d.js";
import { tools as nodeTools } from "./tools/node.js";
import { tools as scriptTools } from "./tools/script.js";
import { tools as shaderTools } from "./tools/shader.js";
import { tools as editorTools } from "./tools/editor.js";
import { tools as inputTools } from "./tools/input.js";
import { tools as inputMapTools } from "./tools/input_map.js";
import { tools as testTools } from "./tools/test.js";
import { tools as runtimeTools } from "./tools/runtime.js";
import { tools as animationTools } from "./tools/animation.js";
import { tools as animationTreeTools } from "./tools/animation_tree.js";
import { tools as tilemapTools } from "./tools/tilemap.js";
import { tools as navigationTools } from "./tools/navigation.js";
import { tools as themeTools } from "./tools/theme.js";
import { tools as audioTools } from "./tools/audio.js";
import { tools as physicsTools } from "./tools/physics.js";
import { tools as particlesTools } from "./tools/particles.js";
import { tools as batchTools } from "./tools/batch.js";
import { tools as analysisTools } from "./tools/analysis.js";
import { tools as profilingTools } from "./tools/profiling.js";
import { tools as exportTools } from "./tools/export_tools.js";
import { tools as androidTools } from "./tools/android.js";

/** All 25 category modules, in §6 order. */
export const categories: ReadonlyArray<{ category: string; tools: ToolDef[] }> = [
  { category: "project", tools: projectTools },
  { category: "resource", tools: resourceTools },
  { category: "scene", tools: sceneTools },
  { category: "scene_3d", tools: scene3dTools },
  { category: "node", tools: nodeTools },
  { category: "script", tools: scriptTools },
  { category: "shader", tools: shaderTools },
  { category: "editor", tools: editorTools },
  { category: "input", tools: inputTools },
  { category: "input_map", tools: inputMapTools },
  { category: "test", tools: testTools },
  { category: "runtime", tools: runtimeTools },
  { category: "animation", tools: animationTools },
  { category: "animation_tree", tools: animationTreeTools },
  { category: "tilemap", tools: tilemapTools },
  { category: "navigation", tools: navigationTools },
  { category: "theme", tools: themeTools },
  { category: "audio", tools: audioTools },
  { category: "physics", tools: physicsTools },
  { category: "particles", tools: particlesTools },
  { category: "batch", tools: batchTools },
  { category: "analysis", tools: analysisTools },
  { category: "profiling", tools: profilingTools },
  { category: "export", tools: exportTools },
  { category: "android", tools: androidTools },
];

export function buildRegistry(): ToolDef[] {
  const all: ToolDef[] = [];
  const seen = new Set<string>();
  for (const { tools } of categories) {
    for (const tool of tools) {
      if (seen.has(tool.name)) {
        throw new Error(`duplicate tool name: ${tool.name}`);
      }
      seen.add(tool.name);
      all.push(tool);
    }
  }
  return all;
}

export const registry: ToolDef[] = buildRegistry();

export const byName: ReadonlyMap<string, ToolDef> = new Map(registry.map((t) => [t.name, t]));
