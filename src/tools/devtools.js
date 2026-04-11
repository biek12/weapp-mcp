import path from "node:path";

import { connectMiniProgram, disconnectMiniProgram } from "../adapters/automator.js";
import {
  launchWechatDevtools,
  closeWechatDevtools,
  forceCloseWechatDevtoolsApp,
} from "../adapters/wechat-cli.js";
import { sleep } from "../core/sleep.js";

function normalizeMaybeFsPath(value) {
  if (typeof value !== "string" || value.trim().length === 0) return null;
  const resolved = path.resolve(value.trim()).replace(/\\/g, "/").replace(/\/+$/, "");
  if (process.platform === "win32") return resolved.toLowerCase();
  return resolved;
}

export function extractProjectPathCandidates(info) {
  const output = [];
  const seen = new Set();
  const queue = [{ key: "", value: info }];

  while (queue.length > 0) {
    const item = queue.shift();
    if (!item || item.value === null || item.value === undefined) continue;
    if (typeof item.value === "string") {
      const key = String(item.key || "").toLowerCase();
      if (key.includes("project") || key.includes("path")) {
        output.push(item.value);
      }
      continue;
    }
    if (Array.isArray(item.value)) {
      for (let i = 0; i < item.value.length; i += 1) {
        queue.push({ key: `${item.key}[${i}]`, value: item.value[i] });
      }
      continue;
    }
    if (typeof item.value === "object") {
      if (seen.has(item.value)) continue;
      seen.add(item.value);
      for (const [key, nested] of Object.entries(item.value)) {
        queue.push({ key, value: nested });
      }
    }
  }

  return [...new Set(output)];
}

export function isExpectedProjectMatched(candidates, expectedPaths) {
  const normalizedCandidates = candidates
    .map((value) => normalizeMaybeFsPath(value))
    .filter(Boolean);
  const normalizedExpected = expectedPaths
    .map((value) => normalizeMaybeFsPath(value))
    .filter(Boolean);

  for (const candidate of normalizedCandidates) {
    for (const expected of normalizedExpected) {
      if (candidate === expected) return true;
      if (candidate.startsWith(`${expected}/`)) return true;
      if (expected.startsWith(`${candidate}/`)) return true;
    }
  }
  return false;
}

async function probeDevtoolsProject(autoPort) {
  const wsEndpoint = `ws://127.0.0.1:${autoPort}`;
  let miniProgram = null;
  try {
    miniProgram = await connectMiniProgram({
      mode: "connect",
      autoPort,
      wsEndpoint,
    });
    let info = null;
    if (typeof miniProgram?.send === "function") {
      try {
        info = await miniProgram.send("Tool.getInfo");
      } catch {
        info = null;
      }
    }
    return { connected: true, info };
  } catch {
    return { connected: false, info: null };
  } finally {
    if (miniProgram) {
      await disconnectMiniProgram(miniProgram);
    }
  }
}

export async function launchDevtoolsTool(context, input) {
  const config = await context.ensureLoaded();
  const cliPath = input.cliPath || config.devtools.cliPath;
  const projectPath = input.projectPath || config.distPath;
  const autoPort = input.autoPort || config.devtools.autoPort;
  const detached = input.detached ?? config.devtools.detached;
  const expectedPaths = [projectPath, config.projectRoot, config.distPath];

  const probe = await probeDevtoolsProject(autoPort);
  const candidates = extractProjectPathCandidates(probe.info);
  const matched = probe.connected && isExpectedProjectMatched(candidates, expectedPaths);

  if (matched) {
    context.log("devtools-reuse", { autoPort, projectPath, candidates });
    return {
      ok: true,
      cliPath,
      projectPath,
      autoPort,
      reused: true,
      restarted: false,
      detectedProjectPaths: candidates,
      pid: context.devtoolsProcess?.pid ?? null,
    };
  }

  if (probe.connected) {
    const closeResult = await forceCloseWechatDevtoolsApp();
    context.log("devtools-restart-required", {
      autoPort,
      projectPath,
      detectedProjectPaths: candidates,
      closeResult,
    });
    await sleep(1500);
  }

  const child = await launchWechatDevtools({
    cliPath,
    projectPath,
    autoPort,
    detached,
    onStdout: (chunk) => context.appendDevtoolsStdout(chunk),
    onStderr: (chunk) => context.appendDevtoolsStderr(chunk),
  });
  context.devtoolsProcess = child;
  context.log("devtools-launch", { cliPath, projectPath, autoPort, pid: child.pid });
  await sleep(1200);
  return {
    ok: true,
    cliPath,
    projectPath,
    autoPort,
    reused: false,
    restarted: probe.connected,
    detectedProjectPaths: candidates,
    pid: child.pid,
  };
}

export async function closeDevtoolsTool(context) {
  const result = await closeWechatDevtools(context.devtoolsProcess);
  context.devtoolsProcess = null;
  context.log("devtools-close", result);
  return { ok: true, ...result };
}
