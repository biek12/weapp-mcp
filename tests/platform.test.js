import test from "node:test";
import assert from "node:assert/strict";

import { resolveDefaultCliPath } from "../src/core/defaults.js";
import { createMacAppCandidates, createSpawnPayload } from "../src/adapters/wechat-cli.js";

test("resolveDefaultCliPath returns expected path shape per platform", () => {
  assert.match(resolveDefaultCliPath("win32"), /cli\.bat$/);
  assert.match(resolveDefaultCliPath("darwin"), /\/Contents\/MacOS\/cli$/);
  assert.equal(resolveDefaultCliPath("linux"), "cli");
});

test("createSpawnPayload wraps bat files with cmd.exe on windows", () => {
  const payload = createSpawnPayload("C:/foo/cli.bat", ["auto"], "win32");
  assert.equal(payload.command, "cmd.exe");
  assert.deepEqual(payload.args, ["/d", "/c", "C:/foo/cli.bat", "auto"]);
});

test("createSpawnPayload executes binary directly on macOS", () => {
  const payload = createSpawnPayload("/Applications/wechatwebdevtools.app/Contents/MacOS/cli", ["auto"], "darwin");
  assert.equal(payload.command, "/Applications/wechatwebdevtools.app/Contents/MacOS/cli");
  assert.deepEqual(payload.args, ["auto"]);
});

test("createMacAppCandidates infers app bundle from cli path", () => {
  const candidates = createMacAppCandidates("/Applications/微信开发者工具.app/Contents/MacOS/cli");
  assert.equal(candidates[0], "/Applications/微信开发者工具.app");
  assert.ok(candidates.includes("/Applications/wechatwebdevtools.app"));
});
