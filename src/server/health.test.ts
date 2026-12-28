import { afterEach, describe, expect, it, vi } from "vitest";
import { healthItems } from "./health";

const level = (items: ReturnType<typeof healthItems>, key: string) => items.find((i) => i.key === key)?.level;

describe("estado del sistema", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("marca lo que falta en producción sin mostrar claves", () => {
    for (const k of ["BASE_URL", "VERCEL_PROJECT_PRODUCTION_URL", "LINK_SECRET", "RESEND_API_KEY", "SMTP_USER", "SMTP_PASS", "CRON_SECRET", "FIRESTORE_EMULATOR_HOST"]) vi.stubEnv(k, "");
    const items = healthItems(null);
    expect(level(items, "url")).toBe("error");
    expect(level(items, "links")).toBe("error");
    expect(level(items, "email")).toBe("error");
    expect(level(items, "cron")).toBe("error");
  });

  it("todo configurado y la tarea programada al día", () => {
    vi.stubEnv("BASE_URL", "https://turnosthaliamareco.vercel.app");
    vi.stubEnv("LINK_SECRET", "secreto-super-largo");
    vi.stubEnv("RESEND_API_KEY", "re_123");
    vi.stubEnv("CRON_SECRET", "abc");
    const now = new Date("2027-01-10T12:00:00Z");
    const items = healthItems(new Date("2027-01-10T11:50:00Z"), now);
    expect(level(items, "url")).toBeUndefined();
    for (const k of ["links", "email", "cron"]) expect(level(items, k)).toBe("ok");
    expect(JSON.stringify(items)).not.toContain("secreto-super-largo");
    expect(JSON.stringify(items)).not.toContain("re_123");
    expect(level(healthItems(new Date("2027-01-10T09:00:00Z"), now), "cron")).toBe("warn");
  });
});
