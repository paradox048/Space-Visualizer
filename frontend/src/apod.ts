// NASA's Astronomy Picture of the Day, shown as a card in the panel.
//
// It stays folded away until you open it, and only then asks the backend.
// That saves the small DEMO_KEY allowance (see backend/app/apod.py).
// It isn't placed in the 3D scene: everything there sits at its real
// position in the sky, and a picture of the day has no single position.

import { fetchApod, type Apod } from "./api";

/** Build the card with DOM calls, so text from NASA can never become HTML. */
function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}) {
  return Object.assign(document.createElement(tag), props);
}

export function apodCard(a: Apod): HTMLElement[] {
  const parts: HTMLElement[] = [];
  const picture = a.media_type === "image" ? a.url : a.thumbnail_url;
  if (picture) {
    const img = el("img", { src: picture, alt: a.title, loading: "lazy" });
    parts.push(el("a", { href: a.hdurl ?? a.url, target: "_blank", rel: "noopener" }));
    parts[parts.length - 1].append(img);
  }
  if (a.media_type !== "image") {
    parts.push(el("a", { href: a.url, target: "_blank", rel: "noopener", textContent: "Today's entry is a video: watch it" }));
  }
  parts.push(el("h2", { textContent: a.title }));
  const credit = a.copyright ? ` · © ${a.copyright.trim()}` : "";
  parts.push(el("p", { className: "small", textContent: `${a.date}${credit}` }));
  parts.push(el("p", { textContent: a.explanation }));
  return parts;
}

export function setupApod(details: HTMLDetailsElement, body: HTMLElement) {
  let loaded = false;
  details.addEventListener("toggle", async () => {
    if (!details.open || loaded) return;
    loaded = true;
    try {
      body.replaceChildren(...apodCard(await fetchApod()));
    } catch (err) {
      console.error(err);
      loaded = false; // let the next open try again
      body.replaceChildren(el("p", {
        className: "small",
        textContent: "Couldn't reach NASA right now. The backend needs internet access for this one.",
      }));
    }
  });
}
