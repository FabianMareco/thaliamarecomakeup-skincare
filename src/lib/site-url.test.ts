import { afterEach, describe, expect, it, vi } from "vitest";
import { siteUrl } from "./site-url";

describe("siteUrl", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("usa BASE_URL si está configurada", () => {
    vi.stubEnv("BASE_URL", "https://ejemplo.com/");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "otro.vercel.app");
    expect(siteUrl()).toBe("https://ejemplo.com");
  });

  it("sin BASE_URL, en Vercel usa el dominio de producción y nunca localhost", () => {
    vi.stubEnv("BASE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "turnosthaliamareco.vercel.app");
    expect(siteUrl()).toBe("https://turnosthaliamareco.vercel.app");
  });

  it("en la compu, sin nada configurado, usa localhost", () => {
    vi.stubEnv("BASE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});
