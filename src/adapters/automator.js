async function loadAutomator() {
  const module = await import("miniprogram-automator");
  return module.default || module;
}

export async function connectMiniProgram({ mode = "auto", cliPath, projectPath, autoPort, wsEndpoint }) {
  const automator = await loadAutomator();

  if (mode === "launch") {
    return await automator.launch({ cliPath, projectPath, autoPort });
  }

  if (mode === "connect") {
    if (typeof automator.connect !== "function") {
      throw new Error("The installed miniprogram-automator does not expose connect()");
    }
    if (wsEndpoint) {
      return await automator.connect({ wsEndpoint });
    }
    return await automator.connect({ autoPort });
  }

  try {
    if (typeof automator.connect === "function") {
      return await automator.connect(wsEndpoint ? { wsEndpoint } : { autoPort });
    }
  } catch {
    // Fallback to launch below.
  }
  return await automator.launch({ cliPath, projectPath, autoPort });
}

export async function disconnectMiniProgram(miniProgram) {
  if (!miniProgram) return { disconnected: false };
  if (typeof miniProgram.close === "function") {
    await miniProgram.close();
  }
  return { disconnected: true };
}

export async function getCurrentPage(miniProgram) {
  if (!miniProgram) throw new Error("No active mini program session");
  if (typeof miniProgram.currentPage === "function") {
    return await miniProgram.currentPage();
  }
  if (typeof miniProgram.getCurrentPage === "function") {
    return await miniProgram.getCurrentPage();
  }
  throw new Error("Unable to resolve current page from miniprogram-automator instance");
}

export async function routePage(miniProgram, action, path) {
  if (!miniProgram) throw new Error("No active mini program session");
  const fn = miniProgram[action];
  if (typeof fn !== "function") {
    throw new Error(`miniProgram.${action} is not available`);
  }
  return await fn.call(miniProgram, path);
}

export async function getElement(page, selector) {
  const element = await page.$(selector);
  if (!element) {
    throw new Error(`Element not found: ${selector}`);
  }
  return element;
}

export async function elementMeta(element) {
  const output = {};
  for (const methodName of ["text", "value", "attribute", "style", "wxml", "outerWxml"]) {
    if (typeof element[methodName] === "function") {
      try {
        output[methodName] = await element[methodName]();
      } catch {
        // noop
      }
    }
  }
  if (typeof element.offset === "function") {
    try {
      output.offset = await element.offset();
    } catch {
      // noop
    }
  }
  if (typeof element.size === "function") {
    try {
      output.size = await element.size();
    } catch {
      // noop
    }
  }
  return output;
}

export async function capturePage(miniProgram, page, outputPath) {
  if (typeof page?.screenshot === "function") {
    await page.screenshot({ path: outputPath });
    return outputPath;
  }
  if (typeof miniProgram?.screenshot === "function") {
    await miniProgram.screenshot({ path: outputPath });
    return outputPath;
  }
  throw new Error("No screenshot method found on page or miniProgram instance");
}
