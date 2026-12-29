import { NextResponse } from "next/server";
import { GIFT_FILE_MAX_BYTES } from "@/lib/domain/giftCards";
import { saveAsset } from "@/server/assets";
import { getAdmin } from "@/server/auth";
import { toResult, UserError } from "@/server/errors";
import { isSameOrigin } from "@/server/http/sameOrigin";

// Sube una foto para una plantilla editable (gift card o categorías), ya achicada en el
// navegador. Queda «sin reclamar» hasta que se guarda la plantilla que la usa.
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ ok: false, error: "Origen no permitido." }, { status: 403 });
  if (!(await getAdmin())) return NextResponse.json({ ok: false, error: "Tu sesión venció. Volvé a iniciar sesión." }, { status: 401 });
  const result = await toResult(async () => {
    if (Number(req.headers.get("content-length") ?? 0) > GIFT_FILE_MAX_BYTES + 64 * 1024) throw new UserError("La foto es demasiado pesada.");
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    const scope = form?.get("scope");
    if (!(file instanceof Blob) || (scope !== "public" && scope !== "private")) throw new UserError("Faltan datos de la foto.");
    return saveAsset(new Uint8Array(await file.arrayBuffer()), scope);
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
