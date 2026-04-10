import path from "node:path";

import { ensureDir, writeJsonFile } from "../core/fs.js";

function relativePath(fromFile, target) {
  return path.relative(path.dirname(fromFile), target).replaceAll("\\", "/");
}

export async function writeVisualReport({ reportJsonPath, reportHtmlPath, result }) {
  await writeJsonFile(reportJsonPath, result);
  await ensureDir(path.dirname(reportHtmlPath));

  const baselineRel = relativePath(reportHtmlPath, result.baselinePath);
  const currentRel = relativePath(reportHtmlPath, result.currentPath);
  const diffRel = relativePath(reportHtmlPath, result.diffPath);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Visual Report - ${escapeHtml(result.scene)}</title>
<style>
body { font-family: Inter, Arial, sans-serif; margin: 24px; color: #111827; }
code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.badge { display:inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; }
.pass { background:#dcfce7; color:#166534; }
.fail { background:#fee2e2; color:#991b1b; }
.grid { display:grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; margin-top: 20px; }
.card { border:1px solid #e5e7eb; border-radius: 16px; padding: 14px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
img { width:100%; border:1px solid #e5e7eb; border-radius: 12px; }
.small { color:#6b7280; font-size:12px; }
</style>
</head>
<body>
  <h1>${escapeHtml(result.scene)}</h1>
  <p>
    <span class="badge ${result.passed ? "pass" : "fail"}">${result.passed ? "PASS" : "FAIL"}</span>
  </p>
  <pre>${escapeHtml(JSON.stringify({
    mismatchPixels: result.mismatchPixels,
    mismatchRatio: result.mismatchRatio,
    maxMismatchRatio: result.maxMismatchRatio,
    threshold: result.threshold,
  }, null, 2))}</pre>
  <div class="grid">
    <div class="card">
      <h2>Baseline</h2>
      <div class="small">${escapeHtml(result.baselinePath)}</div>
      <img src="${baselineRel}" alt="baseline" />
    </div>
    <div class="card">
      <h2>Current</h2>
      <div class="small">${escapeHtml(result.currentPath)}</div>
      <img src="${currentRel}" alt="current" />
    </div>
    <div class="card">
      <h2>Diff</h2>
      <div class="small">${escapeHtml(result.diffPath)}</div>
      <img src="${diffRel}" alt="diff" />
    </div>
  </div>
</body>
</html>`;

  await BunLikeWrite(reportHtmlPath, html);
}

async function BunLikeWrite(filePath, text) {
  await import("node:fs/promises").then((fs) => fs.writeFile(filePath, text, "utf8"));
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
