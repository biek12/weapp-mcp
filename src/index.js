#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

import { AppContext } from "./core/context.js";
import { resolveCliArgs } from "./core/cli.js";
import { toolResult, toolErrorText } from "./core/mcp-result.js";
import { loadConfigTool } from "./tools/load-config.js";
import { buildMiniappTool } from "./tools/build-miniapp.js";
import { launchDevtoolsTool, closeDevtoolsTool } from "./tools/devtools.js";
import { connectSessionTool, disconnectSessionTool } from "./tools/session.js";
import {
  getActivePageTool,
  navigateToTool,
  redirectToTool,
  relaunchTool,
  switchTabTool,
  waitForTool,
  waitForSelectorTool,
} from "./tools/page.js";
import {
  queryElementTool,
  tapElementTool,
  inputTextTool,
  scrollPageTool,
} from "./tools/element.js";
import {
  getPageDataTool,
  setPageDataTool,
  callPageMethodTool,
} from "./tools/page-data.js";
import {
  capturePageScreenshotTool,
  captureElementScreenshotTool,
  captureSnapshotTool,
} from "./tools/screenshot.js";
import {
  compareWithBaselineTool,
  approveBaselineTool,
  runVisualSuiteTool,
} from "./tools/visual.js";
import { collectDiagnosticsTool } from "./tools/diagnostics.js";

const cliArgs = resolveCliArgs(process.argv.slice(2));
const context = new AppContext({ configPath: cliArgs.configPath, cwd: process.cwd() });

const server = new McpServer({
  name: "weapp-mcp-visual-regression",
  version: "2.0.0",
});

function register(name, description, shape, handler) {
  server.registerTool(
    name,
    {
      title: name,
      description,
      inputSchema: z.object(shape),
    },
    async (input) => {
      try {
        const result = await handler(context, input ?? {});
        return toolResult(result);
      } catch (error) {
        const message = toolErrorText(error);
        context.log("tool-error", { name, message });
        return {
          content: [{ type: "text", text: message }],
          isError: true,
        };
      }
    }
  );
}

register("load_config", "Load and validate server configuration.", {
  configPath: z.string().optional(),
}, loadConfigTool);

register("build_miniapp", "Build or compile uni-app project to mp-weixin.", {
  command: z.string().optional(),
  cwd: z.string().optional(),
  env: z.record(z.string()).optional(),
}, buildMiniappTool);

register("launch_devtools", "Launch WeChat DevTools with automation port.", {
  cliPath: z.string().optional(),
  projectPath: z.string().optional(),
  autoPort: z.number().int().positive().optional(),
  detached: z.boolean().optional(),
}, launchDevtoolsTool);

register("close_devtools", "Close the spawned WeChat DevTools process if managed by this MCP server.", {}, closeDevtoolsTool);

register("connect_session", "Connect to a running mini program session through miniprogram-automator.", {
  projectPath: z.string().optional(),
  cliPath: z.string().optional(),
  autoPort: z.number().int().positive().optional(),
  mode: z.enum(["launch", "connect", "auto"]).optional(),
  wsEndpoint: z.string().optional(),
}, connectSessionTool);

register("disconnect_session", "Disconnect and release the active mini program session.", {}, disconnectSessionTool);

register("get_active_page", "Return the current active page route and metadata.", {}, getActivePageTool);
register("navigate_to", "Navigate to a page using miniProgram.navigateTo.", {
  path: z.string(),
}, navigateToTool);
register("redirect_to", "Navigate using redirectTo.", {
  path: z.string(),
}, redirectToTool);
register("switch_tab", "Switch tab page.", {
  path: z.string(),
}, switchTabTool);
register("relaunch", "Re-launch the mini program at a route.", {
  path: z.string(),
}, relaunchTool);
register("wait_for", "Wait a given number of milliseconds.", {
  ms: z.number().int().nonnegative(),
}, waitForTool);
register("wait_for_selector", "Wait until an element exists on the current page.", {
  selector: z.string(),
  timeoutMs: z.number().int().positive().optional(),
  intervalMs: z.number().int().positive().optional(),
}, waitForSelectorTool);

register("query_element", "Query an element by selector and return lightweight metadata.", {
  selector: z.string(),
}, queryElementTool);
register("tap_element", "Tap an element by selector.", {
  selector: z.string(),
}, tapElementTool);
register("input_text", "Input text into an element.", {
  selector: z.string(),
  text: z.string(),
}, inputTextTool);
register("scroll_page", "Scroll the page or a scroll-view element.", {
  selector: z.string().optional(),
  deltaX: z.number().optional(),
  deltaY: z.number().optional(),
}, scrollPageTool);

register("get_page_data", "Return current page data.", {}, getPageDataTool);
register("set_page_data", "Set current page data.", {
  data: z.record(z.any()),
}, setPageDataTool);
register("call_page_method", "Call a page method with optional arguments.", {
  method: z.string(),
  args: z.array(z.any()).optional(),
}, callPageMethodTool);

register("capture_page_screenshot", "Capture a page screenshot and save it to artifacts/current.", {
  scene: z.string(),
  theme: z.string().optional(),
  locale: z.string().optional(),
  device: z.string().optional(),
}, capturePageScreenshotTool);
register("capture_element_screenshot", "Capture an element screenshot by cropping from full-page capture.", {
  selector: z.string(),
  scene: z.string(),
  theme: z.string().optional(),
  locale: z.string().optional(),
  device: z.string().optional(),
}, captureElementScreenshotTool);
register("capture_snapshot", "Capture page data, WXML and screenshot in one step.", {
  scene: z.string(),
  theme: z.string().optional(),
  locale: z.string().optional(),
  device: z.string().optional(),
}, captureSnapshotTool);

register("compare_with_baseline", "Compare current screenshot to stored baseline and emit JSON + HTML report.", {
  scene: z.string(),
  currentPath: z.string().optional(),
  theme: z.string().optional(),
  locale: z.string().optional(),
  device: z.string().optional(),
  masks: z.array(z.object({
    selector: z.string().optional(),
    x: z.number().optional(),
    y: z.number().optional(),
    width: z.number().optional(),
    height: z.number().optional(),
  })).optional(),
  threshold: z.number().optional(),
  maxMismatchRatio: z.number().optional(),
}, compareWithBaselineTool);

register("approve_baseline", "Promote the latest current screenshot to baseline.", {
  scene: z.string(),
  currentPath: z.string().optional(),
  theme: z.string().optional(),
  locale: z.string().optional(),
  device: z.string().optional(),
}, approveBaselineTool);

register("run_visual_suite", "Run all scenes from a suite JSON file.", {
  suitePath: z.string().optional(),
  updateBaselines: z.boolean().optional(),
}, runVisualSuiteTool);

register("collect_diagnostics", "Collect action logs, spawned process info, artifact pointers and optional file tails.", {
  tailLines: z.number().int().positive().optional(),
}, collectDiagnosticsTool);

const transport = new StdioServerTransport();
await server.connect(transport);
context.log("server-started", {
  configPath: context.bootstrapConfigPath,
  cwd: context.cwd,
});
