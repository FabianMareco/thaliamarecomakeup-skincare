import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_CATEGORY_LOOK } from "@/lib/domain/categories";
import { readAsset, saveAsset } from "./assets";
import { loadCategoryLooks, resetCategoryLook, saveCategoryLook } from "./categories";
import { loadTenant } from "./repo/tenant";
import { setupTenant } from "./test-helpers";

const photo = async () => new Uint8Array(await sharp({ create: { width: 900, height: 600, channels: 3, background: "#d9a48f" } }).jpeg().toBuffer());

beforeEach(async () => {
  await setupTenant();
});

describe("imágenes de categorías", () => {
  it("por defecto usa el diseño de fábrica", async () => {
    expect(await loadCategoryLooks()).toEqual(DEFAULT_CATEGORY_LOOK);
  });

  it("guarda una categoría sin tocar la otra ni el resto del tenant, y borra la foto reemplazada", async () => {
    const nameBefore = (await loadTenant()).name;
    const a = await saveAsset(await photo(), "public");
    const look = { image: { ...a, focusX: 30, focusY: 40 }, overlayColor: "#e9d6d0", overlayOpacity: 35, alt: "Limpieza facial" };
    await saveCategoryLook("skincare", look);
    const looks = await loadCategoryLooks();
    expect(looks.skincare).toEqual(look);
    expect(looks.makeup).toEqual(DEFAULT_CATEGORY_LOOK.makeup);
    expect((await loadTenant()).name).toBe(nameBefore);

    const b = await saveAsset(await photo(), "public");
    await saveCategoryLook("skincare", { ...look, image: { ...b, focusX: 50, focusY: 50 } });
    expect(await readAsset(a.fileId)).toBeNull();

    await resetCategoryLook("skincare");
    expect((await loadCategoryLooks()).skincare).toEqual(DEFAULT_CATEGORY_LOOK.skincare);
    expect(await readAsset(b.fileId)).toBeNull();
  });

  it("no acepta fotos privadas (de la gift card) ni valores fuera de rango", async () => {
    const priv = await saveAsset(await photo(), "private");
    await expect(saveCategoryLook("makeup", { ...DEFAULT_CATEGORY_LOOK.makeup, image: { ...priv, focusX: 50, focusY: 50 } })).rejects.toThrow(/ya no está/);
    await expect(saveCategoryLook("makeup", { ...DEFAULT_CATEGORY_LOOK.makeup, overlayOpacity: 95 })).rejects.toThrow();
  });
});
