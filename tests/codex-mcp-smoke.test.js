import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { mkdtemp, writeFile } from "node:fs/promises";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

test("codex can connect over stdio, list tools, and call load_config", async () => {
  const tempRoot = await mkdtemp(path.join(os.tmpdir(), "weapp-mcp-codex-smoke-"));
  const configPath = path.join(tempRoot, "weapp-mcp.config.json");
  const projectRoot = path.join(tempRoot, "demo-project");
  const artifactsRoot = path.join(tempRoot, "artifacts");

  const config = {
    projectName: "codex-smoke",
    projectRoot,
    distPath: path.join(projectRoot, "dist", "dev", "mp-weixin"),
    build: {
      command: "npm run dev:mp-weixin",
      cwd: projectRoot,
      env: {},
    },
    devtools: {
      cliPath: "C:/Program Files (x86)/Tencent/WeChatDevTools/cli.bat",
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
      device: "iPhone-13",
      theme: "light",
      locale: "zh-CN",
      threshold: 0.1,
      maxMismatchRatio: 0.001,
      baselineDir: path.join(tempRoot, "baselines"),
      currentDir: path.join(artifactsRoot, "current"),
      diffDir: path.join(artifactsRoot, "diff"),
      reportDir: path.join(artifactsRoot, "reports"),
    },
    suite: {
      defaultPath: path.join(process.cwd(), "examples", "suites", "default.visual-suite.json"),
      retryCount: 1,
    },
  };

  await writeFile(configPath, JSON.stringify(config, null, 2), "utf8");

  const transport = new StdioClientTransport({
    command: "node",
    args: ["src/index.js", "--config", configPath],
    cwd: process.cwd(),
  });
  const client = new Client({ name: "codex-mcp-smoke-test", version: "1.0.0" });

  try {
    await client.connect(transport);

    const { tools } = await client.listTools();
    assert.ok(Array.isArray(tools));
    assert.ok(tools.length >= 20);
    assert.ok(tools.some((tool) => tool.name === "load_config"));
    assert.ok(tools.some((tool) => tool.name === "run_visual_suite"));

    const response = await client.callTool({
      name: "load_config",
      arguments: {},
    });
    assert.notEqual(response.isError, true);
    assert.ok(response.structuredContent);
    assert.equal(response.structuredContent.ok, true);
    assert.equal(response.structuredContent.configPath, configPath);
  } finally {
    await client.close();
  }
});
