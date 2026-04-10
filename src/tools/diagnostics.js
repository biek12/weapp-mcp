import { readTextTail } from "../core/fs.js";

export async function collectDiagnosticsTool(context, input) {
  const config = await context.ensureLoaded();
  const tailLines = input.tailLines ?? 120;
  let devtoolsLogTail = null;
  if (config.devtools.logFile) {
    try {
      devtoolsLogTail = await readTextTail(config.devtools.logFile, tailLines);
    } catch {
      devtoolsLogTail = null;
    }
  }

  return {
    ok: true,
    connectedAt: context.state.connectedAt,
    currentPageRoute: context.currentPage?.route || context.currentPage?.path || null,
    lastArtifacts: context.state.lastArtifacts,
    lastVisualSuite: context.state.lastVisualSuite,
    actionLog: context.actionLog.slice(-tailLines),
    devtoolsProcess: context.devtoolsProcess ? {
      pid: context.devtoolsProcess.pid,
      killed: context.devtoolsProcess.killed,
      exitCode: context.devtoolsProcess.exitCode,
      signalCode: context.devtoolsProcess.signalCode,
    } : null,
    devtoolsStdoutTail: context.devtoolsStdout.slice(-tailLines),
    devtoolsStderrTail: context.devtoolsStderr.slice(-tailLines),
    devtoolsLogTail,
  };
}
