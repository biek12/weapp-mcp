import { invariant } from "../core/assert.js";

export async function getPageDataTool(context) {
  invariant(context.currentPage, "No active page");
  if (typeof context.currentPage.data !== "function") {
    throw new Error("page.data() is not available");
  }
  const data = await context.currentPage.data();
  context.log("get-page-data", { keys: Object.keys(data || {}) });
  return {
    ok: true,
    data,
  };
}

export async function setPageDataTool(context, input) {
  invariant(context.currentPage, "No active page");
  if (typeof context.currentPage.setData !== "function") {
    throw new Error("page.setData() is not available");
  }
  await context.currentPage.setData(input.data);
  context.log("set-page-data", { keys: Object.keys(input.data || {}) });
  return {
    ok: true,
    keys: Object.keys(input.data || {}),
  };
}

export async function callPageMethodTool(context, input) {
  invariant(context.currentPage, "No active page");
  if (typeof context.currentPage.callMethod !== "function") {
    throw new Error("page.callMethod() is not available");
  }
  const result = await context.currentPage.callMethod(input.method, ...(input.args || []));
  context.log("call-page-method", { method: input.method });
  return {
    ok: true,
    method: input.method,
    result,
  };
}
