import { describe, expect, it } from "vitest";
import { isTypingTarget } from "./keys";

/** A tiny stand-in for a DOM element, so the test runs without a browser. */
function el(tagName: string, type?: string, isContentEditable = false) {
  return {
    tagName,
    isContentEditable,
    getAttribute: (name: string) => (name === "type" ? type ?? null : null),
  } as unknown as HTMLElement;
}

describe("isTypingTarget", () => {
  it("sends keys to text boxes", () => {
    expect(isTypingTarget(el("INPUT"))).toBe(true); // no type = text
    expect(isTypingTarget(el("INPUT", "text"))).toBe(true);
    expect(isTypingTarget(el("INPUT", "number"))).toBe(true);
    expect(isTypingTarget(el("TEXTAREA"))).toBe(true);
    expect(isTypingTarget(el("DIV", undefined, true))).toBe(true);
  });

  it("keeps keys for the view after clicking a checkbox, slider or button", () => {
    expect(isTypingTarget(el("INPUT", "checkbox"))).toBe(false);
    expect(isTypingTarget(el("INPUT", "range"))).toBe(false);
    expect(isTypingTarget(el("BUTTON"))).toBe(false);
    expect(isTypingTarget(el("CANVAS"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
    expect(isTypingTarget({} as EventTarget)).toBe(false); // like `window`
  });
});
