import { describe, expect, it } from "vitest";
import { cleanAnalyticsEvent } from "./SiteAnalytics";

// Token inventado (no es un secreto): solo tiene la forma de los links de reserva.
const token = "token-de-prueba-no-es-real-0000000000000";
const ev = (url: string) => ({ type: "pageview" as const, url });

describe("estadísticas de visitas", () => {
  it("no mide el panel", () => {
    expect(cleanAnalyticsEvent(ev("https://x.app/panel/pacientes"))).toBeNull();
  });
  it("oculta el token de los links personales", () => {
    expect(cleanAnalyticsEvent(ev(`https://x.app/turnos/pago/${token}`))?.url).toBe("https://x.app/turnos/pago/[token]");
    expect(cleanAnalyticsEvent(ev(`https://x.app/turnos/gestionar/${token}/calendario.ics`))?.url).toBe("https://x.app/turnos/gestionar/[token]/calendario.ics");
  });
  it("deja igual las páginas públicas, sin parámetros", () => {
    expect(cleanAnalyticsEvent(ev("https://x.app/turnos/estetica?utm_source=ig"))?.url).toBe("https://x.app/turnos/estetica");
  });
});
