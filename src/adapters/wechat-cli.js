import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

export function createSpawnPayload(cliPath, args, platform = process.platform) {
  const ext = path.extname(cliPath).toLowerCase();
  const isWindows = platform === "win32";

  if (isWindows && (ext === ".bat" || ext === ".cmd")) {
    return {
      command: "cmd.exe",
      args: ["/d", "/c", cliPath, ...args],
    };
  }

  return {
    command: cliPath,
    args,
  };
}

async function spawnAndWait(command, args) {
  return await new Promise((resolve) => {
    const child = spawn(command, args, {
      stdio: ["ignore", "ignore", "pipe"],
      windowsHide: true,
    });
    let stderr = "";
    child.stderr?.on("data", (chunk) => {
      stderr += String(chunk);
    });
    child.on("error", (error) => {
      resolve({ code: -1, stderr: error.message });
    });
    child.on("close", (code) => {
      resolve({ code: code ?? -1, stderr });
    });
  });
}

export function createMacAppCandidates(cliPath) {
  const candidates = [];
  const normalized = cliPath.replace(/\\/g, "/");
  const marker = "/Contents/MacOS/cli";
  const markerIndex = normalized.indexOf(marker);
  if (markerIndex > 0) {
    candidates.push(normalized.slice(0, markerIndex));
  }
  candidates.push("/Applications/wechatwebdevtools.app");
  candidates.push("/Applications/微信开发者工具.app");
  return [...new Set(candidates)];
}

async function isMacDevtoolsRunning() {
  const english = await spawnAndWait("pgrep", ["-f", "wechatwebdevtools"]);
  if (english.code === 0) return true;
  const chinese = await spawnAndWait("pgrep", ["-f", "微信开发者工具"]);
  return chinese.code === 0;
}

export async function forceCloseWechatDevtoolsApp(platform = process.platform) {
  if (platform === "darwin") {
    await spawnAndWait("pkill", ["-f", "wechatwebdevtools"]);
    await spawnAndWait("pkill", ["-f", "微信开发者工具"]);
    return { closed: true, platform };
  }
  if (platform === "win32") {
    await spawnAndWait("taskkill", ["/IM", "WeChatDevTools.exe", "/F"]);
    return { closed: true, platform };
  }
  return { closed: false, platform };
}

async function ensureMacDevtoolsAwakened(cliPath, onStdout, onStderr) {
  if (process.platform !== "darwin") return;
  if (await isMacDevtoolsRunning()) return;

  for (const appPath of createMacAppCandidates(cliPath)) {
    if (!fs.existsSync(appPath)) continue;
    onStdout?.(`[weapp-mcp] WeChat DevTools not running; opening ${appPath}\n`);
    const openResult = await spawnAndWait("open", ["-a", appPath]);
    if (openResult.code !== 0) {
      onStderr?.(
        `[weapp-mcp] Failed to open ${appPath}: ${openResult.stderr || "unknown error"}\n`
      );
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 1500));
    if (await isMacDevtoolsRunning()) return;
  }
}

export async function launchWechatDevtools({
  cliPath,
  projectPath,
  autoPort,
  detached = false,
  onStdout,
  onStderr,
}) {
  await ensureMacDevtoolsAwakened(cliPath, onStdout, onStderr);
  const args = ["auto", "--project", projectPath, "--auto-port", String(autoPort)];
  const payload = createSpawnPayload(cliPath, args);

  const child = spawn(payload.command, payload.args, {
    detached,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  child.stdout?.on("data", (chunk) => onStdout?.(chunk));
  child.stderr?.on("data", (chunk) => onStderr?.(chunk));

  return child;
}

export async function closeWechatDevtools(child) {
  if (!child || child.killed) return { closed: false };
  child.kill();
  return { closed: true, pid: child.pid };
}
