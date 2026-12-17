import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";

export const ALLOWED_IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXT_TO_MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

export interface PublicObject {
  body: Buffer;
  mimeType: string;
}

export function getMediaStorageRoot(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.MEDIA_STORAGE_DIR ?? path.resolve(/*turbopackIgnore: true*/ process.cwd(), "../../.local-media"));
}

function validateObjectKey(objectKey: string): string[] {
  const segments = objectKey.split("/");
  if (
    segments.length < 2 ||
    segments.some((part) => !part || part === "." || part === ".." || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(part))
  ) {
    throw new Error("Invalid object key");
  }
  const extension = segments.at(-1)?.split(".").at(-1)?.toLowerCase();
  if (!extension || !(extension in EXT_TO_MIME)) throw new Error("Unsupported media extension");
  return segments;
}

export function isAllowedImage(mimeType: string, size: number): boolean {
  return (ALLOWED_IMAGE_MIME as readonly string[]).includes(mimeType) &&
    Number.isSafeInteger(size) && size > 0 && size <= MAX_IMAGE_BYTES;
}

export function publicMediaPath(objectKey: string): string {
  return `/api/media/${validateObjectKey(objectKey).map(encodeURIComponent).join("/")}`;
}

function mimeForObjectKey(objectKey: string): string {
  const extension = objectKey.split("/").at(-1)?.split(".").at(-1)?.toLowerCase() as keyof typeof EXT_TO_MIME;
  return EXT_TO_MIME[extension];
}

function matchesImageSignature(contents: Uint8Array, mimeType: string): boolean {
  if (mimeType === "image/png") {
    return contents.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
      .every((byte, index) => contents[index] === byte);
  }
  if (mimeType === "image/jpeg") {
    return contents.length >= 3 && contents[0] === 0xff && contents[1] === 0xd8 && contents[2] === 0xff;
  }
  if (mimeType === "image/webp") {
    return contents.length >= 12 &&
      String.fromCharCode(...contents.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...contents.slice(8, 12)) === "WEBP";
  }
  return false;
}

function assertWithinRoot(root: string, target: string): void {
  const relative = path.relative(root, target);
  if (!relative || relative.startsWith(`..${path.sep}`) || relative === ".." || path.isAbsolute(relative)) {
    throw new Error("Invalid object key");
  }
}

export async function writePublicObject(input: {
  objectKey: string;
  mimeType: string;
  contents: Uint8Array;
  root?: string;
}): Promise<void> {
  const segments = validateObjectKey(input.objectKey);
  const expectedMime = mimeForObjectKey(input.objectKey);
  if (input.mimeType !== expectedMime) throw new Error("Media type does not match object extension");
  if (!isAllowedImage(input.mimeType, input.contents.byteLength) || !matchesImageSignature(input.contents, input.mimeType)) {
    throw new Error("Invalid image file");
  }

  const root = path.resolve(/*turbopackIgnore: true*/ input.root ?? getMediaStorageRoot());
  await mkdir(root, { recursive: true });
  const realRoot = await realpath(/*turbopackIgnore: true*/ root);
  const destination = path.resolve(/*turbopackIgnore: true*/ root, ...segments);
  assertWithinRoot(root, destination);
  const parent = path.dirname(destination);
  await mkdir(parent, { recursive: true });
  const realParent = await realpath(/*turbopackIgnore: true*/ parent);
  assertWithinRoot(realRoot, realParent);
  await writeFile(destination, input.contents, { flag: "wx" });
}

export async function readPublicObject(objectKey: string, root = getMediaStorageRoot()): Promise<PublicObject | null> {
  const segments = validateObjectKey(objectKey);
  const resolvedRoot = path.resolve(/*turbopackIgnore: true*/ root);
  const target = path.resolve(/*turbopackIgnore: true*/ resolvedRoot, ...segments);
  assertWithinRoot(resolvedRoot, target);

  try {
    const [realRoot, realTarget] = await Promise.all([
      realpath(/*turbopackIgnore: true*/ resolvedRoot),
      realpath(/*turbopackIgnore: true*/ target),
    ]);
    assertWithinRoot(realRoot, realTarget);
    return { body: await readFile(realTarget), mimeType: mimeForObjectKey(objectKey) };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
