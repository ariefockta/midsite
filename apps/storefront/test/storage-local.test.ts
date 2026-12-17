import { afterEach, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { isAllowedImage, publicMediaPath, readPublicObject, writePublicObject } from "@midsite/storage";

let storageRoot = "";

afterEach(async () => {
  if (storageRoot) await rm(storageRoot, { recursive: true, force: true });
  storageRoot = "";
});

describe("app-owned media storage", () => {
  it("accepts only supported non-empty images within the size limit", () => {
    expect(isAllowedImage("image/png", 1)).toBe(true);
    expect(isAllowedImage("image/gif", 1)).toBe(false);
    expect(isAllowedImage("image/jpeg", 0)).toBe(false);
    expect(isAllowedImage("image/webp", 5 * 1024 * 1024 + 1)).toBe(false);
  });

  it("builds the app-owned public media route", () => {
    expect(publicMediaPath("tenant-1/product-1/image-1.png")).toBe("/api/media/tenant-1/product-1/image-1.png");
  });

  it("stores and reads public product images from the configured root", async () => {
    storageRoot = await mkdtemp(path.join(os.tmpdir(), "midsite-media-"));
    const contents = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("test-image-bytes")]);
    await writePublicObject({
      objectKey: "tenant-1/product-1/image.png",
      mimeType: "image/png",
      contents,
      root: storageRoot,
    });

    const result = await readPublicObject("tenant-1/product-1/image.png", storageRoot);
    expect(result?.mimeType).toBe("image/png");
    expect(result?.body).toEqual(contents);
  });

  it("rejects object keys that escape the storage root", async () => {
    storageRoot = await mkdtemp(path.join(os.tmpdir(), "midsite-media-"));
    await expect(writePublicObject({
      objectKey: "../../outside.png",
      mimeType: "image/png",
      contents: Buffer.from("x"),
      root: storageRoot,
    })).rejects.toThrow(/invalid object key/i);
    await expect(readPublicObject("../../outside.png", storageRoot)).rejects.toThrow(/invalid object key/i);
  });

  it("rejects image payloads that do not match their declared image type", async () => {
    storageRoot = await mkdtemp(path.join(os.tmpdir(), "midsite-media-"));
    await expect(writePublicObject({
      objectKey: "tenant-1/product-1/not-an-image.png",
      mimeType: "image/png",
      contents: Buffer.from("not an image"),
      root: storageRoot,
    })).rejects.toThrow(/invalid image file/i);
  });

  it("returns null for an image key that does not exist", async () => {
    storageRoot = await mkdtemp(path.join(os.tmpdir(), "midsite-media-"));
    await expect(readPublicObject("tenant-1/product-1/missing.webp", storageRoot)).resolves.toBeNull();
  });
});
