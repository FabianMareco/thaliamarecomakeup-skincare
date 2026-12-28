import { beforeEach, describe, expect, it } from "vitest";
import { agoToDate, GOOGLE_REVIEWS_IMPORT } from "@/lib/domain/googleReviewsImport";
import { createBackup, restoreBackup } from "./backup";
import {
  addGoogleReview,
  countPendingReviews,
  createReview,
  deleteReview,
  getReviewSettings,
  ensureGoogleReviewsImported,
  importGoogleReviews,
  listReviews,
  publicReviews,
  setGoogleReviewsUrl,
  setReviewStatus,
} from "./reviews";
import { resetEmulators, setupTenant } from "./test-helpers";

const base = { name: "Lucía P.", line: "skincare" as const, rating: 5, text: "Me encantó, la piel me quedó luminosa.", consent: true as const };

beforeEach(async () => {
  await setupTenant();
});

describe("reseñas", () => {
  it("entran pendientes y solo se publican al aprobarlas", async () => {
    const r = await createReview(base, { now: new Date("2026-01-10T12:00:00Z") });
    expect(r.status).toBe("pending");
    expect(await publicReviews()).toEqual([]);
    expect(await countPendingReviews()).toBe(1);
    await setReviewStatus(r.id, "approved");
    expect((await publicReviews()).map((x) => x.id)).toEqual([r.id]);
    expect(await countPendingReviews()).toBe(0);
    await setReviewStatus(r.id, "hidden");
    expect(await publicReviews()).toEqual([]);
    await deleteReview(r.id);
    expect(await listReviews()).toEqual([]);
  });

  it("valida los datos y rechaza links", async () => {
    await expect(createReview({ ...base, consent: false as unknown as true })).rejects.toThrow(/aceptes/);
    await expect(createReview({ ...base, rating: 0 })).rejects.toThrow(/estrellas/);
    await expect(createReview({ ...base, rating: 6 })).rejects.toThrow(/estrellas/);
    await expect(createReview({ ...base, text: "corto" })).rejects.toThrow(/más/);
    await expect(createReview({ ...base, text: "x".repeat(801) })).rejects.toThrow(/800/);
    await expect(createReview({ ...base, name: "A" })).rejects.toThrow(/nombre/);
    await expect(createReview({ ...base, text: "Muy bueno, miren https://spam.example" })).rejects.toThrow(/links/);
    await expect(createReview({ ...base, line: "otra" as "skincare" })).rejects.toThrow(/facial o un maquillaje/);
    expect(await listReviews()).toEqual([]);
  });

  it("no se puede cambiar una reseña que no existe", async () => {
    await expect(setReviewStatus("no-existe", "approved")).rejects.toThrow(/No encontramos/);
  });

  it("se incluyen en el respaldo", async () => {
    const r = await createReview(base);
    await setReviewStatus(r.id, "approved");
    const file = JSON.parse(JSON.stringify(await createBackup("test")));
    await resetEmulators();
    await restoreBackup(file);
    expect((await publicReviews()).map((x) => x.text)).toEqual([base.text]);
  });

  it("las de Google se publican directo y marcadas", async () => {
    const r = await addGoogleReview({ name: "Carla G.", rating: 5, text: "Excelente atención, súper recomendable." });
    expect(r).toMatchObject({ status: "approved", source: "google" });
    expect(r.line).toBeUndefined();
    expect((await publicReviews())[0].id).toBe(r.id);
    expect(await countPendingReviews()).toBe(0);
    await expect(addGoogleReview({ name: "C", rating: 5, text: "Excelente atención" })).rejects.toThrow(/nombre/);
  });

  it("el link de Google solo acepta direcciones de Google", async () => {
    expect(await getReviewSettings()).toEqual({ googleUrl: "" });
    await setGoogleReviewsUrl("https://maps.app.goo.gl/abc123");
    expect((await getReviewSettings()).googleUrl).toBe("https://maps.app.goo.gl/abc123");
    await setGoogleReviewsUrl("https://share.google/S701mPTbAJAKJCieR");
    expect((await getReviewSettings()).googleUrl).toBe("https://share.google/S701mPTbAJAKJCieR");
    await expect(setGoogleReviewsUrl("https://share.google.evil.io/x")).rejects.toThrow();
    await expect(setGoogleReviewsUrl("https://evil.example/maps")).rejects.toThrow(/Google Maps/);
    await expect(setGoogleReviewsUrl("http://g.page/x")).rejects.toThrow();
    await expect(setGoogleReviewsUrl("https://google.com.evil.io/x")).rejects.toThrow();
    await setGoogleReviewsUrl("");
    expect((await getReviewSettings()).googleUrl).toBe("");
  });

  it("importa las reseñas de Google una sola vez, en el orden original y sin la de Darío", async () => {
    expect(GOOGLE_REVIEWS_IMPORT).toHaveLength(53);
    expect(GOOGLE_REVIEWS_IMPORT.some((g) => /malerba/i.test(g.name))).toBe(false);
    expect(await importGoogleReviews()).toBe(53);
    const pub = await publicReviews(100);
    expect(pub).toHaveLength(53);
    expect(pub.every((r) => r.source === "google" && r.status === "approved" && r.rating === 5)).toBe(true);
    expect(pub[0].name).toBe("moldea textil");
    expect(pub.at(-1)!.name).toBe("Analía Belén Chávez Prado");
    expect((await getReviewSettings()).googleImportedAt).toBeInstanceOf(Date);
    await expect(importGoogleReviews()).rejects.toThrow(/ya se importaron/);
    expect(await listReviews()).toHaveLength(53);
  });

  it("calcula la fecha aproximada desde el «hace…» de Google", () => {
    const base = new Date("2026-12-27T12:00:00-03:00");
    expect(agoToDate("2 semanas atrás", base).toISOString().slice(0, 10)).toBe("2026-12-13");
    expect(agoToDate("Hace un mes", base).toISOString().slice(0, 10)).toBe("2026-11-27");
    expect(agoToDate("Hace 4 meses", base).toISOString().slice(0, 10)).toBe("2026-08-27");
    expect(agoToDate("Hace un año", base).toISOString().slice(0, 10)).toBe("2025-12-27");
    expect(agoToDate("Hace 2 años", base).toISOString().slice(0, 10)).toBe("2024-12-27");
  });

  it("las publica solas la primera vez que se abre la web, una sola vez aunque lleguen visitas a la vez", async () => {
    await Promise.all([ensureGoogleReviewsImported(), ensureGoogleReviewsImported(), ensureGoogleReviewsImported()]);
    expect(await listReviews()).toHaveLength(53);
    const one = (await publicReviews(100))[0];
    await deleteReview(one.id);
    await ensureGoogleReviewsImported();
    expect(await listReviews()).toHaveLength(52);
  });
});
