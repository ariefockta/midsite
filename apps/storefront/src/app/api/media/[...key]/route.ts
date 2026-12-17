import { NextResponse } from "next/server";
import { readPublicObject } from "@midsite/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> },
): Promise<NextResponse> {
  const { key } = await context.params;
  try {
    const media = await readPublicObject(key.join("/"));
    if (!media) return new NextResponse(null, { status: 404 });
    return new NextResponse(new Uint8Array(media.body), {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  } catch (error) {
    if (error instanceof Error && /invalid object key|unsupported media extension/i.test(error.message)) {
      return new NextResponse(null, { status: 404 });
    }
    console.error("Failed to read public media:", error);
    return NextResponse.json({ error: "Media unavailable" }, { status: 500 });
  }
}
