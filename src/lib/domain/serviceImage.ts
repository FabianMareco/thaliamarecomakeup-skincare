import { sniffReceiptType } from "./receipts";

// Fotos de los servicios: el panel las achica en el navegador antes de subirlas,
// así entran en un solo documento de Firestore (máx. 1 MiB) y la web carga rápido.

export const MAX_SERVICE_IMAGE_BYTES = 900 * 1024;

export type ServiceImageValidation = { ok: true; contentType: string } | { ok: false; error: string };

export function validateServiceImage(bytes: Uint8Array): ServiceImageValidation {
  if (bytes.length === 0) return { ok: false, error: "La foto está vacía." };
  if (bytes.length > MAX_SERVICE_IMAGE_BYTES) return { ok: false, error: "La foto es demasiado pesada (máx. 900 KB después de achicarla)." };
  const kind = sniffReceiptType(bytes);
  if (!kind || kind.contentType === "application/pdf") return { ok: false, error: "La foto tiene que ser JPG, PNG o WEBP." };
  return { ok: true, contentType: kind.contentType };
}

/** URL pública de la foto de un servicio (la versión evita que se vea una foto vieja en caché). */
export const IMAGE_OPACITY_DEFAULT = 50;
export const IMAGE_OPACITY_MIN = 10;
export const IMAGE_OPACITY_MAX = 90;

/** Intensidad válida de la foto (0–1) para usar como opacity. */
export function serviceImageOpacity(s: { imageOpacity?: number }): number {
  const v = s.imageOpacity ?? IMAGE_OPACITY_DEFAULT;
  return Math.min(IMAGE_OPACITY_MAX, Math.max(IMAGE_OPACITY_MIN, v)) / 100;
}

export function serviceImageUrl(s: { id: string; imageVersion?: number }): string | undefined {
  return s.imageVersion ? `/api/servicios/imagen/${encodeURIComponent(s.id)}?v=${s.imageVersion}` : undefined;
}
