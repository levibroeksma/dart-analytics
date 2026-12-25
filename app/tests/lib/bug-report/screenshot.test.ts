import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fittedSize,
  prepareScreenshot,
  smallestFit,
} from "@lib/bug-report/screenshot";

const MIB = 1024 * 1024;

describe("fittedSize", () => {
  it("scales the long side to 1600 and never scales up", () => {
    expect(fittedSize(1179, 2556)).toEqual({ width: 738, height: 1600 });
    expect(fittedSize(390, 844)).toEqual({ width: 390, height: 844 });
  });
});

describe("smallestFit", () => {
  it("lowers the quality until the image fits", async () => {
    const encode = vi.fn(async (quality: number) => ({
      size: quality > 0.6 ? MIB + 1 : MIB,
    }));
    await expect(smallestFit(encode as never)).resolves.toEqual({ size: MIB });
    expect(encode).toHaveBeenCalledTimes(3);
  });

  it("is null when nothing fits", async () => {
    await expect(
      smallestFit(async () => ({ size: MIB + 1 }) as Blob),
    ).resolves.toBeNull();
  });
});

describe("prepareScreenshot", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("redraws the image and returns its JPEG as base64", async () => {
    const drawImage = vi.fn();
    const image = { width: 3200, height: 1600, close: vi.fn() };
    const canvas = {
      width: 0,
      height: 0,
      getContext: () => ({ drawImage }),
      toBlob: (done: (blob: Blob) => void) =>
        done(new Blob([new Uint8Array([0xff, 0xd8, 0xff])])),
    };
    vi.stubGlobal("createImageBitmap", async () => image);
    vi.stubGlobal("document", { createElement: () => canvas });

    await expect(
      prepareScreenshot({ name: "shot.png" } as File),
    ).resolves.toEqual({ name: "shot.png", base64: "/9j/", size: "1 KB" });
    expect(drawImage).toHaveBeenCalledWith(image, 0, 0, 1600, 800);
  });
});
