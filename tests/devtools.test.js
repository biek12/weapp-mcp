import test from "node:test";
import assert from "node:assert/strict";

import {
  extractProjectPathCandidates,
  isExpectedProjectMatched,
} from "../src/tools/devtools.js";

test("extractProjectPathCandidates pulls nested project/path-like string fields", () => {
  const info = {
    SDKVersion: "3.8.0",
    projectPath: "/Users/a/demo/dist/dev/mp-weixin",
    meta: {
      currentProject: "/Users/a/demo",
      misc: 1,
    },
    arr: [{ filePath: "/tmp/a" }, { something: true }],
  };
  const candidates = extractProjectPathCandidates(info);
  assert.ok(candidates.includes("/Users/a/demo/dist/dev/mp-weixin"));
  assert.ok(candidates.includes("/Users/a/demo"));
  assert.ok(candidates.includes("/tmp/a"));
});

test("isExpectedProjectMatched supports parent-child path matching", () => {
  const matched = isExpectedProjectMatched(
    ["/Users/anjon/Desktop/chat_trainer_uniapp"],
    ["/Users/anjon/Desktop/chat_trainer_uniapp/dist/dev/mp-weixin"]
  );
  assert.equal(matched, true);
});
