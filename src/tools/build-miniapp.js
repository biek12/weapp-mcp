import { execCommand } from "../core/exec.js";

export async function buildMiniappTool(context, input) {
  const config = await context.ensureLoaded();
  const command = input.command || config.build.command;
  const cwd = input.cwd || config.build.cwd || config.projectRoot;
  const env = { ...(config.build.env || {}), ...(input.env || {}) };
  context.log("build-start", { command, cwd });
  const result = await execCommand(command, { cwd, env });
  context.log("build-finish", { command, code: result.code, ok: result.ok });
  return {
    ok: result.ok,
    command,
    cwd,
    code: result.code,
    stdout: result.stdout,
    stderr: result.stderr,
  };
}
