import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { validateServiceImage } from "@/lib/domain/serviceImage";
import {
  BEFORE_SUFFIX,
  DEFAULT_GALLERY_SETTINGS,
  MAX_MEDIA_CAPTION,
  MAX_MEDIA_TITLE,
  SITE_MEDIA_LIMITS,
  avatarUrl,
  type GalleryKind,
  type GallerySettings,
  type ToggleKind,
  type SiteMedia,
  type SiteMediaKind,
} from "@/lib/domain/siteMedia";
import { cols, fromSnap } from "./db";
import { UserError } from "./errors";
import { db } from "./firebase";

// Fotos del sitio (retrato, estudio, galerías de skincare y makeup). Los datos de cada
// foto van en siteMedia y los bytes en siteMediaFiles: así listar no descarga imágenes.

export async function listSiteMedia(kind?: SiteMediaKind): Promise<SiteMedia[]> {
  const snap = kind ? await cols.siteMedia().where("kind", "==", kind).get() : await cols.siteMedia().get();
  return snap.docs.map((d) => fromSnap<SiteMedia>(d)!).sort((a, b) => a.order - b.order || a.version - b.version);
}

async function getSiteMedia(id: string): Promise<SiteMedia> {
  const m = fromSnap<SiteMedia>(await cols.siteMedia().doc(id).get());
  if (!m) throw new UserError("No encontramos la foto.");
  return m;
}

function cleanText(v: string | undefined, max: number): string | undefined {
  const t = (v ?? "").replace(/\r\n/g, "\n").trim().slice(0, max);
  return t || undefined;
}

function validate(bytes: Uint8Array): string {
  const v = validateServiceImage(bytes);
  if (!v.ok) throw new UserError(v.error);
  return v.contentType;
}

export async function addSiteMedia(
  kind: SiteMediaKind,
  bytes: Uint8Array,
  meta: { alt: string; width?: number; height?: number; title?: string; caption?: string },
  now = new Date(),
): Promise<SiteMedia> {
  const contentType = validate(bytes);
  const existing = await listSiteMedia(kind);
  // El retrato y la foto de «Quién soy» son una sola: subir otra la reemplaza.
  if (SITE_MEDIA_LIMITS[kind] === 1) for (const m of existing) await deleteSiteMedia(m.id);
  else if (existing.length >= SITE_MEDIA_LIMITS[kind]) {
    throw new UserError(`Llegaste al máximo de ${SITE_MEDIA_LIMITS[kind]} fotos en esta sección. Borrá alguna para subir otra.`);
  }
  const ref = cols.siteMedia().doc();
  const title = cleanText(meta.title, MAX_MEDIA_TITLE);
  const caption = cleanText(meta.caption, MAX_MEDIA_CAPTION);
  const media: SiteMedia = {
    id: ref.id,
    kind,
    alt: meta.alt.trim().slice(0, 160),
    order: kind === "portrait" ? 0 : (existing.at(-1)?.order ?? 0) + 10,
    version: now.getTime(),
    ...(meta.width && meta.height ? { width: Math.round(meta.width), height: Math.round(meta.height) } : {}),
    ...(title ? { title } : {}),
    ...(caption ? { caption } : {}),
  };
  const { id: _omit, ...data } = media;
  void _omit;
  const batch = db().batch();
  batch.set(ref, data);
  batch.set(cols.siteMediaFiles().doc(ref.id), { data: Buffer.from(bytes), contentType, size: bytes.length, updatedAt: now });
  await batch.commit();
  return media;
}

/** Agrega o reemplaza la foto de «antes» de una foto de galería. */
export async function setSiteMediaBefore(id: string, bytes: Uint8Array, now = new Date()): Promise<number> {
  const contentType = validate(bytes);
  const m = await getSiteMedia(id);
  if (m.kind !== "skincare" && m.kind !== "makeup") throw new UserError("Solo las fotos de la galería pueden tener «antes».");
  const version = now.getTime();
  const batch = db().batch();
  batch.set(cols.siteMediaFiles().doc(id + BEFORE_SUFFIX), { data: Buffer.from(bytes), contentType, size: bytes.length, updatedAt: now });
  batch.update(cols.siteMedia().doc(id), { beforeVersion: version });
  await batch.commit();
  return version;
}

export async function removeSiteMediaBefore(id: string): Promise<void> {
  await getSiteMedia(id);
  const batch = db().batch();
  batch.delete(cols.siteMediaFiles().doc(id + BEFORE_SUFFIX));
  batch.update(cols.siteMedia().doc(id), { beforeVersion: FieldValue.delete() });
  await batch.commit();
}

/** Título y texto de una foto de galería (vacíos = sin info). */
export async function updateSiteMediaInfo(id: string, info: { title?: string; caption?: string }): Promise<void> {
  await getSiteMedia(id);
  const title = cleanText(info.title, MAX_MEDIA_TITLE);
  const caption = cleanText(info.caption, MAX_MEDIA_CAPTION);
  await cols.siteMedia().doc(id).update({ title: title ?? FieldValue.delete(), caption: caption ?? FieldValue.delete() });
}

/** Mueve una foto un lugar antes o después dentro de su sección. */
export async function moveSiteMedia(id: string, dir: -1 | 1): Promise<void> {
  const m = await getSiteMedia(id);
  const list = await listSiteMedia(m.kind);
  const i = list.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  // Renumera toda la sección para que no haya órdenes repetidos.
  const ordered = [...list];
  [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  const batch = db().batch();
  ordered.forEach((x, k) => batch.update(cols.siteMedia().doc(x.id), { order: (k + 1) * 10 }));
  await batch.commit();
}

export async function deleteSiteMedia(id: string): Promise<void> {
  const batch = db().batch();
  batch.delete(cols.siteMedia().doc(id));
  batch.delete(cols.siteMediaFiles().doc(id));
  batch.delete(cols.siteMediaFiles().doc(id + BEFORE_SUFFIX));
  await batch.commit();
}

export async function readSiteMediaFile(id: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  const snap = await cols.siteMediaFiles().doc(id).get();
  if (!snap.exists) return null;
  const raw = snap.get("data") as Buffer | { toUint8Array: () => Uint8Array };
  const bytes = Buffer.isBuffer(raw) ? raw : Buffer.from(raw.toUint8Array());
  return { bytes, contentType: String(snap.get("contentType")) };
}

export async function getGallerySettings(): Promise<GallerySettings> {
  const snap = await cols.siteSettings().doc("gallery").get();
  return { ...DEFAULT_GALLERY_SETTINGS, ...(snap.exists ? (snap.data() as Partial<GallerySettings>) : {}) };
}

export async function setGalleryEnabled(kind: ToggleKind, enabled: boolean): Promise<void> {
  await cols.siteSettings().doc("gallery").set({ [kind]: enabled }, { merge: true });
}

/** Galería pública: solo si está habilitada y tiene fotos. */
export async function publicGallery(kind: GalleryKind): Promise<SiteMedia[]> {
  const [settings, items] = await Promise.all([getGallerySettings(), listSiteMedia(kind)]);
  return settings[kind] ? items : [];
}

/** URL de la foto de «Quién soy» (la que subió Thalia o la que viene con la web), o nada si la apagó. */
export async function publicAvatarUrl(): Promise<string | undefined> {
  const [settings, items] = await Promise.all([getGallerySettings(), listSiteMedia("avatar")]);
  return avatarUrl(settings, items[0]);
}
