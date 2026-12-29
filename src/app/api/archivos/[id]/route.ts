import { NextResponse } from "next/server";
import { readAsset } from "@/server/assets";

// Fotos públicas de las plantillas (imágenes de las categorías de /turnos). Las privadas
// (gift cards) no se sirven acá. Los archivos no cambian nunca: caché para siempre.
export async function GET(_req: Request, ctx: RouteContext<"/api/archivos/[id]">) {
  const { id } = await ctx.params;
  const file = await readAsset(id);
  if (!file || file.scope !== "public") return new NextResponse("No encontrado", { status: 404 });
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: { "Content-Type": file.contentType, "X-Content-Type-Options": "nosniff", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
