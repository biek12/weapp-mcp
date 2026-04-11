# weapp-mcp-visual-regression

本项目是一套面向 **uni-app / 微信小程序** 的本地 MCP Server，给 Codex、VS Code、Claude Desktop 等支持 MCP 的客户端提供可调用工具，目标是让 Agent 能直接完成：

- 编译 `uni-app -> mp-weixin`
- 启动微信开发者工具并暴露自动化端口
- 支持 **macOS + Windows** 的开发者工具调试与自动重连
- 连接 `miniprogram-automator`
- 页面导航、元素查询、点击、输入、滚动
- 页面快照（数据 + WXML + 截图）
- 视觉回归（基线图 / 当前图 / diff 图 / JSON / HTML 报告）
- suite 批量执行
- 基线审批 / 提升
- 适用于 Codex 的 `.codex/config.toml` 示例
- 适用于 GitHub Actions 的 **Windows self-hosted** 工作流示例

> 说明：该工具包在当前交付环境中未连接实际的微信开发者工具进行端到端运行，因此我把代码写成了**可直接落盘、依赖安装后即可运行**的完整工程，同时在 README 中把需要你本机具备的条件、已知边界和接入方式全部写清楚。

---

## 1. 功能清单（V2）

### 1.1 MCP 工具

- `load_config`
- `build_miniapp`
- `launch_devtools`
- `close_devtools`
- `connect_session`
- `disconnect_session`
- `get_active_page`
- `navigate_to`
- `redirect_to`
- `switch_tab`
- `relaunch`
- `wait_for`
- `wait_for_selector`
- `query_element`
- `tap_element`
- `input_text`
- `scroll_page`
- `get_page_data`
- `set_page_data`
- `call_page_method`
- `capture_page_screenshot`
- `capture_element_screenshot`
- `capture_snapshot`
- `compare_with_baseline`
- `approve_baseline`
- `run_visual_suite`
- `collect_diagnostics`

### 1.2 视觉回归能力

- 多维基线目录：`platform/device/theme/locale/scene.png`
- 像素级 diff（`pixelmatch`）
- 支持矩形 mask 与 selector mask
- 输出 `current.png` / `diff.png` / `result.json` / `report.html`
- suite 级失败汇总
- 基线审批（把 current 提升为 baseline）
- 自动重试（suite 级）

### 1.3 V2 增强项

- self-hosted Windows CI 示例
- Codex 项目级配置示例
- suite 配置示例
- 失败时自动导出 HTML 报告
- 诊断输出（动作日志、最近产物路径、微信开发者工具进程信息、可选日志文件 tail）

---

## 2. 运行前提

### 必需

1. Node.js 20+
2. 本地已安装 **微信开发者工具**（macOS 或 Windows）
3. 在微信开发者工具中开启：
   - 服务端口
   - 自动化测试
4. 你的 `uni-app` 项目可以正常编译到 `dist/dev/mp-weixin`

### 推荐

- VS Code + Codex 扩展
- 自建 Windows self-hosted runner（用于 CI）

---

## 3. 安装

```bash
npm install
```

---

## 4. 配置

复制示例文件：

```bash
cp examples/weapp-mcp.config.example.json weapp-mcp.config.json
```

编辑以下字段：

- `projectRoot`
- `distPath`
- `devtools.cliPath`
- `build.command`
- `visual.*`

`devtools.cliPath` 建议：

- macOS（英文安装名）：`/Applications/wechatwebdevtools.app/Contents/MacOS/cli`
- macOS（中文安装名）：`/Applications/微信开发者工具.app/Contents/MacOS/cli`
- Windows：`C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat`

---

## 5. 启动 MCP Server

```bash
npm start
```

---

## 6. Codex / VS Code 接入

把 `examples/.codex/config.toml.example` 复制到你的项目：

```toml
[mcp_servers.weapp]
command = "node"
args = ["D:/tools/weapp-mcp-visual-regression/src/index.js", "--config", "D:/workspace/your-app/weapp-mcp.config.json"]
```

Codex CLI 和 IDE 扩展共享 `config.toml`（可用用户级或项目级配置）。

---

## 7. Mac + Windows 调试使用（重点）

下面是推荐的最小可用流程，适用于 macOS 和 Windows。

### 7.1 先确认 CLI 路径

- macOS:

```bash
ls /Applications/wechatwebdevtools.app/Contents/MacOS/cli
# 或
ls /Applications/微信开发者工具.app/Contents/MacOS/cli
```

- Windows（PowerShell）:

```powershell
Test-Path "C:\Program Files (x86)\Tencent\微信web开发者工具\cli.bat"
```

### 7.2 配置 `weapp-mcp.config.json`

- macOS:

```json
{
  "devtools": {
    "cliPath": "/Applications/wechatwebdevtools.app/Contents/MacOS/cli",
    "autoPort": 9420
  }
}
```

- Windows:

```json
{
  "devtools": {
    "cliPath": "C:/Program Files (x86)/Tencent/微信web开发者工具/cli.bat",
    "autoPort": 9420
  }
}
```

### 7.3 客户端调用顺序（建议）

