import { NextResponse } from "next/server";
import { readSiteMediaFile } from "@/server/siteMedia";

// Foto pública del sitio. La URL lleva ?v=<versión>: se guarda en caché para siempre.
export async function GET(req: Request, ctx: RouteContext<"/api/media/[id]">) {
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{1,150}$/.test(id)) return new NextResponse("No encontrado", { status: 404 });
  const img = await readSiteMediaFile(id);
  if (!img) return new NextResponse("No encontrado", { status: 404 });
  return new NextResponse(new Uint8Array(img.bytes), {
    headers: {
      "Content-Type": img.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": new URL(req.url).searchParams.has("v") ? "public, max-age=31536000, immutable" : "public, max-age=300",
    },
  });
}
