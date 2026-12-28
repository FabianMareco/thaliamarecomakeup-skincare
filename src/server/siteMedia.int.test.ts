import { beforeEach, describe, expect, it } from "vitest";
import { seedServiceId } from "@/lib/domain/defaults";
import { galleryItems, siteMediaBeforeUrl } from "@/lib/domain/siteMedia";
import { createBackup, restoreBackup } from "./backup";
import { getService } from "./repo/services";
import { deleteServiceImage, readServiceImage, saveServiceImage } from "./serviceImages";
import {
  addSiteMedia,
  deleteSiteMedia,
  getGallerySettings,
  listSiteMedia,
  moveSiteMedia,
  publicGallery,
  readSiteMediaFile,
  removeSiteMediaBefore,
  setGalleryEnabled,
  setSiteMediaBefore,
  updateSiteMediaInfo,
} from "./siteMedia";
import { JPG, resetEmulators, setupTenant } from "./test-helpers";

const LIMPIEZA = seedServiceId({ line: "skincare", category: "Tratamientos faciales", name: "Limpieza profunda Clásica" });
const PDF = new TextEncoder().encode("%PDF-1.4 hola");

beforeEach(async () => {
  await setupTenant();
});

describe("galería de trabajos y resultados", () => {
  it("está apagada por defecto y solo se publica al habilitarla", async () => {
    await addSiteMedia("skincare", JPG, { alt: "x" });
    expect(await getGallerySettings()).toEqual({ skincare: false, makeup: false, avatar: false });
    expect(await publicGallery("skincare")).toEqual([]);
    await setGalleryEnabled("skincare", true);
    expect(await publicGallery("skincare")).toHaveLength(1);
    expect(await publicGallery("makeup")).toEqual([]);
    await setGalleryEnabled("skincare", false);
    expect(await publicGallery("skincare")).toEqual([]);
  });

  it("guarda título y texto opcionales y permite dejarlos vacíos", async () => {
    const m = await addSiteMedia("makeup", JPG, { alt: "x", title: "  Novia  ", caption: "" });
    expect(m.title).toBe("Novia");
    expect(m.caption).toBeUndefined();
    await updateSiteMediaInfo(m.id, { title: "", caption: "Maquillaje de día\ncon peinado" });
    const [after] = await listSiteMedia("makeup");
    expect(after.title).toBeUndefined();
    expect(after.caption).toBe("Maquillaje de día\ncon peinado");
  });

  it("agrega y quita la foto de «antes»", async () => {
    const m = await addSiteMedia("skincare", JPG, { alt: "x" });
    const v = await setSiteMediaBefore(m.id, JPG);
    const [withBefore] = await listSiteMedia("skincare");
    expect(withBefore.beforeVersion).toBe(v);
    expect(siteMediaBeforeUrl(withBefore)).toContain(`${m.id}__antes?v=${v}`);
    expect(galleryItems([withBefore], "alt")[0].before).toBeDefined();
    expect(await readSiteMediaFile(`${m.id}__antes`)).not.toBeNull();
    await removeSiteMediaBefore(m.id);
    const [noBefore] = await listSiteMedia("skincare");
    expect(noBefore.beforeVersion).toBeUndefined();
    expect(await readSiteMediaFile(`${m.id}__antes`)).toBeNull();
  });

  it("no acepta «antes» en el retrato ni archivos que no son fotos", async () => {
    const p = await addSiteMedia("portrait", JPG, { alt: "x" });
    await expect(setSiteMediaBefore(p.id, JPG)).rejects.toThrow(/galería/);
    await expect(addSiteMedia("makeup", PDF, { alt: "x" })).rejects.toThrow(/JPG, PNG o WEBP/);
  });

  it("cambia el orden y borra la foto con su «antes»", async () => {
    const a = await addSiteMedia("makeup", JPG, { alt: "a" }, new Date(1000));
    const b = await addSiteMedia("makeup", JPG, { alt: "b" }, new Date(2000));
    const c = await addSiteMedia("makeup", JPG, { alt: "c" }, new Date(3000));
    await moveSiteMedia(c.id, -1);
    expect((await listSiteMedia("makeup")).map((m) => m.id)).toEqual([a.id, c.id, b.id]);
    await moveSiteMedia(a.id, -1); // ya es la primera: no cambia
    expect((await listSiteMedia("makeup")).map((m) => m.id)).toEqual([a.id, c.id, b.id]);
    await setSiteMediaBefore(c.id, JPG);
    await deleteSiteMedia(c.id);
    expect((await listSiteMedia("makeup")).map((m) => m.id)).toEqual([a.id, b.id]);
    expect(await readSiteMediaFile(c.id)).toBeNull();
    expect(await readSiteMediaFile(`${c.id}__antes`)).toBeNull();
  });

  it("el retrato es uno solo: subir otro lo reemplaza", async () => {
    await addSiteMedia("portrait", JPG, { alt: "1" });
    await addSiteMedia("portrait", JPG, { alt: "2" });
    const list = await listSiteMedia("portrait");
    expect(list).toHaveLength(1);
    expect(list[0].alt).toBe("2");
  });
});

describe("foto de los servicios", () => {
  it("se guarda, se lee y se quita sin tocar el resto del servicio", async () => {
    const before = await getService(LIMPIEZA);
    const v = await saveServiceImage(LIMPIEZA, JPG);
    expect((await getService(LIMPIEZA))?.imageVersion).toBe(v);
    expect((await readServiceImage(LIMPIEZA))?.contentType).toBe("image/jpeg");
    await deleteServiceImage(LIMPIEZA);
    expect(await getService(LIMPIEZA)).toEqual(before);
    expect(await readServiceImage(LIMPIEZA)).toBeNull();
  });
});

describe("copia de seguridad con fotos", () => {
  it("respalda y restaura las fotos y la configuración de la galería", async () => {
    const m = await addSiteMedia("skincare", JPG, { alt: "x", title: "Piel" });
    await setSiteMediaBefore(m.id, JPG);
    await setGalleryEnabled("skincare", true);
    const file = JSON.parse(JSON.stringify(await createBackup("test")));
    await resetEmulators();
    await restoreBackup(file);
    expect(await publicGallery("skincare")).toHaveLength(1);
    expect(Buffer.from((await readSiteMediaFile(`${m.id}__antes`))!.bytes)).toEqual(Buffer.from(JPG));
  });
});
