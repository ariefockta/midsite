import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { writePublicObject } from "@midsite/storage";
import { GET } from "@/app/api/media/[...key]/route";

let mediaRoot = "";
let previousMediaRoot: string | undefined;

beforeEach(async () => {
  mediaRoot = await mkdtemp(path.join(os.tmpdir(), "midsite-media-route-"));
  previousMediaRoot = process.env.MEDIA_STORAGE_DIR;
  process.env.MEDIA_STORAGE_DIR = mediaRoot;
});

afterEach(async () => {
  await rm(mediaRoot, { recursive: true, force: true });
  if (previousMediaRoot === undefined) delete process.env.MEDIA_STORAGE_DIR;
  else process.env.MEDIA_STORAGE_DIR = previousMediaRoot;
});

describe("public media route", () => {
  it("serves a stored image with safe cache and content headers", async () => {
    const contents = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from("png-bytes")]);
    await writePublicObject({
      objectKey: "tenant-1/product-1/image.png",
      mimeType: "image/png",
      contents,
      root: mediaRoot,
    });
    const response = await GET(new Request("http://localhost/api/media/tenant-1/product-1/image.png"), {
      params: Promise.resolve({ key: ["tenant-1", "product-1", "image.png"] }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("cache-control")).toContain("immutable");
    expect(Buffer.from(await response.arrayBuffer())).toEqual(contents);
  });

  it("returns 404 when the media object does not exist", async () => {
    const response = await GET(new Request("http://localhost/api/media/tenant-1/product-1/missing.png"), {
      params: Promise.resolve({ key: ["tenant-1", "product-1", "missing.png"] }),
    });
    expect(response.status).toBe(404);
  });

  it("returns 404 for an unsafe object key", async () => {
    const response = await GET(new Request("http://localhost/api/media/../outside.png"), {
      params: Promise.resolve({ key: ["..", "outside.png"] }),
    });
    expect(response.status).toBe(404);
  });
});
