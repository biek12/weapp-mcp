import { spawn } from "node:child_process";
import path from "node:path";

function createSpawnPayload(cliPath, args) {
  const ext = path.extname(cliPath).toLowerCase();

  if (ext === ".bat" || ext === ".cmd") {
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

export async function launchWechatDevtools({
  cliPath,
  projectPath,
  autoPort,
  detached = false,
  onStdout,
  onStderr,
}) {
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