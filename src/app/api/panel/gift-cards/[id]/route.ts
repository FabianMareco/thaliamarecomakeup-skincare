import { NextResponse } from "next/server";
import { getAdmin } from "@/server/auth";
import { UserError } from "@/server/errors";
import { giftCardPdf, giftCardPng, giftCardPreview } from "@/server/giftCardImage";
import { getGiftCard } from "@/server/giftCards";
import { loadTenant } from "@/server/repo/tenant";

// Imagen de una gift card emitida, con el diseño con que se hizo.
// ?formato=png | pdf (descarga) | vista (JPEG liviano para el panel).
export async function GET(req: Request, ctx: RouteContext<"/api/panel/gift-cards/[id]">) {
  if (!(await getAdmin())) return new NextResponse("No autorizado", { status: 401 });
  const { id } = await ctx.params;
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return new NextResponse("No encontrado", { status: 404 });
  const card = await getGiftCard(id).catch((e) => (e instanceof UserError ? null : Promise.reject(e)));
  if (!card) return new NextResponse("No encontrado", { status: 404 });
  const { name } = await loadTenant();
  const formato = new URL(req.url).searchParams.get("formato");
  const file = `gift-card-${card.code}`;
  if (formato === "png" || formato === "pdf") {
    const bytes = formato === "png" ? await giftCardPng(card.template, card, name) : await giftCardPdf(card.template, card, name);
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": formato === "png" ? "image/png" : "application/pdf",
        "Content-Disposition": `attachment; filename="${file}.${formato}"`,
        "Cache-Control": "private, no-store",
      },
    });
  }
  const jpg = await giftCardPreview(card.template, card, name);
  return new NextResponse(new Uint8Array(jpg), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store" } });
}
