import "server-only";
import sharp from "sharp";
import { validateServiceImage } from "@/lib/domain/serviceImage";
import { cols } from "./db";
import { UserError } from "./errors";
import { db } from "./firebase";

// Archivos de imagen de las plantillas editables (foto y sello de la gift card, fotos de
// las categorías). Igual que el resto de las fotos del sitio, se guardan en Firestore
// (ya achicadas en el navegador, menos de 900 KB), así funciona en el plan gratis.
//
// Los archivos no se modifican nunca: cambiar una foto crea otro archivo. Así una gift
// card ya emitida sigue mostrando la foto con la que se hizo.
//
// - scope "public": se sirve a cualquiera (categorías de la web).
// - scope "private": solo con sesión del panel (gift cards).
// - claimed=false: subido pero todavía sin guardar en una plantilla; se borra solo.

export type AssetScope = "public" | "private";
export type AssetInfo = { fileId: string; width: number; height: number };

const UNCLAIMED_TTL_MS = 6 * 60 * 60_000;

export async function saveAsset(bytes: Uint8Array, scope: AssetScope, now = new Date()): Promise<AssetInfo> {
  const v = validateServiceImage(bytes);
  if (!v.ok) throw new UserError(v.error);
  const meta = await sharp(bytes)
    .metadata()
    .catch(() => null);
  if (!meta?.width || !meta.height) throw new UserError("No pudimos leer la imagen. Probá con otra.");
  const ref = cols.assetFiles().doc();
  await ref.set({
    data: Buffer.from(bytes),
    contentType: v.contentType,
    size: bytes.length,
    width: meta.width,
    height: meta.height,
    scope,
    claimed: false,
    createdAt: now,
  });
  return { fileId: ref.id, width: meta.width, height: meta.height };
}

export async function readAsset(id: string): Promise<{ bytes: Buffer; contentType: string; scope: AssetScope } | null> {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) return null;
  const snap = await cols.assetFiles().doc(id).get();
  if (!snap.exists) return null;
  const raw = snap.get("data") as Buffer | { toUint8Array: () => Uint8Array };
  const bytes = Buffer.isBuffer(raw) ? raw : Buffer.from(raw.toUint8Array());
  return { bytes, contentType: String(snap.get("contentType")), scope: snap.get("scope") === "public" ? "public" : "private" };
}

/** Marca archivos como en uso (los referencia una plantilla guardada o una gift card). */
export async function claimAssets(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const batch = db().batch();
  for (const id of new Set(ids)) batch.set(cols.assetFiles().doc(id), { claimed: true }, { merge: true });
  await batch.commit();
}

/** Comprueba que los archivos existan y sean del scope esperado. */
export async function assertAssets(ids: string[], scope: AssetScope): Promise<void> {
  for (const id of new Set(ids)) {
    const snap = await cols.assetFiles().doc(id).get();
    if (!snap.exists || snap.get("scope") !== scope) throw new UserError("Una de las fotos ya no está. Volvé a subirla.");
  }
}

export async function deleteAssets(ids: string[]): Promise<void> {
  if (!ids.length) return;
  const batch = db().batch();
  for (const id of new Set(ids)) batch.delete(cols.assetFiles().doc(id));
  await batch.commit();
}

/** Borra los archivos subidos hace rato que nunca se guardaron en una plantilla. */
export async function purgeUnclaimedAssets(now = new Date()): Promise<number> {
  // Un solo filtro (sin índice compuesto) y sin traer los bytes de las fotos.
  const snap = await cols.assetFiles().where("claimed", "==", false).select("createdAt").limit(200).get();
  const cutoff = now.getTime() - UNCLAIMED_TTL_MS;
  const old = snap.docs.filter((d) => {
    const at = d.get("createdAt") as { toDate?: () => Date } | Date | undefined;
    const t = at instanceof Date ? at.getTime() : at?.toDate?.().getTime();
    return t !== undefined && t <= cutoff;
  });
  if (!old.length) return 0;
  const batch = db().batch();
  for (const d of old) batch.delete(d.ref);
  await batch.commit();
  return old.length;
}
