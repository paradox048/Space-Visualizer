// Answers for lesson 1. Try for 15 minutes before you read these.

export interface FakeElement {
  tagName: string;
  isContentEditable?: boolean;
  getAttribute(name: string): string | null;
}

const TEXT_TYPES = new Set(["text", "search", "number", "email", "password", "url", "tel", ""]);

export function isTypingTarget(el: FakeElement | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (el.isContentEditable) return true;
  if (tag !== "INPUT") return false;
  const type = (el.getAttribute("type") ?? "").toLowerCase();
  return TEXT_TYPES.has(type);
}

export function latestOnly<A, R>(fn: (arg: A) => Promise<R>): (arg: A) => Promise<R | null> {
  let request = 0;
  return async (arg: A) => {
    const mine = ++request;
    const result = await fn(arg);
    return mine === request ? result : null;
  };
}
