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

## Run it without a computer

Open **Save pictures, videos and 3D quilts** in the panel, press **Record
video**, let the hologram spin (or the tour run) for 30 seconds or so, then
press **Stop and save**. Copy the video to the phone, play it full screen on
loop, and put the pyramid on top. Turn on hologram mode *before* recording, so
the video has the four views.

## Real depth for a few dollars: red-cyan glasses

Pick **3D glasses → Red-cyan glasses** and look through a pair of paper
anaglyph glasses (red lens on the left eye). Whatever you flew to sits at the
screen's surface, and nearer stars float out toward you. **Side by side**
does the same for a phone in a cardboard VR viewer.

## A Looking Glass display

A Looking Glass display shows true depth without glasses, to several people
at once. It needs a *quilt*: the scene drawn from many cameras in a row, tiled
into one image (view 0, the leftmost, in the bottom-left corner).

1. Fly to something and frame it the way you want.
2. In **Save pictures, videos and 3D quilts**, pick your display (Portrait, Go
   or 16") and press **Save a quilt image**.
3. Open the file in Looking Glass Studio. The name ends in something like
   `_qs8x6a0.75`, which tells Studio the layout (8 columns, 6 rows, aspect 0.75),
   so it shows up as a hologram with no settings to change.

The thing you flew to appears at the display's surface; nearer stars pop out
and farther ones sink in. The same quilts can be sent to lenticular printing
services, for a 3D postcard. The maths is in `frontend/src/quilt.ts`.

Next step: show the scene on a Looking Glass live, using its WebXR library,
so you can fly around in the hologram.
