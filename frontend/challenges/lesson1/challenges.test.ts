import { describe, expect, it } from "vitest";
import { isTypingTarget, latestOnly, type FakeElement } from "./challenges";

function el(tagName: string, type?: string, editable = false): FakeElement {
  return { tagName, isContentEditable: editable, getAttribute: (n) => (n === "type" ? type ?? null : null) };
}

describe("1. isTypingTarget", () => {
  it("says yes for places you type", () => {
    expect(isTypingTarget(el("INPUT"))).toBe(true); // no type attribute = text box
    expect(isTypingTarget(el("input", "search"))).toBe(true);
    expect(isTypingTarget(el("INPUT", "Number"))).toBe(true);
    expect(isTypingTarget(el("TEXTAREA"))).toBe(true);
    expect(isTypingTarget(el("SELECT"))).toBe(true);
    expect(isTypingTarget(el("DIV", undefined, true))).toBe(true);
  });
  it("says no for checkboxes, sliders, buttons and the page", () => {
    expect(isTypingTarget(el("INPUT", "checkbox"))).toBe(false);
    expect(isTypingTarget(el("INPUT", "range"))).toBe(false);
    expect(isTypingTarget(el("BUTTON"))).toBe(false);
    expect(isTypingTarget(el("BODY"))).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe("2. latestOnly", () => {
  it("drops a slow old answer", async () => {
    // Each call waits for us to release it, so we choose the finishing order.
    const releases: Record<number, (v: string) => void> = {};
    const load = latestOnly((radius: number) => new Promise<string>((res) => (releases[radius] = res)));
    const first = load(100);
    const second = load(1000);
    releases[1000]("big bubble"); // the newer request finishes first...
    releases[100]("small bubble"); // ...then the old one shows up late
    expect(await second).toBe("big bubble");
    expect(await first).toBeNull();
  });
  it("keeps every answer when calls don't overlap", async () => {
    const load = latestOnly(async (n: number) => n * 2);
    expect(await load(1)).toBe(2);
    expect(await load(5)).toBe(10);
  });
});
