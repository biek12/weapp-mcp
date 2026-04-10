import path from "node:path";

function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function mergeConfig(base, override) {
  const output = { ...base };
  for (const [key, value] of Object.entries(override || {})) {
    if (isPlainObject(value) && isPlainObject(base[key])) {
      output[key] = mergeConfig(base[key], value);
    } else {
      output[key] = value;
    }
  }
  return output;
}

export function validateConfig(config) {
  const requiredStringPaths = [
    ["projectRoot"],
    ["distPath"],
    ["build", "command"],
    ["devtools", "cliPath"],
    ["visual", "baselineDir"],
    ["visual", "currentDir"],
    ["visual", "diffDir"],
    ["visual", "reportDir"],
  ];
  for (const parts of requiredStringPaths) {
    let cursor = config;
    for (const part of parts) cursor = cursor?.[part];
    if (typeof cursor !== "string" || cursor.length === 0) {
      throw new Error(`Invalid config: ${parts.join(".")} must be a non-empty string`);
    }
  }
  if (typeof config.devtools.autoPort !== "number") {
    throw new Error("Invalid config: devtools.autoPort must be a number");
  }
  return true;
}

function resolveEnvToken(token) {
  const match = /^\$\{([A-Z0-9_]+)(?::-(.*))?\}$/i.exec(token);
  if (!match) return token;
  const [, name, fallback] = match;
  const value = process.env[name];
  if (typeof value === "string" && value.length > 0) return value;
  if (typeof fallback === "string") return fallback;
  throw new Error(`Missing required environment variable: ${name}`);
}

function resolveEnvDeep(value) {
  if (Array.isArray(value)) {
    return value.map((item) => resolveEnvDeep(item));
  }
  if (value !== null && typeof value === "object") {
    const output = {};
    for (const [key, nested] of Object.entries(value)) {
      output[key] = resolveEnvDeep(nested);
    }
    return output;
  }
  if (typeof value === "string") {
    return resolveEnvToken(value);
  }
  return value;
}

export function resolveConfigEnv(config) {
  return resolveEnvDeep(config);
}

export function resolveScenePaths(config, { scene, theme, locale, device }) {
  const finalTheme = theme || config.visual.theme;
  const finalLocale = locale || config.visual.locale;
  const finalDevice = device || config.visual.device;
  const relDir = path.join(config.visual.platform, finalDevice, finalTheme, finalLocale);
  return {
    relativeDir: relDir,
    baselinePath: path.join(config.visual.baselineDir, relDir, `${scene}.png`),
    currentPath: path.join(config.visual.currentDir, relDir, `${scene}.png`),
    diffPath: path.join(config.visual.diffDir, relDir, `${scene}.diff.png`),
    reportJsonPath: path.join(config.visual.reportDir, relDir, `${scene}.json`),
    reportHtmlPath: path.join(config.visual.reportDir, relDir, `${scene}.html`),
    pageDataPath: path.join(config.visual.reportDir, relDir, `${scene}.page-data.json`),
    pageWxmlPath: path.join(config.visual.reportDir, relDir, `${scene}.wxml.txt`),
  };
}
