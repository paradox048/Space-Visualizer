# Build a Pepper's ghost pyramid

A Pepper's ghost "hologram" is a clear pyramid, upside down, sitting on a
screen that lies flat. Each face reflects one of the four pictures the app
draws, and from the side it looks like the star or black hole is floating
inside the pyramid. It isn't a true hologram, but it's a good one for about
$10 and an hour.

## What you need

- Clear, stiff plastic: an old CD case, or a 0.5 mm PET or acetate sheet from a craft shop.
- A craft knife (or strong scissors for thin sheets), a metal ruler and a cutting mat.
- Clear tape.
- A phone or tablet you can lay flat. A monitor also works if you can tilt it to face the ceiling.
- A dark room. This matters more than anything else.

## Pick a size

The long edge of each face should be about a third of the screen's short side.

| Screen | Long edge | Short edge |
| --- | --- | --- |
| Phone | 6 cm | 1 cm |
| Tablet | 12 cm | 2 cm |
| 24" monitor, lying flat | 24 cm | 4 cm |

In the app, turn on **Hologram mode**, type the long edge into "Pyramid long
edge", and press **Download cutting template**. Print the SVG at 100% (actual
size, not "fit to page"). The panel also tells you how tall each face is.

## Cut and tape

1. Tape the template under the plastic, or trace it with a fine marker.
2. Score along the lines with the knife against the ruler, several light passes, then snap the plastic along the score. Go slowly: CD cases crack.
3. Peel off any protective film.
4. Tape the four faces together along their slanted edges to make a pyramid with the top cut off. Tape on the outside only.

The faces must lean at 45 degrees. The template already does the maths for
that (see `pyramidFace` in `frontend/src/hologram/layout.ts`).

## Use it

1. Open the app on the device. To use a phone, run the frontend with `npm run dev -- --host` on your PC, then open the "Network" address it prints (like `http://192.168.1.20:5173`) on the phone. Both need to be on the same Wi-Fi.
2. Fly to something: a nearby star, a nebula, or a black hole. Tip: put its name after `#` in the address, like `http://192.168.1.20:5173/#Orion%20Nebula`, and the phone flies there on its own.
3. Turn on **Hologram mode** and press **H** (or tap **Hide this panel** on a phone) to hide the panel. The dim ☰ button in the top corner brings it back.
4. Put the pyramid in the centre of the screen, small end down.
   For a hands-free show, tick **Tour** first: it flies to a new nebula, black hole or star every 20 seconds until you touch the screen.
5. Turn the lights off and look at it from the side, level with the pyramid.

If the pictures look upside down, tick **Flip pictures** (or turn the pyramid the other way up). Reflections also swap left and right; see the bonus challenge in `frontend/challenges/step4/README.md`.

## Later: a real 3D display

A Looking Glass display (about $300) shows true depth without glasses, and
three.js can drive it. That would be a good step 5.
