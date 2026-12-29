import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_GIFT_TEMPLATE, isGiftCode, type GiftTemplate } from "@/lib/domain/giftCards";
import { claimAssets, purgeUnclaimedAssets, readAsset, saveAsset } from "./assets";
import { cols } from "./db";
import { giftCardPdf, giftCardPng } from "./giftCardImage";
import { createGiftCard, deleteGiftCard, getGiftCard, listGiftCards, loadGiftTemplate, resetGiftTemplate, saveGiftTemplate, setGiftCardStatus } from "./giftCards";
import { setupTenant } from "./test-helpers";

const photoBytes = async (color: string) =>
  new Uint8Array(await sharp({ create: { width: 800, height: 600, channels: 3, background: color } }).jpeg().toBuffer());

const input = { to: "Sofía", from: "Mamá", message: "¡Feliz cumple!", item: "Limpieza profunda Clásica", expiresOn: "2099-03-01" };

beforeEach(async () => {
  await setupTenant();
});

describe("gift cards", () => {
  it("sin plantilla guardada usa el diseño original", async () => {
    expect(await loadGiftTemplate()).toEqual(DEFAULT_GIFT_TEMPLATE);
  });

  it("guarda la plantilla, marca la foto en uso y borra la anterior si nadie la usa", async () => {
    const a = await saveAsset(await photoBytes("#c98f7d"), "private");
    expect(a).toMatchObject({ width: 800, height: 600 });
    const t: GiftTemplate = { ...DEFAULT_GIFT_TEMPLATE, photo: { ...a, focusX: 30, focusY: 60, zoom: 1.2 }, layout: "right" };
    await saveGiftTemplate(t);
    expect((await loadGiftTemplate()).photo?.fileId).toBe(a.fileId);
    expect((await cols.assetFiles().doc(a.fileId).get()).get("claimed")).toBe(true);

    // Cambiar la foto: la vieja no la usa ninguna tarjeta, se borra.
    const b = await saveAsset(await photoBytes("#302724"), "private");
    await saveGiftTemplate({ ...t, photo: { ...b, focusX: 50, focusY: 50, zoom: 1 } });
    expect(await readAsset(a.fileId)).toBeNull();
    expect(await readAsset(b.fileId)).not.toBeNull();
  });

  it("no acepta una foto que no existe o es pública", async () => {
    const pub = await saveAsset(await photoBytes("#ffffff"), "public");
    await expect(saveGiftTemplate({ ...DEFAULT_GIFT_TEMPLATE, photo: { ...pub, focusX: 50, focusY: 50, zoom: 1 } })).rejects.toThrow(/ya no está/);
    await expect(saveGiftTemplate({ ...DEFAULT_GIFT_TEMPLATE, overlayOpacity: 95 })).rejects.toThrow();
  });

  it("cada tarjeta guarda una copia de la plantilla: cambiar el diseño no la modifica", async () => {
    const a = await saveAsset(await photoBytes("#c98f7d"), "private");
    await saveGiftTemplate({ ...DEFAULT_GIFT_TEMPLATE, photo: { ...a, focusX: 50, focusY: 50, zoom: 1 } });
    const card = await createGiftCard(input);
    expect(isGiftCode(card.code)).toBe(true);
    expect(card.status).toBe("active");

    await resetGiftTemplate();
    const again = await getGiftCard(card.id);
    expect(again.template.photo?.fileId).toBe(a.fileId);
    // La foto sigue: la usa la tarjeta.
    expect(await readAsset(a.fileId)).not.toBeNull();

    // Al borrar la tarjeta, la foto ya no la usa nadie.
    await deleteGiftCard(card.id);
    expect(await readAsset(a.fileId)).toBeNull();
  });

  it("valida los datos y cambia el estado", async () => {
    await expect(createGiftCard({ ...input, expiresOn: "2020-01-01" })).rejects.toThrow(/ya pasó/);
    await expect(createGiftCard({ ...input, message: "x".repeat(141) })).rejects.toThrow(/140/);
    const card = await createGiftCard(input);
    await setGiftCardStatus(card.id, "redeemed", new Date("2027-01-05T15:00:00Z"));
    expect((await getGiftCard(card.id)).redeemedAt).toEqual(new Date("2027-01-05T15:00:00Z"));
    await setGiftCardStatus(card.id, "active");
    const back = await getGiftCard(card.id);
    expect(back.status).toBe("active");
    expect(back.redeemedAt).toBeUndefined();
    expect((await listGiftCards()).map((c) => c.id)).toEqual([card.id]);
  });

  it("dibuja PNG de 1600×1000 de menos de 1 MB y PDF", async () => {
    const a = await saveAsset(await photoBytes("#6e5f58"), "private");
    const t: GiftTemplate = { ...DEFAULT_GIFT_TEMPLATE, photo: { ...a, focusX: 50, focusY: 50, zoom: 1 }, blur: 3, layout: "bottom" };
    const data = { ...input, code: "TM-AAAA-BBBB" };
    const png = await giftCardPng(t, data, "Thalía Mareco");
    expect(await sharp(png).metadata()).toMatchObject({ format: "png", width: 1600, height: 1000 });
    expect(png.length).toBeLessThan(1024 * 1024);
    const pdf = await giftCardPdf(DEFAULT_GIFT_TEMPLATE, data, "Thalía Mareco");
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  }, 30_000);

  it("borra las fotos subidas que nunca se guardaron", async () => {
    const old = await saveAsset(await photoBytes("#ffffff"), "private", new Date("2027-01-01T10:00:00Z"));
    const kept = await saveAsset(await photoBytes("#ffffff"), "private", new Date("2027-01-01T10:00:00Z"));
    await claimAssets([kept.fileId]);
    const fresh = await saveAsset(await photoBytes("#ffffff"), "private", new Date("2027-01-01T17:00:00Z"));
    expect(await purgeUnclaimedAssets(new Date("2027-01-01T18:00:00Z"))).toBe(1);
    expect(await readAsset(old.fileId)).toBeNull();
    expect(await readAsset(kept.fileId)).not.toBeNull();
    expect(await readAsset(fresh.fileId)).not.toBeNull();
  });
});
