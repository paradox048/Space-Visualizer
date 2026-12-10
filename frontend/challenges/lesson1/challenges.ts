// Lesson 1 challenges. Replace each `throw` with your code.
// Run the tests with:  npm run challenge lesson1

/** Just the parts of an HTML element that challenge 1 needs, so the tests can make fake ones. */
export interface FakeElement {
  tagName: string;
  isContentEditable?: boolean;
  getAttribute(name: string): string | null;
}

/** 1. Should a key press go to this element instead of flying the camera? */
export function isTypingTarget(el: FakeElement | null): boolean {
  throw new Error("TODO: challenge 1");
}

/**
 * 2. Wrap an async function so that only the newest call's answer counts.
 * An older call that finishes after a newer one has started resolves to null.
 */
export function latestOnly<A, R>(fn: (arg: A) => Promise<R>): (arg: A) => Promise<R | null> {
  throw new Error("TODO: challenge 2");
}
