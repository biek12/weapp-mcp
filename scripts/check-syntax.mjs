import fs from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

async function walk(dir, collected = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(full, collected);
    } else if (entry.isFile() && full.endsWith('.js')) {
      collected.push(full);
    }
  }
  return collected;
}

const files = await walk(path.join(process.cwd(), 'src'));
for (const file of files) {
  await execFileAsync(process.execPath, ['--check', file]);
}
console.log(`Syntax check passed for ${files.length} files.`);
