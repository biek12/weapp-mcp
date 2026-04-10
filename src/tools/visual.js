import path from "node:path";

import { compareImages } from "../adapters/image-diff.js";
import { writeVisualReport } from "../adapters/report.js";
import { resolveScenePaths } from "../core/config.js";
import { copyFile, fileExists, readJsonFile } from "../core/fs.js";
import { capturePageScreenshotTool } from "./screenshot.js";

async function normalizeMasks(context, masks) {
  const output = [];
  for (const mask of masks || []) {
    if (mask && typeof mask.x === "number") {
      output.push(mask);
      continue;
    }
    if (mask?.selector) {
      try {
        const element = await context.currentPage.$(mask.selector);
        if (element && typeof element.offset === "function" && typeof element.size === "function") {
          const offset = await element.offset();
          const size = await element.size();
          output.push({
            selector: mask.selector,
            x: offset.left ?? offset.x ?? 0,
            y: offset.top ?? offset.y ?? 0,
            width: size.width ?? 0,
            height: size.height ?? 0,
          });
        }
      } catch {
        // ignore individual selector mask failures
      }
    }
  }
  return output;
}

export async function compareWithBaselineTool(context, input) {
  const config = await context.ensureLoaded();
  const paths = resolveScenePaths(config, input);
  const currentPath = input.currentPath || paths.currentPath;

  if (!(await fileExists(currentPath))) {
    await capturePageScreenshotTool(context, input);
  }

  if (!(await fileExists(paths.baselinePath))) {
    throw new Error(`Baseline not found for scene ${input.scene}: ${paths.baselinePath}`);
  }

  const normalizedMasks = await normalizeMasks(context, input.masks || []);
  const diff = await compareImages({
    baselinePath: paths.baselinePath,
    currentPath,
    diffPath: paths.diffPath,
    threshold: input.threshold ?? config.visual.threshold,
    masks: normalizedMasks,
  });

  const maxMismatchRatio = input.maxMismatchRatio ?? config.visual.maxMismatchRatio;
  const result = {
    ok: true,
    scene: input.scene,
    baselinePath: paths.baselinePath,
    currentPath,
    diffPath: paths.diffPath,
    reportJsonPath: paths.reportJsonPath,
    reportHtmlPath: paths.reportHtmlPath,
    mismatchPixels: diff.mismatchPixels,
    mismatchRatio: diff.mismatchRatio,
    threshold: input.threshold ?? config.visual.threshold,
    maxMismatchRatio,
    masks: normalizedMasks,
    passed: diff.mismatchRatio <= maxMismatchRatio,
    comparedAt: new Date().toISOString(),
  };

  await writeVisualReport({
    reportJsonPath: paths.reportJsonPath,
    reportHtmlPath: paths.reportHtmlPath,
    result,
  });
  context.state.lastArtifacts[input.scene] = result;
  await context.saveState();
  context.log("visual-compare", { scene: input.scene, passed: result.passed, mismatchRatio: result.mismatchRatio });
  return result;
}

export async function approveBaselineTool(context, input) {
  const config = await context.ensureLoaded();
  const paths = resolveScenePaths(config, input);
  const currentPath = input.currentPath || paths.currentPath;
  if (!(await fileExists(currentPath))) {
    throw new Error(`Current screenshot not found: ${currentPath}`);
  }
  await copyFile(currentPath, paths.baselinePath);
  context.log("baseline-approve", { scene: input.scene, baselinePath: paths.baselinePath, currentPath });
  return {
    ok: true,
    scene: input.scene,
    baselinePath: paths.baselinePath,
    currentPath,
  };
}

async function runScene(context, suiteScene, options) {
  const navigation = suiteScene.navigation || "reLaunch";
  if (suiteScene.route) {
    if (navigation === "switchTab") {
      await context.miniProgram.switchTab(suiteScene.route);
    } else if (navigation === "navigateTo") {
      await context.miniProgram.navigateTo(suiteScene.route);
    } else if (navigation === "redirectTo") {
      await context.miniProgram.redirectTo(suiteScene.route);
    } else {
      await context.miniProgram.reLaunch(suiteScene.route);
    }
    await new Promise((resolve) => setTimeout(resolve, suiteScene.waitMs ?? context.config.runtime.defaultWaitMs));
    if (typeof context.miniProgram.currentPage === "function") {
      context.currentPage = await context.miniProgram.currentPage();
    }
  }

  for (const assertion of suiteScene.assertions || []) {
    if (assertion.type === "exists") {
      const element = await context.currentPage.$(assertion.selector);
      if (!element) {
        throw new Error(`Assertion failed: selector not found: ${assertion.selector}`);
      }
    }
  }

  await capturePageScreenshotTool(context, {
    scene: suiteScene.scene,
    theme: suiteScene.theme || options.theme,
    locale: suiteScene.locale || options.locale,
    device: suiteScene.device || options.device,
  });

  if (options.updateBaselines) {
    return await approveBaselineTool(context, {
      scene: suiteScene.scene,
      theme: suiteScene.theme || options.theme,
      locale: suiteScene.locale || options.locale,
      device: suiteScene.device || options.device,
    });
  }

  return await compareWithBaselineTool(context, {
    scene: suiteScene.scene,
    theme: suiteScene.theme || options.theme,
    locale: suiteScene.locale || options.locale,
    device: suiteScene.device || options.device,
    masks: suiteScene.masks,
    threshold: suiteScene.threshold,
    maxMismatchRatio: suiteScene.maxMismatchRatio,
  });
}

export async function runVisualSuiteTool(context, input) {
  const config = await context.ensureLoaded();
  const suitePath = input.suitePath || config.suite.defaultPath;
  const suite = await readJsonFile(suitePath);
  const startedAt = new Date().toISOString();
  const summary = {
    ok: true,
    suitePath,
    startedAt,
    updateBaselines: Boolean(input.updateBaselines),
    scenes: [],
  };

  for (const suiteScene of suite.suites || []) {
    const retries = suiteScene.retries ?? config.suite.retryCount ?? 0;
    let lastError = null;
    for (let attempt = 0; attempt <= retries; attempt += 1) {
      try {
        const result = await runScene(context, suiteScene, {
          updateBaselines: Boolean(input.updateBaselines),
          theme: config.visual.theme,
          locale: config.visual.locale,
          device: config.visual.device,
        });
        summary.scenes.push({
          name: suiteScene.name,
          scene: suiteScene.scene,
          passed: result.passed ?? true,
          attempt,
          result,
        });
        lastError = null;
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (lastError) {
      summary.ok = false;
      summary.scenes.push({
        name: suiteScene.name,
        scene: suiteScene.scene,
        passed: false,
        error: String(lastError.message || lastError),
      });
    }
  }

  summary.finishedAt = new Date().toISOString();
  summary.failedCount = summary.scenes.filter((item) => item.passed === false).length;
  summary.passedCount = summary.scenes.filter((item) => item.passed !== false).length;

  const suiteReportPath = path.join(config.visual.reportDir, `${path.basename(suitePath, path.extname(suitePath))}.suite-summary.json`);
  await import("../core/fs.js").then(({ writeJsonFile }) => writeJsonFile(suiteReportPath, summary));
  context.state.lastVisualSuite = suiteReportPath;
  await context.saveState();
  context.log("visual-suite", { suitePath, ok: summary.ok, failedCount: summary.failedCount });
  return summary;
}
