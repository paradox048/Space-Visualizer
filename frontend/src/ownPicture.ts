// "Your own picture": load a photo you took (or downloaded) of something in
// the sky, say where it is, and it appears in 3D like the built-in nebulas.
//
// The picture never leaves your computer: the browser reads the file and makes
// a temporary "blob:" address for it. Only the position goes to the backend,
// which works out x, y, z with astropy (see backend/app/place.py).
// It lasts until you reload the page.

import { fetchPlacement, type SkyObject } from "./api";

export interface OwnPictureForm {
  file: File;
  name: string;
  ra: string;
  dec: string;
  distLy: number;
  widthLy: number;
}

let count = 0;

/** Turn the form into a nebula-like object the scene can place. */
export async function ownPictureObject(form: OwnPictureForm): Promise<SkyObject> {
  if (!form.file.type.startsWith("image/")) throw new Error("That file isn't a picture.");
  if (!(form.widthLy > 0)) throw new Error("The width must be more than 0 light years.");
  const where = await fetchPlacement(form.ra, form.dec, form.distLy);
  count += 1;
  return {
    id: `own-${count}`,
    name: form.name.trim() || `My picture ${count}`,
    kind: "nebula",
    about: "Your own picture. Its depth is made up, like the other nebulas.",
    ra_hours: where.ra_hours,
    dec_deg: where.dec_deg,
    dist_ly: where.dist_ly,
    x: where.x,
    y: where.y,
    z: where.z,
    size_ly: form.widthLy,
    image: URL.createObjectURL(form.file),
  };
}

/** Is this one of your own pictures? (The tour skips them.) */
export function isOwnPicture(id: string): boolean {
  return id.startsWith("own-");
}
