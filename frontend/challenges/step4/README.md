# Step 4 challenges: the hologram

Run them with `npm run challenge step4` from the `frontend` folder, and fill in
`challenges.ts`. The last challenge is a real one: build the pyramid.

## 1. `rotateAroundY(x, y, z, angle)`

The four views are the same camera, swung around the object a quarter turn at
a time. Turn a 3D offset around the vertical (y) axis.

- Hint: y doesn't change. x and z rotate like a point on a circle on the floor.
- Hint: a quarter turn (π/2) should take `(0, 0, 1)` to `(1, 0, 0)`.
- Where this is used: `HologramRenderer.render` in `src/hologram/hologram.ts`.

## 2. `hologramLayout(width, height)`

Work out where the four views go: a plus shape of squares around an empty
centre, each a third of the smaller screen side. Return them in the order
front (top), left, back (bottom), right, with how far each is turned.

- Hint: draw it on paper first: a 3 x 3 grid where only the middle of each edge is used.
- Hint: the top of each picture points away from the centre. Front isn't turned, left is turned 90 degrees, and so on around.
- Where this is used: `src/hologram/layout.ts`. Your version must match it exactly.

## 3. `pyramidFace(bottom, top)`

Each face of the pyramid leans at 45 degrees to the screen. Given the long
and short edges of a face, work out its height on the plastic, its slanted
side length, the angle to cut at, and how tall the pyramid stands.

- Hint: each side steps in by `(bottom - top) / 2`. At 45 degrees it rises by the same amount.
- Hint: Pythagoras, twice. Once for the face height, once for the side edge.
- Check: the classic phone pyramid is 6 cm by 1 cm, with faces 3.5 cm tall.

## 4. Build it (no tests)

1. Turn on hologram mode, pick a size, and press "Download cutting template". Print it at 100%.
2. Follow `docs/hologram.md` to cut and tape the pyramid.
3. Put it on a phone or tablet lying flat, in a dark room, and fly to a black hole.

Send a photo of it working!

## Bonus

- Mirrors flip things left to right. Add a "mirror" option that flips each picture so text and shapes read correctly in the reflection. (Hint: `quad.scale.x = -view.size`.)
- Make the spin speed a slider.
