import { connectMiniProgram, disconnectMiniProgram, getCurrentPage } from "../adapters/automator.js";

export async function connectSessionTool(context, input) {
  const config = await context.ensureLoaded();
  const projectPath = input.projectPath || config.distPath;
  const cliPath = input.cliPath || config.devtools.cliPath;
  const autoPort = input.autoPort || config.devtools.autoPort;
  const mode = input.mode || "auto";
  const wsEndpoint = input.wsEndpoint || `ws://127.0.0.1:${autoPort}`;
  const miniProgram = await connectMiniProgram({
    mode,
    cliPath,
    projectPath,
    autoPort,
    wsEndpoint,
  });
  context.miniProgram = miniProgram;
  context.currentPage = await getCurrentPage(miniProgram);
  context.state.connectedAt = new Date().toISOString();
  context.log("session-connect", { mode, projectPath, autoPort });
  return {
    ok: true,
    mode,
    projectPath,
    autoPort,
    connectedAt: context.state.connectedAt,
  };
}

export async function disconnectSessionTool(context) {
  const result = await disconnectMiniProgram(context.miniProgram);
  context.miniProgram = null;
  context.currentPage = null;
  context.log("session-disconnect", result);
  return { ok: true, ...result };
}
