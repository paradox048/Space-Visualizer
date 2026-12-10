// Saving what's on screen: a picture, or a video you can loop on a phone
// under the hologram pyramid without a computer or the backend.

/** A file name with the date and time in it, so saves never overwrite each other. */
export function captureName(what: string, ext: string, when = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp =
    `${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}` +
    `-${pad(when.getHours())}${pad(when.getMinutes())}${pad(when.getSeconds())}`;
  const safe = what.replace(/[^\w-]+/g, "-").replace(/^-+|-+$/g, "") || "space";
  return `${safe}-${stamp}.${ext}`;
}

/** Video formats to try, best first. MP4 plays on every phone; WebM is the fallback. */
const VIDEO_TYPES = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

/** The first format this browser can record, or null if it can't record at all. */
export function pickVideoType(isSupported: (type: string) => boolean): string | null {
  return VIDEO_TYPES.find(isSupported) ?? null;
}

/** "mp4" or "webm", for the file name. */
export function videoExtension(type: string): string {
  return type.startsWith("video/mp4") ? "mp4" : "webm";
}

/** Download a Blob as a file. */
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  // Give the browser a moment to start the download before freeing the file.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Records a canvas to a video file. */
export class CanvasRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];

  get recording() {
    return this.recorder !== null;
  }

  /** Start recording. Returns false if this browser can't record video. */
  start(canvas: HTMLCanvasElement, fps = 30): boolean {
    if (typeof MediaRecorder === "undefined") return false;
    const type = pickVideoType((t) => MediaRecorder.isTypeSupported(t));
    if (!type) return false;
    this.chunks = [];
    this.recorder = new MediaRecorder(canvas.captureStream(fps), { mimeType: type, videoBitsPerSecond: 12_000_000 });
    this.recorder.ondataavailable = (e) => e.data.size && this.chunks.push(e.data);
    this.recorder.start(1000); // hand over a piece every second, so a long video doesn't sit in one buffer
    return true;
  }

  /** Stop and hand back the finished video, with a file extension to match. */
  stop(): Promise<{ blob: Blob; ext: string } | null> {
    const rec = this.recorder;
    this.recorder = null;
    if (!rec) return Promise.resolve(null);
    return new Promise((resolve) => {
      rec.onstop = () => {
        rec.stream.getTracks().forEach((t) => t.stop());
        resolve({ blob: new Blob(this.chunks, { type: rec.mimeType }), ext: videoExtension(rec.mimeType) });
      };
      rec.stop();
    });
  }
}
