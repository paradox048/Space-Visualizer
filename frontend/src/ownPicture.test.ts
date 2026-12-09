import { afterEach, describe, expect, it, vi } from "vitest";
import { isOwnPicture, ownPictureObject } from "./ownPicture";

const placement = { ra_hours: 5.588, dec_deg: -5.391, dist_ly: 1344, x: 100, y: 1300, z: -126 };

function form(overrides = {}) {
  return {
    file: new File([new Uint8Array([0xff, 0xd8])], "m42.jpg", { type: "image/jpeg" }),
    name: "  My Orion  ",
    ra: "05h35m17s",
    dec: "-05d23m28s",
    distLy: 1344,
    widthLy: 24,
    ...overrides,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("ownPictureObject", () => {
  it("asks the backend where it goes and builds a nebula-like object", async () => {
    const fetchMock = vi.fn(async (_url: RequestInfo | URL) => new Response(JSON.stringify(placement)));
    vi.stubGlobal("fetch", fetchMock);
    const obj = await ownPictureObject(form());
    expect(String(fetchMock.mock.calls[0][0])).toContain("/api/place?ra=05h35m17s&dec=-05d23m28s&dist_ly=1344");
    expect(obj.name).toBe("My Orion");
    expect(obj.kind).toBe("nebula");
    expect(obj.size_ly).toBe(24);
    expect([obj.x, obj.y, obj.z]).toEqual([100, 1300, -126]);
    expect(obj.image?.startsWith("blob:")).toBe(true);
    expect(isOwnPicture(obj.id)).toBe(true);
  });

  it("passes on the backend's reason for a bad position", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ detail: "Can't read the position" }), { status: 400 }));
    await expect(ownPictureObject(form({ ra: "nonsense" }))).rejects.toThrow("Can't read the position");
  });

  it("refuses files that aren't pictures, and a zero width", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(placement)));
    await expect(ownPictureObject(form({ file: new File(["hi"], "a.txt", { type: "text/plain" }) }))).rejects.toThrow("isn't a picture");
    await expect(ownPictureObject(form({ widthLy: 0 }))).rejects.toThrow("more than 0");
  });

  it("the built-in nebulas don't count as your own", () => {
    expect(isOwnPicture("m42")).toBe(false);
  });
});