1. `load_config`
2. `build_miniapp`
3. `launch_devtools`
4. `connect_session`
5. `get_active_page` / `query_element` / `tap_element` 等调试操作

### 7.4 当前实现的跨平台行为

- macOS:
  - 如果开发者工具未运行，会先尝试唤醒 App 再调用 CLI。
  - 若 `autoPort` 上检测到的是“其他项目”，会先关闭开发者工具并重启到目标项目。
- Windows:
  - 当 `cliPath` 为 `.bat/.cmd` 时，会自动通过 `cmd.exe /d /c` 启动，避免直接 spawn 脚本失败。
  - 同样支持“端口已占用且项目不匹配”时的重启策略。

### 7.5 常见问题排查

1. `connect_session` 连不上：
   - 先确认开发者工具里已开启“服务端口/自动化测试”。
   - 再确认 `autoPort` 与实际端口一致，且未被其他进程占用。
2. 启动后连到了错误项目：
   - 重新执行 `launch_devtools`，当前版本会检测并在必要时自动重启到目标 `projectPath`。
3. Windows 能打开工具但命令无反应：
   - 优先使用默认 `cli.bat` 路径，避免把 GUI 可执行文件当 CLI 使用。

---

## 8. 推荐工作流

### 场景 A：Codex 自动修 UI

1. Codex 修改 uni-app 页面代码
2. 调 `build_miniapp`
3. 调 `launch_devtools`
4. 调 `connect_session`
5. 调 `run_visual_suite`
6. 如果失败，读取 HTML/JSON 报告后继续修复

### 场景 B：人工批准基线

1. 改版后运行 `run_visual_suite`
2. 对比 `artifacts/current` 和 `artifacts/diff`
3. 调 `approve_baseline`

---

## 9. suite 配置格式

见：`examples/suites/default.visual-suite.json`

支持字段：

- `name`
- `route`
- `navigation`
- `waitMs`
- `scene`
- `selectors`
- `assertions`
- `masks`
- `retries`
- `theme`
- `locale`
- `device`

---

## 10. GitHub Actions 说明

微信开发者工具通常只能跑在 Windows / macOS 本机环境。仓库里提供的是 **Windows self-hosted runner** 示例：

- `.github/workflows/visual-regression-self-hosted.yml`

请注意：GitHub 官方托管 Linux runner 不适合直接跑微信开发者工具。

---

## 11. 已知边界

1. `miniprogram-automator` 的真实能力以本地安装版本和微信开发者工具版本为准。
2. 本工程的“控制台/网络诊断”采用 **best effort** 策略：
   - 动作日志一定可用
   - 微信开发者工具子进程信息一定可用
   - 配置了日志文件时，可读取日志 tail
   - 原生运行时 console / network hook 若要更细，需要你在业务项目中额外接入埋点桥接
3. 当前交付环境未实际安装微信开发者工具，因此我无法在这里替你跑通最后一步；但代码与结构已按可执行工程组织。

---

## 12. 为什么用这套依赖

MCP TypeScript SDK 官方仓库当前 `main` 分支是 v2 预发布线，仓库说明仍建议在生产中使用 v1.x，直到 v2 稳定发布；同一仓库也给出了 MCP server / client / stdio / Streamable HTTP 的官方 SDK 方向。

Codex 官方文档说明 Codex IDE 扩展和 CLI 共用 `config.toml` 配置层，并支持通过 MCP servers 扩展工具能力。

`miniprogram-automator` 是 npm 上可用的微信小程序自动化 SDK；社区资料显示其典型使用方式包括通过 `launch()` 启动项目、获取当前页面、读取 `page.data()`、定位元素并进行点击等。

视觉回归层使用 `pixelmatch` 做像素级 diff；它是 npm 上常用的图像对比库，适合输出 mismatch 像素数和 diff 图。

---

## 13. 快速命令示例

### 构建

```bash
npm start -- --config ./weapp-mcp.config.json
```

### 在客户端里调用（概念示例）

- `load_config`
- `build_miniapp`
- `launch_devtools`
- `connect_session`
- `run_visual_suite`

---

## 14. 目录说明

```text
src/
  adapters/        # 外部系统适配（devtools CLI / automator / image diff）
  core/            # 上下文、日志、路径、命令执行
  tools/           # MCP 工具处理函数
  index.js         # MCP Server 入口
examples/
  .codex/
  suites/
  weapp-mcp.config.example.json
.github/
  workflows/
artifacts/
  current/
  diff/
  reports/
baselines/
tests/
```

---

## 15. 建议你本机落地顺序

1. 安装依赖 `npm install`
2. 填好 `weapp-mcp.config.json`
3. 单独验证微信开发者工具 CLI 能否打开项目
4. 单独验证 `miniprogram-automator` 能否连上
5. 再让 Codex 接入 MCP

---

## 16. 后续可继续扩展

- 业务埋点桥接：采集 console / request / response
- PR comment 机器人：把截图与 diff 评论到 Pull Request
- 设计稿对比模式：把 Figma 导出的参考图也纳入 diff
- 多语言基线矩阵
- 暗黑模式单独 suite
