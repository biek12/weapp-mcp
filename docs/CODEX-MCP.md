# Codex MCP Integration

This server is compatible with Codex MCP over `stdio`.

## 1. Add Codex project config

Create `.codex/config.toml` in your uni-app project:

```toml
model = "gpt-5.4"

[mcp_servers.weapp]
command = "node"
args = ["D:/Users/Administrator/Desktop/weapp-mcp-v2/src/index.js", "--config", "D:/Users/Administrator/Desktop/chat_trainer_uniapp/weapp-mcp.config.json"]
startup_timeout_sec = 20
tool_timeout_sec = 120
enabled = true
required = false
```

## 2. Add MCP runtime config

Create `weapp-mcp.config.json` in the uni-app project root:

```json
{
  "projectName": "chat_trainer_uniapp",
  "projectRoot": "D:/Users/Administrator/Desktop/chat_trainer_uniapp",
  "distPath": "D:/Users/Administrator/Desktop/chat_trainer_uniapp/dist/dev/mp-weixin",
  "build": {
    "command": "npm run dev:mp-weixin",
    "cwd": "D:/Users/Administrator/Desktop/chat_trainer_uniapp",
    "env": {}
  },
  "devtools": {
    "cliPath": "C:/Program Files (x86)/Tencent/WeChatDevTools/cli.bat",
    "autoPort": 9420,
    "detached": false,
    "logFile": null
  },
  "runtime": {
    "stateDir": "D:/Users/Administrator/Desktop/chat_trainer_uniapp/artifacts/.runtime",
    "defaultWaitMs": 1200
  },
  "visual": {
    "platform": "mp-weixin",
    "device": "iPhone-13",
    "theme": "light",
    "locale": "zh-CN",
    "threshold": 0.1,
    "maxMismatchRatio": 0.001,
    "baselineDir": "D:/Users/Administrator/Desktop/chat_trainer_uniapp/baselines",
    "currentDir": "D:/Users/Administrator/Desktop/chat_trainer_uniapp/artifacts/current",
    "diffDir": "D:/Users/Administrator/Desktop/chat_trainer_uniapp/artifacts/diff",
    "reportDir": "D:/Users/Administrator/Desktop/chat_trainer_uniapp/artifacts/reports"
  },
  "suite": {
    "defaultPath": "D:/Users/Administrator/Desktop/weapp-mcp-v2/examples/suites/default.visual-suite.json",
    "retryCount": 1
  }
}
```

## 3. Smoke test from this repository

```bash
npm run test:codex-mcp
```

This test starts the MCP server through stdio, lists tools, and calls `load_config`.
