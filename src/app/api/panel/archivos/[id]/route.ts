import { NextResponse } from "next/server";
import { readAsset } from "@/server/assets";
import { getAdmin } from "@/server/auth";

// Foto de una plantilla, para verla en el panel (también las privadas de la gift card).
// Los archivos no cambian nunca (cambiar una foto crea otro), así que se guardan en caché.
export async function GET(_req: Request, ctx: RouteContext<"/api/panel/archivos/[id]">) {
  if (!(await getAdmin())) return new NextResponse("No autorizado", { status: 401 });
  const { id } = await ctx.params;
  const file = await readAsset(id);
  if (!file) return new NextResponse("No encontrado", { status: 404 });
  return new NextResponse(new Uint8Array(file.bytes), {
    headers: { "Content-Type": file.contentType, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
