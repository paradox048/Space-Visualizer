import { describe, expect, it } from "vitest";
import { captureName, pickVideoType, videoExtension } from "./capture";

describe("captureName", () => {
  it("puts the place and the time in the name", () => {
    const when = new Date(2026, 11, 10, 9, 5, 7);
    expect(captureName("Orion Nebula", "png", when)).toBe("Orion-Nebula-2026-12-10-090507.png");
    expect(captureName("<>", "webm", when)).toBe("space-2026-12-10-090507.webm");
  });
});

describe("pickVideoType", () => {
  it("prefers MP4, then WebM", () => {
    expect(pickVideoType(() => true)).toBe("video/mp4;codecs=avc1");
    expect(pickVideoType((t) => t.startsWith("video/webm"))).toBe("video/webm;codecs=vp9");
    expect(pickVideoType(() => false)).toBeNull();
  });

  it("names the file to match", () => {
    expect(videoExtension("video/mp4;codecs=avc1")).toBe("mp4");
    expect(videoExtension("video/webm;codecs=vp9")).toBe("webm");
  });
});
