import path from "node:path";

import { capturePage, getElement } from "../adapters/automator.js";
import { resolveScenePaths } from "../core/config.js";
import { ensureDir, writeJsonFile } from "../core/fs.js";
import { invariant } from "../core/assert.js";

async function captureScene(context, { scene, theme, locale, device }) {
  const config = await context.ensureLoaded();
  invariant(context.currentPage, "No active page");
  const paths = resolveScenePaths(config, { scene, theme, locale, device });
  await ensureDir(path.dirname(paths.currentPath));
  await capturePage(context.miniProgram, context.currentPage, paths.currentPath);
  context.state.lastArtifacts[scene] = {
    currentPath: paths.currentPath,
    baselinePath: paths.baselinePath,
    diffPath: paths.diffPath,
    reportJsonPath: paths.reportJsonPath,
    reportHtmlPath: paths.reportHtmlPath,
  };
  await context.saveState();
  context.log("capture-scene", { scene, currentPath: paths.currentPath });
  return paths;
}

export async function capturePageScreenshotTool(context, input) {
  const paths = await captureScene(context, input);
  return {
    ok: true,
    scene: input.scene,
    path: paths.currentPath,
  };
}

export async function captureElementScreenshotTool(context, input) {
  const paths = await captureScene(context, input);
  const element = await getElement(context.currentPage, input.selector);
  let meta = {};
  if (typeof element.offset === "function") {
    try { meta.offset = await element.offset(); } catch {}
  }
  if (typeof element.size === "function") {
    try { meta.size = await element.size(); } catch {}
  }
  return {
    ok: true,
    scene: input.scene,
    selector: input.selector,
    fullPagePath: paths.currentPath,
    element: meta,
    note: "Element cropping is environment-specific; this V2 package stores full-page capture plus element metadata for deterministic post-processing.",
  };
}

export async function captureSnapshotTool(context, input) {
  const paths = await captureScene(context, input);
  let data = null;
  let wxml = null;
  if (typeof context.currentPage.data === "function") {
    try {
      data = await context.currentPage.data();
      await writeJsonFile(paths.pageDataPath, data);
    } catch {
      data = null;
    }
  }
  if (typeof context.currentPage.wxml === "function") {
    try {
      wxml = await context.currentPage.wxml();
      await import("node:fs/promises").then((fs) => fs.writeFile(paths.pageWxmlPath, String(wxml), "utf8"));
    } catch {
      wxml = null;
    }
  }
  return {
    ok: true,
    scene: input.scene,
    screenshotPath: paths.currentPath,
    pageDataPath: data ? paths.pageDataPath : null,
    pageWxmlPath: wxml ? paths.pageWxmlPath : null,
  };
}
