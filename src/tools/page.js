import { getCurrentPage, routePage, getElement } from "../adapters/automator.js";
import { invariant } from "../core/assert.js";
import { sleep } from "../core/sleep.js";

async function refreshCurrentPage(context) {
  invariant(context.miniProgram, "No active mini program session");
  context.currentPage = await getCurrentPage(context.miniProgram);
  return context.currentPage;
}

async function routeAndRefresh(context, action, path) {
  invariant(context.miniProgram, "No active mini program session");
  await routePage(context.miniProgram, action, path);
  await sleep(context.config?.runtime?.defaultWaitMs || 1200);
  const page = await refreshCurrentPage(context);
  context.log(`route:${action}`, { path });
  return {
    ok: true,
    action,
    path,
    route: page.route || page.path || null,
  };
}

export async function getActivePageTool(context) {
  await context.ensureLoaded();
  const page = await refreshCurrentPage(context);
  let data = null;
  if (typeof page.data === "function") {
    try {
      data = await page.data();
    } catch {
      data = null;
    }
  }
  return {
    ok: true,
    route: page.route || page.path || null,
    data,
  };
}

export async function navigateToTool(context, input) {
  await context.ensureLoaded();
  return await routeAndRefresh(context, "navigateTo", input.path);
}

export async function redirectToTool(context, input) {
  await context.ensureLoaded();
  return await routeAndRefresh(context, "redirectTo", input.path);
}

export async function switchTabTool(context, input) {
  await context.ensureLoaded();
  return await routeAndRefresh(context, "switchTab", input.path);
}

export async function relaunchTool(context, input) {
  await context.ensureLoaded();
  return await routeAndRefresh(context, "reLaunch", input.path);
}

export async function waitForTool(context, input) {
  await sleep(input.ms);
  context.log("wait", { ms: input.ms });
  return { ok: true, waitedMs: input.ms };
}

export async function waitForSelectorTool(context, input) {
  await context.ensureLoaded();
  invariant(context.currentPage, "No active page");
  const timeoutMs = input.timeoutMs ?? 5000;
  const intervalMs = input.intervalMs ?? 200;
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const element = await getElement(context.currentPage, input.selector);
      if (element) {
        context.log("wait-for-selector", { selector: input.selector, elapsedMs: Date.now() - startedAt });
        return {
          ok: true,
          selector: input.selector,
          elapsedMs: Date.now() - startedAt,
        };
      }
    } catch {
      // keep polling
    }
    await sleep(intervalMs);
  }
  throw new Error(`Timeout waiting for selector: ${input.selector}`);
}
