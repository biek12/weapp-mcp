import fs from "node:fs";
import path from "node:path";

import { ensureDir, readJsonFile, writeJsonFile } from "./fs.js";
import { defaultConfig } from "./defaults.js";
import { mergeConfig, resolveConfigEnv, validateConfig } from "./config.js";

export class AppContext {
  constructor({ configPath, cwd }) {
    this.cwd = cwd;
    this.bootstrapConfigPath = configPath;
    this.config = null;
    this.configPath = null;
    this.miniProgram = null;
    this.currentPage = null;
    this.devtoolsProcess = null;
    this.actionLog = [];
    this.devtoolsStdout = [];
    this.devtoolsStderr = [];
    this.state = {
      connectedAt: null,
      lastArtifacts: {},
      lastVisualSuite: null,
    };
  }

  log(event, payload = {}) {
    const entry = {
      ts: new Date().toISOString(),
      event,
      payload,
    };
    this.actionLog.push(entry);
    if (this.actionLog.length > 500) {
      this.actionLog.shift();
    }
    return entry;
  }

  appendDevtoolsStdout(chunk) {
    this.devtoolsStdout.push(String(chunk));
    if (this.devtoolsStdout.length > 500) this.devtoolsStdout.shift();
  }

  appendDevtoolsStderr(chunk) {
    this.devtoolsStderr.push(String(chunk));
    if (this.devtoolsStderr.length > 500) this.devtoolsStderr.shift();
  }

  async ensureLoaded(explicitConfigPath) {
    if (this.config) return this.config;
    const resolved = await this.loadConfig(explicitConfigPath);
    return resolved;
  }

  async loadConfig(explicitConfigPath) {
    const candidate = explicitConfigPath || this.bootstrapConfigPath || path.join(this.cwd, "weapp-mcp.config.json");
    let diskConfig = {};
    if (fs.existsSync(candidate)) {
      diskConfig = await readJsonFile(candidate);
    }
    const merged = mergeConfig(defaultConfig(this.cwd), diskConfig);
    const resolved = resolveConfigEnv(merged);
    validateConfig(resolved);
    this.config = resolved;
    this.configPath = candidate;
    await ensureDir(resolved.visual.baselineDir);
    await ensureDir(resolved.visual.currentDir);
    await ensureDir(resolved.visual.diffDir);
    await ensureDir(resolved.visual.reportDir);
    await ensureDir(path.dirname(candidate));
    this.log("config-loaded", { configPath: candidate });
    return resolved;
  }

  async saveState() {
    if (!this.config) return;
    const statePath = path.join(this.config.runtime.stateDir, "session-state.json");
    await ensureDir(path.dirname(statePath));
    await writeJsonFile(statePath, {
      lastArtifacts: this.state.lastArtifacts,
      lastVisualSuite: this.state.lastVisualSuite,
      updatedAt: new Date().toISOString(),
    });
  }
}
