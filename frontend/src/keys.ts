/**
 * Should a key press go to a form field instead of the 3D view?
 *
 * Only fields you type into need the keys. Checkboxes, sliders and buttons
 * keep focus after you click them, but W A S D or H should still fly the
 * camera and hide the panel then.
 */
const TEXT_TYPES = new Set(["text", "search", "number", "email", "password", "url", "tel", ""]);

export function isTypingTarget(el: EventTarget | null): boolean {
  if (!el || typeof (el as HTMLElement).tagName !== "string") return false;
  const node = el as HTMLElement;
  const tag = node.tagName.toUpperCase();
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (node.isContentEditable) return true;
  if (tag !== "INPUT") return false;
  // An <input> with no type attribute is a text box.
  const type = (node.getAttribute("type") ?? "").toLowerCase();
  return TEXT_TYPES.has(type);
}
