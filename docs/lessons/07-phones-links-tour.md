# Lesson 7: Phones, links and the tour

PRs: 11 (make the app usable on a phone), 14 (open at a named object from
the address bar, and a hologram tour).

## The problem

The hologram's best screen is a phone lying flat under the pyramid. But:

1. On a phone, nothing worked. There's no mouse, no keyboard and no scroll wheel.
2. To show something, you had to set it up on the phone itself, with your
   fingers, then put the phone under the pyramid without touching it again.
3. Once it was under the pyramid, it showed the same thing forever.

## The idea: pointer events, and remembering fingers

Browsers send **pointer events** for mouse, pen and touch alike:
`pointerdown`, `pointermove`, `pointerup`. Each has a `pointerId` (one per
finger) and a `pointerType` (`"mouse"`, `"touch"`, `"pen"`).

The mouse code used `e.movementX`: how far the mouse moved since the last
event. Some phone browsers leave that at 0 for touches. So for touch, we
remember where each finger was, in a `Map` from `pointerId` to position, and
work out the movement ourselves.

`frontend/src/flyCamera.ts`:

```ts
const fingers = new Map<number, Point2>();
dom.addEventListener("pointerdown", (e) => {
  if (e.pointerType === "touch") fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
const lift = (e: PointerEvent) => fingers.delete(e.pointerId);
dom.addEventListener("pointerup", lift);
dom.addEventListener("pointercancel", lift);
dom.addEventListener("pointermove", (e) => {
  const before = fingers.get(e.pointerId);
  if (e.pointerType !== "touch" || !before) return;
  const now = { x: e.clientX, y: e.clientY };
  if (fingers.size === 1) {
    // one finger turns your head, like a left drag
  } else if (fingers.size === 2) {
    const other = [...fingers.entries()].find(([id]) => id !== e.pointerId)![1];
    const g = twoFingerChange(before, other, now, other);
    // pinch moves forward and back; sliding both moves sideways
  }
  fingers.set(e.pointerId, now);
});
```

Each `pointermove` is for **one** finger. So a two-finger gesture is "this
finger moved from `before` to `now`, and the other stayed at `other`".

## Build it: the pinch maths

```ts
export function twoFingerChange(a0: Point2, b0: Point2, a1: Point2, b1: Point2) {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  return {
    scale: d0 > 0 ? d1 / d0 : 1,
    dx: (a1.x + b1.x) / 2 - (a0.x + b0.x) / 2,
    dy: (a1.y + b1.y) / 2 - (a0.y + b0.y) / 2,
  };
}
```

- **scale**: distance between the fingers now ÷ before. Spread apart: more
  than 1. Pinch together: less than 1. Guard against dividing by 0 if both
  fingers start on the same pixel.
- **dx, dy**: how far the **midpoint** moved. Both fingers sliding right
  moves the midpoint right; a pure pinch leaves it still.

It's a pure function, separate from the event code, which is why it has
tests and you can write it as a challenge.

Two more pieces make touch work:

- `#app { touch-action: none; }` in the CSS tells the phone not to scroll or
  zoom the page itself when you touch the 3D view.
- `<meta name="viewport" content="width=device-width, initial-scale=1.0">`
  stops the phone pretending to be a 980-pixel-wide desktop.

And a bug PR 15 fixed: lifting one finger after a pinch looked like a tap
(the finger barely moved), so it selected a random star. Now any press that
had two fingers down at some point is never a tap (`multiTouch` in `main.ts`).

## The idea: the address bar as a remote control (PR 14)

The part of a URL after `#` is the **hash**. Changing it doesn't reload the
page, and the browser tells you when it changes. So:

- When you fly somewhere, the app writes its name there: `…/#Orion%20Nebula`.
- When the page opens with a hash, or the hash changes, it flies there.

Now you can set things up on your computer, send the link to your phone, and
put the phone straight under the pyramid.

```ts
function setHash(name: string | null) {
  const url = name ? `#${encodeURIComponent(name)}` : location.pathname + location.search;
  history.replaceState(null, "", url);
}

addEventListener("hashchange", () => goTo(decodeURIComponent(location.hash.slice(1))));
```

- `encodeURIComponent` turns spaces and symbols into `%20` and friends, so
  "Sgr A*" survives the trip; `decodeURIComponent` turns them back.
- `history.replaceState` changes the address without adding a Back-button
  step for every star you click.
- `goTo(name)` looks in the deep-sky objects first, then named stars. If the
  star is further than the loaded bubble, it loads a bigger bubble first.

## Build it: the tour

`frontend/src/tour.ts`. The tour should alternate kinds of thing, not show
five nebulas in a row:

```ts
export function tourStops(objects: TourObject[], starNames: Set<string>): string[] {
  const groups = [
    objects.filter((o) => o.kind === "nebula").map((o) => o.name),
    objects.filter((o) => o.kind === "black_hole").map((o) => o.name),
    TOUR_STARS.filter((s) => starNames.has(s)),
  ];
  const stops: string[] = [];
  const longest = Math.max(...groups.map((g) => g.length));
  for (let i = 0; i < longest; i++) {
    for (const g of groups) if (i < g.length) stops.push(g[i]);
  }
  return stops;
}
```

This is called **interleaving** (or round-robin): take the first of each
group, then the second of each, and so on, skipping groups that have run out.

`main.ts` then calls `goTo(stops[tourIndex++ % stops.length])` every
`TOUR_SECONDS` (20) with `setInterval`. The `%` wraps back to the start.
Any flying of your own stops the tour, so it never fights you.

## Challenges

```powershell
cd frontend
npm run challenge lesson7
```

1. **`twoFingerChange(a0, b0, a1, b1)`**. Hint: `Math.hypot(dx, dy)` is the
   length of (dx, dy).
2. **`placeFromHash(hash)`** and **`hashForPlace(name)`**. The test checks
   that names with spaces, `*`, `/` and `#` survive a round trip.
3. **`tourStops(objects, stars)`**. Here `stars` is a plain list, already
   filtered.
   - Hint: find the longest group first, then loop `i` from 0 to that, and inside, over the three groups.

## Check yourself

- Why does the pinch code remember finger positions instead of using `movementX`?
- What would happen without `touch-action: none`?
- Why `replaceState` and not `pushState` for the hash?
- With 3 nebulas, 1 black hole and 2 stars, what's the 7th stop of the tour?
