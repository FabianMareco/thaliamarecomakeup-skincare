import { beforeEach, describe, expect, it } from "vitest";
import { createBackup, restoreBackup } from "./backup";
import {
  addGoogleReview,
  countPendingReviews,
  createReview,
  deleteReview,
  getReviewSettings,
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
});
