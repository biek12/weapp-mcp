import { launchWechatDevtools, closeWechatDevtools } from "../adapters/wechat-cli.js";
import { sleep } from "../core/sleep.js";

export async function launchDevtoolsTool(context, input) {
  const config = await context.ensureLoaded();
  const cliPath = input.cliPath || config.devtools.cliPath;
  const projectPath = input.projectPath || config.distPath;
  const autoPort = input.autoPort || config.devtools.autoPort;
  const detached = input.detached ?? config.devtools.detached;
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
    pid: child.pid,
  };
}

export async function closeDevtoolsTool(context) {
  const result = await closeWechatDevtools(context.devtoolsProcess);
  context.devtoolsProcess = null;
  context.log("devtools-close", result);
  return { ok: true, ...result };
}
