import "server-only";
import {
  googleReviewSchema,
  isGoogleReviewsUrl,
  reviewSchema,
  type GoogleReviewInput,
  type Review,
  type ReviewInput,
  type ReviewSettings,
  type ReviewStatus,
} from "@/lib/domain/reviews";
import { cols, fromSnap, toData } from "./db";
import { UserError } from "./errors";

// Reseñas: se crean pendientes y Thalia decide cuáles se publican.

export async function createReview(input: ReviewInput, opts: { ipHash?: string; now?: Date } = {}): Promise<Review> {
  const p = reviewSchema.safeParse(input);
  if (!p.success) throw new UserError(p.error.issues[0].message);
  if (p.data.website) throw new UserError("No se pudo enviar la reseña.");
  const ref = cols.reviews().doc();
  const review: Review = {
    id: ref.id,
    name: p.data.name.replace(/\s+/g, " "),
    line: p.data.line,
    rating: p.data.rating,
    // Sin links: la reseña se muestra como texto plano y no sirve para publicar spam.
    text: p.data.text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n"),
    status: "pending",
    source: "web",
    createdAt: opts.now ?? new Date(),
    ...(opts.ipHash ? { ipHash: opts.ipHash } : {}),
  };
  if (/https?:\/\/|www\./i.test(review.text)) throw new UserError("Por seguridad, la reseña no puede llevar links.");
  await ref.set(toData(review));
  return review;
}

export async function listReviews(status?: ReviewStatus): Promise<Review[]> {
  const snap = status ? await cols.reviews().where("status", "==", status).get() : await cols.reviews().get();
  return snap.docs.map((d) => fromSnap<Review>(d)!).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

export async function countPendingReviews(): Promise<number> {
  const snap = await cols.reviews().where("status", "==", "pending").count().get();
  return snap.data().count;
}

/** Reseñas publicadas, las aprobadas más recientes primero. */
export async function publicReviews(max = 30): Promise<Review[]> {
  const list = await listReviews("approved");
  return list.sort((a, b) => (b.approvedAt ?? b.createdAt).getTime() - (a.approvedAt ?? a.createdAt).getTime()).slice(0, max);
}

export async function setReviewStatus(id: string, status: ReviewStatus, now = new Date()): Promise<void> {
  const ref = cols.reviews().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new UserError("No encontramos la reseña.");
  await ref.update(status === "approved" ? { status, approvedAt: now } : { status });
}

export async function deleteReview(id: string): Promise<void> {
  await cols.reviews().doc(id).delete();
}

/** Thalia copia una reseña de su perfil de Google; queda publicada. */
export async function addGoogleReview(input: GoogleReviewInput, now = new Date()): Promise<Review> {
  const p = googleReviewSchema.safeParse(input);
  if (!p.success) throw new UserError(p.error.issues[0].message);
  const ref = cols.reviews().doc();
  const review: Review = {
    id: ref.id,
    name: p.data.name.replace(/\s+/g, " "),
    ...(p.data.line ? { line: p.data.line } : {}),
    rating: p.data.rating,
    text: p.data.text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n"),
    status: "approved",
    source: "google",
    createdAt: now,
    approvedAt: now,
  };
  await ref.set(toData(review));
  return review;
}

export async function getReviewSettings(): Promise<ReviewSettings> {
  const snap = await cols.siteSettings().doc("reviews").get();
  return { googleUrl: "", ...(snap.exists ? (snap.data() as Partial<ReviewSettings>) : {}) };
}

export async function setGoogleReviewsUrl(url: string): Promise<void> {
  const clean = url.trim();
  if (clean && !isGoogleReviewsUrl(clean))
    throw new UserError("Pegá el link de tu perfil de Google Maps (por ejemplo https://maps.app.goo.gl/… o https://share.google/…).");
  await cols.siteSettings().doc("reviews").set({ googleUrl: clean }, { merge: true });
}
