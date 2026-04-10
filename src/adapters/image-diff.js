import fs from "node:fs";
import path from "node:path";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

import { ensureDir } from "../core/fs.js";

function loadPng(filePath) {
  return PNG.sync.read(fs.readFileSync(filePath));
}

function applyRectMask(png, mask) {
  const x0 = Math.max(0, Math.floor(mask.x ?? 0));
  const y0 = Math.max(0, Math.floor(mask.y ?? 0));
  const width = Math.max(0, Math.floor(mask.width ?? 0));
  const height = Math.max(0, Math.floor(mask.height ?? 0));
  for (let y = y0; y < Math.min(png.height, y0 + height); y += 1) {
    for (let x = x0; x < Math.min(png.width, x0 + width); x += 1) {
      const index = (png.width * y + x) << 2;
      png.data[index] = 0;
      png.data[index + 1] = 0;
      png.data[index + 2] = 0;
      png.data[index + 3] = 0;
    }
  }
}

export async function compareImages({ baselinePath, currentPath, diffPath, threshold = 0.1, masks = [] }) {
  const baseline = loadPng(baselinePath);
  const current = loadPng(currentPath);

  if (baseline.width !== current.width || baseline.height !== current.height) {
    throw new Error(`Image dimensions do not match: baseline ${baseline.width}x${baseline.height}, current ${current.width}x${current.height}`);
  }

  for (const mask of masks) {
    if (typeof mask.x === "number" && typeof mask.y === "number" && typeof mask.width === "number" && typeof mask.height === "number") {
      applyRectMask(baseline, mask);
      applyRectMask(current, mask);
    }
  }

  const diff = new PNG({ width: baseline.width, height: baseline.height });
  const mismatchPixels = pixelmatch(
    baseline.data,
    current.data,
    diff.data,
    baseline.width,
    baseline.height,
    { threshold }
  );

  await ensureDir(path.dirname(diffPath));
  fs.writeFileSync(diffPath, PNG.sync.write(diff));

  const totalPixels = baseline.width * baseline.height;
  const mismatchRatio = totalPixels > 0 ? mismatchPixels / totalPixels : 0;

  return {
    baselineWidth: baseline.width,
    baselineHeight: baseline.height,
    mismatchPixels,
    mismatchRatio,
    diffPath,
  };
}
