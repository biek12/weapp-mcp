import { elementMeta, getElement } from "../adapters/automator.js";
import { invariant } from "../core/assert.js";

export async function queryElementTool(context, input) {
  invariant(context.currentPage, "No active page");
  const element = await getElement(context.currentPage, input.selector);
  const meta = await elementMeta(element);
  context.log("query-element", { selector: input.selector });
  return {
    ok: true,
    selector: input.selector,
    meta,
  };
}

export async function tapElementTool(context, input) {
  invariant(context.currentPage, "No active page");
  const element = await getElement(context.currentPage, input.selector);
  if (typeof element.tap !== "function") {
    throw new Error(`Element.tap() is not available for selector ${input.selector}`);
  }
  await element.tap();
  context.log("tap-element", { selector: input.selector });
  return {
    ok: true,
    selector: input.selector,
  };
}

export async function inputTextTool(context, input) {
  invariant(context.currentPage, "No active page");
  const element = await getElement(context.currentPage, input.selector);
  if (typeof element.input === "function") {
    await element.input(input.text);
  } else if (typeof element.type === "function") {
    await element.type(input.text);
  } else if (typeof element.trigger === "function") {
    await element.trigger("input", { value: input.text });
  } else {
    throw new Error(`Element does not support text input for selector ${input.selector}`);
  }
  context.log("input-text", { selector: input.selector, textLength: input.text.length });
  return {
    ok: true,
    selector: input.selector,
    textLength: input.text.length,
  };
}

export async function scrollPageTool(context, input) {
  invariant(context.currentPage, "No active page");
  const target = input.selector ? await getElement(context.currentPage, input.selector) : context.currentPage;
  if (typeof target.scrollTo !== "function") {
    throw new Error("scrollTo() is not available on current page / element");
  }
  await target.scrollTo(input.deltaX ?? 0, input.deltaY ?? 400);
  context.log("scroll-page", input);
  return {
    ok: true,
    ...input,
  };
}
