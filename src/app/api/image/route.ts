import { NextResponse } from "next/server";
import { SsrfBlockedError, safeFetchImage } from "@/lib/ssrf";
import { isSafeHttpUrl } from "@/lib/url";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawUrl = searchParams.get("url");

  if (!rawUrl || !isSafeHttpUrl(rawUrl)) {
    return NextResponse.json(
      { error: "Missing or invalid image URL" },
      { status: 400 }
    );
  }

  try {
    const { buffer, contentType } = await safeFetchImage(rawUrl);
    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof SsrfBlockedError) {
      return NextResponse.json(
        { error: "URL is not allowed" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to load image" },
      { status: 502 }
    );
  }
}
