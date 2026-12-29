import { describe, expect, it } from "vitest";
import {
  DEFAULT_GIFT_TEMPLATE,
  coverCrop,
  giftCardDisplayStatus,
  giftCardInputSchema,
  isGiftCode,
  makeGiftCode,
  templateFileIds,
  withTemplateDefaults,
} from "./giftCards";

describe("gift cards", () => {
  it("genera códigos legibles y válidos", () => {
    let i = 0;
    const code = makeGiftCode(() => i++ % 7);
    expect(isGiftCode(code)).toBe(true);
    expect(code).toMatch(/^TM-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(isGiftCode("TM-0OIL-SSSS")).toBe(false);
  });

  it("una tarjeta activa con fecha pasada figura como vencida", () => {
    expect(giftCardDisplayStatus({ status: "active", expiresOn: "2027-01-10" }, "2027-01-11")).toBe("expired");
    expect(giftCardDisplayStatus({ status: "active", expiresOn: "2027-01-11" }, "2027-01-11")).toBe("active");
    expect(giftCardDisplayStatus({ status: "redeemed", expiresOn: "2027-01-01" }, "2027-02-01")).toBe("redeemed");
  });

  it("completa la plantilla guardada con los valores por defecto", () => {
    expect(withTemplateDefaults(undefined)).toEqual(DEFAULT_GIFT_TEMPLATE);
    const t = withTemplateDefaults({ overlayOpacity: 30, seal: { corner: "bl" } });
    expect(t.overlayOpacity).toBe(30);
    expect(t.seal).toEqual({ ...DEFAULT_GIFT_TEMPLATE.seal, corner: "bl" });
    // Un valor inválido no rompe: vuelve al diseño original.
    expect(withTemplateDefaults({ overlayOpacity: 400 })).toEqual(DEFAULT_GIFT_TEMPLATE);
    expect(templateFileIds({ ...t, photo: { fileId: "a", width: 10, height: 10, focusX: 50, focusY: 50, zoom: 1 } })).toEqual(["a"]);
  });

  it("recorta la foto en el punto de encuadre sin salirse", () => {
    const box = { width: 1600, height: 1000 };
    // Foto vertical: se usa todo el ancho y se elige la franja según el foco.
    const top = coverCrop({ width: 1000, height: 2000 }, box, { x: 50, y: 0 }, 1);
    expect(top).toEqual({ left: 0, top: 0, width: 1000, height: 625 });
    const bottom = coverCrop({ width: 1000, height: 2000 }, box, { x: 50, y: 100 }, 1);
    expect(bottom.top + bottom.height).toBe(2000);
    // Con zoom 2 se ve la mitad.
    const z = coverCrop({ width: 3200, height: 2000 }, box, { x: 50, y: 50 }, 2);
    expect(z).toEqual({ left: 800, top: 500, width: 1600, height: 1000 });
  });

  it("valida los datos de cada tarjeta", () => {
    const ok = giftCardInputSchema.safeParse({ to: "Sofi", from: "Mamá", message: "", item: "Limpieza", expiresOn: "2027-04-01" });
    expect(ok.success).toBe(true);
    const long = giftCardInputSchema.safeParse({ to: "Sofi", from: "Mamá", message: "x".repeat(141), item: "Limpieza", expiresOn: "2027-04-01" });
    expect(long.success).toBe(false);
  });
});
