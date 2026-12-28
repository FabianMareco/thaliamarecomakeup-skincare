// Fotos propias del sitio que Thalia sube desde el panel (nunca fotos de stock).

/** portrait: retrato de la portada · avatar: foto chiquita de «Quién soy» · studio: el estudio · skincare/makeup: galerías. */
export type SiteMediaKind = "portrait" | "avatar" | "studio" | "skincare" | "makeup";
export type GalleryKind = "skincare" | "makeup";

export const GALLERY_KINDS: GalleryKind[] = ["skincare", "makeup"];

export const SITE_MEDIA_LIMITS: Record<SiteMediaKind, number> = { portrait: 1, avatar: 1, studio: 6, skincare: 30, makeup: 30 };

export const SITE_MEDIA_LABELS: Record<SiteMediaKind, { title: string; hint: string }> = {
  portrait: { title: "Tu retrato", hint: "Aparece en la portada. Vertical, con buena luz, idealmente de 1600 px de alto o más." },
  avatar: {
    title: "Tu foto de «Quién soy»",
    hint: "Se muestra redonda junto a «Hola, soy Thalia», en la portada y en «Sobre mí». Ya tiene una foto tuya; si querés, subí otra de cara, tipo retrato.",
  },
  studio: { title: "El estudio", hint: "Fotos del espacio, la camilla, los productos o un tratamiento en curso. Aparecen en la portada. Hasta 6." },
  skincare: {
    title: "Resultados · Skincare",
    hint: "Resultados de tratamientos faciales. Cada foto puede llevar su foto de «antes», un título y un texto, o ir sola. Hasta 30.",
  },
  makeup: {
    title: "Trabajos · Makeup",
    hint: "Novias, quinceañeras, eventos y producciones. Cada foto puede llevar su «antes», un título y un texto, o ir sola. Hasta 30.",
  },
};

export const GALLERY_PUBLIC_TITLE: Record<GalleryKind, string> = { skincare: "Resultados", makeup: "Trabajos" };

export const MAX_MEDIA_TITLE = 80;
export const MAX_MEDIA_CAPTION = 400;

export type SiteMedia = {
  id: string;
  kind: SiteMediaKind;
  alt: string;
  order: number;
  version: number;
  width?: number;
  height?: number;
  /** Título opcional (galería). */
  title?: string;
  /** Texto opcional (galería). */
  caption?: string;
  /** Versión de la foto de «antes», si tiene. */
  beforeVersion?: number;
};

/** Secciones con foto que Thalia prende o apaga desde el panel: las galerías y su foto de «Quién soy». */
export type ToggleKind = GalleryKind | "avatar";

/** Qué se muestra en la web. Las galerías arrancan apagadas; la foto de «Quién soy», prendida. */
export type GallerySettings = Record<ToggleKind, boolean>;
export const DEFAULT_GALLERY_SETTINGS: GallerySettings = { skincare: false, makeup: false, avatar: true };

/** Foto de «Quién soy» que viene con la web, hasta que Thalia suba otra desde el panel. */
export const DEFAULT_AVATAR_URL = "/images/thalia-avatar.jpg";

/** URL de la foto de «Quién soy» para la web, o nada si Thalia la apagó. */
export function avatarUrl(settings: GallerySettings, uploaded?: SiteMedia): string | undefined {
  if (!settings.avatar) return undefined;
  return uploaded ? siteMediaUrl(uploaded) : DEFAULT_AVATAR_URL;
}

export function isSiteMediaKind(v: unknown): v is SiteMediaKind {
  return v === "portrait" || v === "avatar" || v === "studio" || v === "skincare" || v === "makeup";
}

export function isGalleryKind(v: unknown): v is GalleryKind {
  return v === "skincare" || v === "makeup";
}

export function isToggleKind(v: unknown): v is ToggleKind {
  return isGalleryKind(v) || v === "avatar";
}

/** Sufijo del archivo de la foto de «antes» (mismo id + sufijo). */
export const BEFORE_SUFFIX = "__antes";

export function siteMediaUrl(m: { id: string; version: number }): string {
  return `/api/media/${encodeURIComponent(m.id)}?v=${m.version}`;
}

export function siteMediaBeforeUrl(m: { id: string; beforeVersion?: number }): string | undefined {
  return m.beforeVersion ? `/api/media/${encodeURIComponent(m.id + BEFORE_SUFFIX)}?v=${m.beforeVersion}` : undefined;
}

/** Ítems listos para la tira pública de la galería. */
export function galleryItems(items: SiteMedia[], fallbackAlt: string) {
  return items.map((m) => ({
    id: m.id,
    src: siteMediaUrl(m),
    before: siteMediaBeforeUrl(m),
    title: m.title,
    caption: m.caption,
    alt: m.title || m.alt || fallbackAlt,
  }));
}
