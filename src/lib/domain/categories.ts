import { z } from "zod";
import { isDarkColor } from "./giftCards";

// Imágenes de las dos categorías de /turnos (las tarjetas «Tratamientos faciales» y
// «Maquillaje & peinado»). Se guardan en tenants/{id}.categories.{skincare|makeup}.
// Sin foto propia se usa la de fábrica.

export const CATEGORY_KEYS = ["skincare", "makeup"] as const;
export type CategoryKey = (typeof CATEGORY_KEYS)[number];

export const CATEGORY_ALT_MAX = 160;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido");

export const categoryLookSchema = z.object({
  image: z
    .object({
      fileId: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),
      width: z.number().int().positive().max(10000),
      height: z.number().int().positive().max(10000),
      focusX: z.number().min(0).max(100),
      focusY: z.number().min(0).max(100),
    })
    .nullable(),
  overlayColor: hex,
  overlayOpacity: z.number().int().min(0).max(90),
  alt: z.string().trim().max(CATEGORY_ALT_MAX),
});
export type CategoryLook = z.infer<typeof categoryLookSchema>;

/** Como se veían antes de poder editarlas (foto de fábrica a 50 % y 40 % de intensidad). */
export const DEFAULT_CATEGORY_LOOK: Record<CategoryKey, CategoryLook> = {
  skincare: { image: null, overlayColor: "#fcf8f7", overlayOpacity: 50, alt: "" },
  makeup: { image: null, overlayColor: "#302724", overlayOpacity: 60, alt: "" },
};

export const DEFAULT_CATEGORY_IMAGE: Record<CategoryKey, string> = {
  skincare: "/images/turnos/tratamientos-faciales.jpg",
  makeup: "/images/turnos/maquillaje-y-peinado.jpg",
};

export const CATEGORY_LABEL: Record<CategoryKey, string> = { skincare: "Tratamientos faciales", makeup: "Maquillaje & peinado" };

/** Lo guardado para una categoría, o el diseño de fábrica si falta o es inválido. */
export function categoryLook(stored: unknown, key: CategoryKey): CategoryLook {
  const raw = stored && typeof stored === "object" ? (stored as Record<string, unknown>)[key] : undefined;
  const p = categoryLookSchema.safeParse(raw && typeof raw === "object" ? { ...DEFAULT_CATEGORY_LOOK[key], ...raw } : undefined);
  return p.success ? p.data : DEFAULT_CATEGORY_LOOK[key];
}

/** URL pública de una foto de categoría (los archivos no cambian: sin ?v=). */
export const publicAssetUrl = (fileId: string) => `/api/archivos/${fileId}`;

/** Lo que necesita la tarjeta para dibujarse. */
export type CategoryDoorLook = { src: string; alt: string; position: string; overlayColor: string; overlayOpacity: number; dark: boolean };

export function doorLook(look: CategoryLook, key: CategoryKey): CategoryDoorLook {
  return {
    src: look.image ? publicAssetUrl(look.image.fileId) : DEFAULT_CATEGORY_IMAGE[key],
    alt: look.alt,
    position: look.image ? `${look.image.focusX}% ${look.image.focusY}%` : "50% 50%",
    overlayColor: look.overlayColor,
    overlayOpacity: look.overlayOpacity,
    dark: isDarkColor(look.overlayColor),
  };
}
