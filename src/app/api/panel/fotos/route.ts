import { NextResponse } from "next/server";
import { MAX_SERVICE_IMAGE_BYTES } from "@/lib/domain/serviceImage";
import { isSiteMediaKind } from "@/lib/domain/siteMedia";
import { getAdmin } from "@/server/auth";
import { toResult, UserError } from "@/server/errors";
import { isSameOrigin } from "@/server/http/sameOrigin";
import { addSiteMedia, deleteSiteMedia, removeSiteMediaBefore, setSiteMediaBefore } from "@/server/siteMedia";

// Subir o borrar fotos del sitio desde el panel. Solo con sesión de administradora.
const unauthorized = () => NextResponse.json({ ok: false, error: "Tu sesión venció. Volvé a iniciar sesión." }, { status: 401 });
const forbidden = () => NextResponse.json({ ok: false, error: "Origen no permitido." }, { status: 403 });
const validId = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{1,150}$/.test(v);

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return forbidden();
  if (!(await getAdmin())) return unauthorized();
  const result = await toResult(async () => {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_SERVICE_IMAGE_BYTES + 64 * 1024) throw new UserError("La foto es demasiado pesada.");
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof Blob)) throw new UserError("Faltan datos de la foto.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    // Foto de «antes» de una foto de galería ya cargada.
    const beforeOf = form?.get("beforeOf");
    if (beforeOf != null) {
      if (!validId(beforeOf)) throw new UserError("Foto inválida.");
      return { beforeVersion: await setSiteMediaBefore(beforeOf, bytes) };
    }
    const kind = form?.get("kind");
    if (!isSiteMediaKind(kind)) throw new UserError("Faltan datos de la foto.");
    return addSiteMedia(kind, bytes, {
      alt: String(form?.get("alt") ?? ""),
      title: String(form?.get("title") ?? ""),
      caption: String(form?.get("caption") ?? ""),
      width: Number(form?.get("width")) || undefined,
      height: Number(form?.get("height")) || undefined,
    });
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}

export async function DELETE(req: Request) {
  if (!isSameOrigin(req)) return forbidden();
  if (!(await getAdmin())) return unauthorized();
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  const result = await toResult(async () => {
    if (!validId(id)) throw new UserError("Foto inválida.");
    if (url.searchParams.get("before") === "1") await removeSiteMediaBefore(id);
    else await deleteSiteMedia(id);
    return undefined;
  });
  return NextResponse.json(result, { status: result.ok ? 200 : 400 });
}
