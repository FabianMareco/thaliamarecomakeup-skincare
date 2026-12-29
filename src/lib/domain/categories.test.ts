import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORY_LOOK, categoryLook, doorLook } from "./categories";

describe("imágenes de categorías", () => {
  it("sin datos usa la foto y los colores de fábrica", () => {
    expect(categoryLook(undefined, "skincare")).toEqual(DEFAULT_CATEGORY_LOOK.skincare);
    const d = doorLook(categoryLook({}, "makeup"), "makeup");
    expect(d).toMatchObject({ src: "/images/turnos/maquillaje-y-peinado.jpg", position: "50% 50%", dark: true });
    expect(doorLook(categoryLook(undefined, "skincare"), "skincare").dark).toBe(false);
  });

  it("usa la foto propia con su encuadre y vuelve a fábrica si lo guardado es inválido", () => {
    const stored = { skincare: { image: { fileId: "abc", width: 10, height: 10, focusX: 20, focusY: 70 }, overlayOpacity: 30 } };
    const look = categoryLook(stored, "skincare");
    expect(look.overlayOpacity).toBe(30);
    expect(doorLook(look, "skincare")).toMatchObject({ src: "/api/archivos/abc", position: "20% 70%" });
    expect(categoryLook({ skincare: { overlayOpacity: 300 } }, "skincare")).toEqual(DEFAULT_CATEGORY_LOOK.skincare);
  });
});
