import { NextResponse } from "next/server";
import { MAX_POST_PHOTO_BYTES, postSpecSchema } from "@/lib/domain/posts";
import { getAdmin } from "@/server/auth";
import { isSameOrigin } from "@/server/http/sameOrigin";
import { postImage } from "@/server/postImages";
import { loadTenant } from "@/server/repo/tenant";

// Posteo para redes armado en Panel → Posteos. Recibe los textos (campo "spec", JSON) y,
// si hay, la foto de fondo ya achicada en el navegador (campo "photo", JPEG). La foto no se
// guarda: solo se usa para dibujar esta imagen.
export async function POST(req: Request) {
  if (!isSameOrigin(req)) return new NextResponse("Origen no permitido", { status: 403 });
  if (!(await getAdmin())) return new NextResponse("No autorizado", { status: 401 });
  if (Number(req.headers.get("content-length") ?? 0) > MAX_POST_PHOTO_BYTES + 64 * 1024) {
    return new NextResponse("La foto es demasiado pesada", { status: 413 });
  }
  const form = await req.formData().catch(() => null);
  let raw: unknown;
  try {
    raw = JSON.parse(String(form?.get("spec") ?? ""));
  } catch {
    return new NextResponse("Datos inválidos", { status: 400 });
  }
  const spec = postSpecSchema.safeParse(raw);
  if (!spec.success) return new NextResponse("Algún texto es demasiado largo", { status: 400 });

  const file = form?.get("photo");
  let photo: { dataUrl: string } | undefined;
  if (file instanceof Blob && file.size > 0) {
    if (file.size > MAX_POST_PHOTO_BYTES) return new NextResponse("La foto es demasiado pesada", { status: 413 });
    const bytes = Buffer.from(await file.arrayBuffer());
    // Solo JPEG (el navegador ya la convierte): se verifica la firma, no el tipo declarado.
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return new NextResponse("Formato de foto inválido", { status: 400 });
    photo = { dataUrl: `data:image/jpeg;base64,${bytes.toString("base64")}` };
  }
  return postImage(await loadTenant(), spec.data, photo);
}
