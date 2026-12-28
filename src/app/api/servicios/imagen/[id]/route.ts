import { NextResponse } from "next/server";
import { readServiceImage } from "@/server/serviceImages";

// Foto pública de un servicio (la usa la web de turnos). La URL lleva ?v=<versión>,
// así se puede guardar en caché para siempre: al cambiar la foto cambia la URL.
export async function GET(req: Request, ctx: RouteContext<"/api/servicios/imagen/[id]">) {
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{1,150}$/.test(id)) return new NextResponse("No encontrado", { status: 404 });
  const img = await readServiceImage(id);
  if (!img) return new NextResponse("No encontrado", { status: 404 });
  const versioned = new URL(req.url).searchParams.has("v");
  return new NextResponse(new Uint8Array(img.bytes), {
    headers: {
      "Content-Type": img.contentType,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": versioned ? "public, max-age=31536000, immutable" : "public, max-age=300",
    },
  });
}
