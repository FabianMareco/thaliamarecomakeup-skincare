import { NextResponse } from "next/server";
import { SAMPLE_GIFT, giftTemplateSchema } from "@/lib/domain/giftCards";
import { getAdmin } from "@/server/auth";
import { giftCardPdf, giftCardPng, giftCardPreview } from "@/server/giftCardImage";
import { isSameOrigin } from "@/server/http/sameOrigin";
import { loadTenant } from "@/server/repo/tenant";

// Vista previa de la plantilla que se está editando (todavía sin guardar), con datos de
// ejemplo. formato=vista: JPEG liviano para la pantalla; png o pdf: «Descargar ejemplo».
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return new NextResponse("Origen no permitido", { status: 403 });
  if (!(await getAdmin())) return new NextResponse("No autorizado", { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > 16 * 1024) return new NextResponse("Datos demasiado grandes", { status: 413 });
  const body = (await req.json().catch(() => null)) as { template?: unknown; formato?: unknown } | null;
  const t = giftTemplateSchema.safeParse(body?.template);
  if (!t.success) return new NextResponse(t.error.issues[0]?.message ?? "Plantilla inválida", { status: 400 });
  const { name } = await loadTenant();
  const formato = body?.formato;
  if (formato === "png" || formato === "pdf") {
    const bytes = formato === "png" ? await giftCardPng(t.data, SAMPLE_GIFT, name) : await giftCardPdf(t.data, SAMPLE_GIFT, name);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": formato === "png" ? "image/png" : "application/pdf",
        "Content-Disposition": `attachment; filename="gift-card-ejemplo.${formato}"`,
        "Cache-Control": "no-store",
      },
    });
  }
  const jpg = await giftCardPreview(t.data, SAMPLE_GIFT, name);
  return new NextResponse(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" } });
}
