"use client";

// Achica y comprime una foto en el navegador antes de subirla (las fotos del celular
// pesan 3-8 MB; así quedan en ~150-400 KB y entran en un documento de Firestore).

export type ResizedImage = { blob: Blob; width: number; height: number };

export async function resizeImage(file: File, maxSide = 1800, maxBytes = 850 * 1024, format: "jpeg" | "png" = "jpeg"): Promise<ResizedImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  if (format === "png") {
    // PNG (para conservar la transparencia, por ejemplo un sello): sin calidad que bajar.
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (blob && blob.size <= maxBytes) return { blob, width, height };
    throw new Error("La imagen es demasiado pesada. Probá con una más chica.");
  }
  for (const q of [0.86, 0.8, 0.72, 0.64, 0.55]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", q));
    if (blob && blob.size <= maxBytes) return { blob, width, height };
  }
  throw new Error("No pudimos achicar la foto lo suficiente. Probá con otra.");
}
