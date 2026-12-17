import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { isAllowedImage, publicMediaPath, writePublicObject } from "@midsite/storage";
import { getCurrentTenantContext } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  try {
    const context = await getCurrentTenantContext();
    if (!context.tenant || !context.role) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File) || file.size <= 0) {
      return NextResponse.json({ error: "File tidak ditemukan" }, { status: 400 });
    }
    if (!isAllowedImage(file.type, file.size)) {
      return NextResponse.json(
        { error: "Format file tidak didukung atau ukuran melebihi 5 MB. Gunakan JPG, PNG, atau WEBP." },
        { status: 400 },
      );
    }

    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const objectKey = `${context.tenant.id}/uploads/${randomUUID()}.${ext}`;
    const contents = new Uint8Array(await file.arrayBuffer());
    await writePublicObject({ objectKey, mimeType: file.type, contents });

    const publicBase = process.env.STOREFRONT_URL ?? "http://localhost:4800";
    const url = new URL(publicMediaPath(objectKey), publicBase).toString();
    return NextResponse.json({ ok: true, url, absoluteUrl: url });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Gagal mengunggah file" }, { status: 500 });
  }
}
