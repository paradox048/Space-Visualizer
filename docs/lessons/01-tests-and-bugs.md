# Lesson 1: Tests, CI and the bugs they catch

PRs: 4 (keyboard after clicking controls), 5 (panel rough edges), 7 (tests on
GitHub Actions), 13 (keep the selected star), 15 (four bugs from a review).

## The problem

After step 4, three bugs showed up that only appear when you *use* the app in
a slightly unusual order:

1. Click a checkbox in the panel, then press W. The camera doesn't move.
2. Pick a star, then make the bubble of stars bigger. The info box now
   describes a different star.
3. Drag the radius slider quickly. Sometimes the small bubble appears *after*
   the big one, even though you asked for the big one last.

None of these crash. They just quietly do the wrong thing, which is the
hardest kind of bug to notice. This lesson is about how each one was found,
how it was fixed, and how tests stop it from coming back.

## The idea: where does a key press go?

When you click a checkbox, the browser gives it **focus**, and it keeps focus
after you let go. The old code ignored key presses whenever anything in the
panel had focus, so it would also ignore W after a checkbox click. But a
checkbox doesn't want letters. Only things you *type into* do: text boxes,
number boxes, dropdowns, text areas.

So the question isn't "is something focused?" but "is the focused thing a
place where you type?"

## Build it: `isTypingTarget` (PR 4)

`frontend/src/keys.ts`:

```ts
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
```

Things to notice:

- `e.target` can be `window` or `document`, which have no `tagName`. The first
  line handles that, instead of crashing.
- `<input>` with no `type` is a text box, so `""` is in the set.
- It's a **pure function**: it only looks at its argument. That's what makes
  it easy to test with fake elements (see `keys.test.ts`), without a browser.

Then every key handler starts with `if (isTypingTarget(e.target)) return;`
(see `flyCamera.ts` and `main.ts`).

## The idea: rows change, ids don't (PR 13)

The star table is a set of parallel arrays. `selected` was a **row number**:
"the 512th star in the table". Loading a bigger bubble builds a new table,
where row 512 is some other star. The fix is to remember the star's **id**
(its catalog number, which never changes), and look it up again in the new
table:

```ts
const selectedId = table && selected !== null ? table.ids[selected] : null;
// ... build the new table ...
if (selectedId !== null) {
  const row = table.ids.indexOf(selectedId); // -1 if it's not in the new bubble
  // ... select row, or clear the selection if it's gone ...
}
```

This is a pattern you'll see everywhere: positions in a list are temporary,
ids are permanent. Planet rings (lesson 3) use the same idea.

## The idea: an old answer that arrives late (PR 15)

`loadStars` asks the server for stars, then waits. If you ask twice, two
requests are in flight. The network doesn't promise they come back in order.
If the first (small) one is slow, it finishes last and overwrites the big one.

The fix is a counter. Each call takes a ticket number. When an answer comes
back, it only counts if its ticket is still the newest:

```ts
let loadRequest = 0;

async function loadStars(radiusLy: number) {
  const request = ++loadRequest;
  const cols = await fetchStars(radiusLy);
  if (request !== loadRequest) return; // a newer request has taken over
  // ... use cols ...
}
```

This is called a **race condition**: the result depends on which of two
things finishes first. They're hard to see in testing because on your own
computer, the server is fast and answers come back in order.

PR 15 fixed three more bugs found the same way, by reading the night's
changes slowly and asking "what if this happens in a different order?":

- APOD looked at yesterday before today. It now tries today first.
- Two requests saving the same picture at once used the same temporary file
  name and could trip over each other. Each save now gets a unique name
  (lesson 2).
- Lifting one finger after a pinch counted as a tap and selected a random star.

## The idea: let a robot run the tests (PR 7)

Tests only help if someone runs them. `.github/workflows/tests.yml` tells
GitHub to run them on every pull request:

```yaml
on:
  push:
    branches: [main]
  pull_request:

jobs:
  backend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
      - run: pip install -r requirements.txt
      - run: python -m pytest
  frontend:
    # ... npm ci, npm test, npm run build
```

That's the green tick or red cross you see next to each PR. Two details:

- `actions/cache` keeps the 30 MB star catalog between runs, so GitHub doesn't
  download it every time.
- `pytest.ini` says `testpaths = tests`, and `npm test` is
  `vitest run --dir src`, so your unfinished challenges never turn CI red.

## Challenges

```powershell
cd frontend
npm run challenge lesson1
```

1. **`isTypingTarget(el)`**. Write it again from memory. The tests use fake
   elements with just `tagName`, `isContentEditable` and `getAttribute`.
   - Hint: upper-case the tag name first; the tests send `"input"` too.
2. **`latestOnly(fn)`**. Turn the ticket-counter idea into a reusable
   wrapper: it returns a new function that calls `fn`, but resolves to `null`
   if a newer call has started in the meantime.
   - Hint: the counter lives in the closure, outside the function you return.
   - Hint: take your ticket *before* the `await`, and compare *after* it.
   - Where this is used: the same idea is written out by hand in `loadStars`.
     Bonus: use your `latestOnly` there instead.

## Check yourself

- Why is a pure function easier to test than code that reads `document.activeElement`?
- In `loadStars`, what goes wrong if you write `const request = loadRequest++` *after* the `await`?
- Name another place in the app where a row number could go stale.
- What does the CI do that running `npm test` on your own computer doesn't?
