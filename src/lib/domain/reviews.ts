import { z } from "zod";

// Reseñas de clientas. Llegan desde la web como "pendientes" y solo se publican
// cuando Thalia las aprueba desde el panel.

export type ReviewLine = "skincare" | "makeup";
export type ReviewStatus = "pending" | "approved" | "hidden";
/** web: la dejó la clienta en el sitio. google: Thalia la copió de su perfil de Google Maps. */
export type ReviewSource = "web" | "google";

export type Review = {
  id: string;
  name: string;
  /** Puede faltar en reseñas de Google donde no se sabe el servicio. */
  line?: ReviewLine;
  rating: number;
  text: string;
  status: ReviewStatus;
  /** Ausente en reseñas viejas: se toma como "web". */
  source?: ReviewSource;
  createdAt: Date;
  approvedAt?: Date;
  ipHash?: string;
};

/** Lo que se muestra en la web: nunca el hash de IP ni datos internos. */
export type PublicReview = Pick<Review, "id" | "name" | "line" | "rating" | "text" | "source">;

export function toPublicReview(r: Review): PublicReview {
  return { id: r.id, name: r.name, rating: r.rating, text: r.text, ...(r.line ? { line: r.line } : {}), ...(r.source ? { source: r.source } : {}) };
}

export const REVIEW_NAME_MAX = 60;
export const REVIEW_TEXT_MIN = 10;
export const REVIEW_TEXT_MAX = 800;

export const reviewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Escribí tu nombre (puede ser solo el nombre o tus iniciales).")
    .max(REVIEW_NAME_MAX, `El nombre puede tener hasta ${REVIEW_NAME_MAX} caracteres.`),
  line: z.enum(["skincare", "makeup"], { message: "Elegí si fue un tratamiento facial o un maquillaje." }),
  rating: z.coerce.number().int().min(1, "Elegí de 1 a 5 estrellas.").max(5, "Elegí de 1 a 5 estrellas."),
  text: z
    .string()
    .trim()
    .min(REVIEW_TEXT_MIN, `Contanos un poco más (al menos ${REVIEW_TEXT_MIN} caracteres).`)
    .max(REVIEW_TEXT_MAX, `La reseña puede tener hasta ${REVIEW_TEXT_MAX} caracteres.`),
  consent: z.literal(true, { message: "Para publicarla necesitamos que aceptes que se muestre con el nombre que escribiste." }),
  website: z.string().optional(),
});

export type ReviewInput = z.input<typeof reviewSchema>;

export const REVIEW_LINE_LABEL: Record<ReviewLine, string> = { skincare: "Tratamiento facial", makeup: "Maquillaje" };

/** Promedio con un decimal (solo se muestra con varias reseñas publicadas). */
export function averageRating(reviews: { rating: number }[]): number | null {
  if (reviews.length === 0) return null;
  return Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10;
}

/** Reseña copiada de Google por Thalia (se publica directo; el servicio es opcional). */
export const googleReviewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Escribí el nombre como aparece en Google.")
    .max(REVIEW_NAME_MAX, `El nombre puede tener hasta ${REVIEW_NAME_MAX} caracteres.`),
  line: z.enum(["skincare", "makeup", ""]).optional(),
  rating: z.coerce.number().int().min(1, "Elegí de 1 a 5 estrellas.").max(5, "Elegí de 1 a 5 estrellas."),
  text: z
    .string()
    .trim()
    .min(REVIEW_TEXT_MIN, `El texto es muy corto (al menos ${REVIEW_TEXT_MIN} caracteres).`)
    .max(1500, "El texto puede tener hasta 1500 caracteres."),
});
export type GoogleReviewInput = z.input<typeof googleReviewSchema>;

/** googleImportedAt: cuándo se importaron las reseñas de Google del PDF (una sola vez). */
export type ReviewSettings = { googleUrl: string; googleImportedAt?: Date };

/** Solo links de Google (Maps / perfil de empresa / g.page / share.google), para que el botón no lleve a cualquier sitio. */
export function isGoogleReviewsUrl(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    const h = u.hostname.toLowerCase();
    return (
      h === "g.page" ||
      h === "share.google" ||
      h === "maps.app.goo.gl" ||
      h === "goo.gl" ||
      h === "g.co" ||
      /^(www\.|maps\.)?google\.[a-z.]{2,6}$/.test(h)
    );
  } catch {
    return false;
  }
}
