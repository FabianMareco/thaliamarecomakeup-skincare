import { NextResponse } from "next/server";
import { MAX_SERVICE_IMAGE_BYTES } from "@/lib/domain/serviceImage";
import { getAdmin } from "@/server/auth";
import { toResult, UserError } from "@/server/errors";
import { isSameOrigin } from "@/server/http/sameOrigin";
import { deleteServiceImage, saveServiceImage } from "@/server/serviceImages";

// Subir o quitar la foto de un servicio desde el panel. Solo con sesión de administradora.
const validId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,150}$/.test(v);

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ ok: false, error: "Origen no permitido." }, { status: 403 });
  if (!(await getAdmin())) return NextResponse.json({ ok: false, error: "Tu sesión venció. Volvé a iniciar sesión." }, { status: 401 });
  const result = await toResult(async () => {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_SERVICE_IMAGE_BYTES + 64 * 1024) {
      throw new UserError("La foto es demasiado pesada.");
    }
    const form = await req.formData().catch(() => null);
    const serviceId = form?.get("serviceId");
    const file = form?.get("file");
    if (!validId(serviceId) || !(file instanceof Blob)) throw new UserError("Faltan datos de la foto.");
    const version = await saveServiceImage(serviceId, new Uint8Array(await file.arrayBuffer()));
    return { version };
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}

export async function DELETE(req: Request) {
  if (!isSameOrigin(req)) return NextResponse.json({ ok: false, error: "Origen no permitido." }, { status: 403 });
  if (!(await getAdmin())) return NextResponse.json({ ok: false, error: "Tu sesión venció. Volvé a iniciar sesión." }, { status: 401 });
  const serviceId = new URL(req.url).searchParams.get("serviceId");
  const result = await toResult(async () => {
    if (!validId(serviceId)) throw new UserError("Servicio inválido.");
    await deleteServiceImage(serviceId);
    return undefined;
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
