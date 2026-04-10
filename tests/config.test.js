import test from "node:test";
import assert from "node:assert/strict";

import { mergeConfig, resolveScenePaths } from "../src/core/config.js";
import { defaultConfig } from "../src/core/defaults.js";

test("mergeConfig merges nested objects", () => {
  const base = { a: 1, nested: { x: 1, y: 2 } };
  const merged = mergeConfig(base, { nested: { y: 3, z: 4 } });
  assert.deepEqual(merged, { a: 1, nested: { x: 1, y: 3, z: 4 } });
});

test("resolveScenePaths builds stable paths", () => {
  const config = defaultConfig("/repo");
  const paths = resolveScenePaths(config, {
    scene: "home.default",
    theme: "dark",
    locale: "zh-CN",
    device: "iPhone-13",
  });
  assert.match(paths.baselinePath, /home\.default\.png$/);
  assert.match(paths.diffPath, /home\.default\.diff\.png$/);
});
