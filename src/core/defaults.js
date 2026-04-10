import path from "node:path";

export function defaultConfig(cwd) {
  const artifactsRoot = path.join(cwd, "artifacts");
  return {
    projectName: "weapp-project",
    projectRoot: cwd,
    distPath: path.join(cwd, "dist", "dev", "mp-weixin"),
    build: {
      command: "npm run dev:mp-weixin",
      cwd,
      env: {},
    },
    devtools: {
      cliPath: "C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat",
      autoPort: 9420,
      detached: false,
      logFile: null,
    },
    runtime: {
      stateDir: path.join(artifactsRoot, ".runtime"),
      defaultWaitMs: 1200,
    },
    visual: {
      platform: "mp-weixin",
      device: "default-device",
      theme: "light",
      locale: "zh-CN",
      threshold: 0.1,
      maxMismatchRatio: 0.001,
      baselineDir: path.join(cwd, "baselines"),
      currentDir: path.join(artifactsRoot, "current"),
      diffDir: path.join(artifactsRoot, "diff"),
      reportDir: path.join(artifactsRoot, "reports"),
    },
    suite: {
      defaultPath: path.join(cwd, "examples", "suites", "default.visual-suite.json"),
      retryCount: 1,
    },
  };
}
