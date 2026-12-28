import "server-only";
import { FieldValue } from "firebase-admin/firestore";
import { validateServiceImage } from "@/lib/domain/serviceImage";
import { cols } from "./db";
import { db } from "./firebase";
import { UserError } from "./errors";

// Fotos de los servicios, guardadas en Firestore (un documento por servicio), igual
// que los comprobantes: funciona en el plan gratuito de Firebase, sin Storage.

export async function saveServiceImage(serviceId: string, bytes: Uint8Array, now = new Date()): Promise<number> {
  const v = validateServiceImage(bytes);
  if (!v.ok) throw new UserError(v.error);
  const serviceRef = cols.services().doc(serviceId);
  const version = now.getTime();
  await db().runTransaction(async (tx) => {
    const s = await tx.get(serviceRef);
    if (!s.exists) throw new UserError("No encontramos el servicio.");
    tx.set(cols.serviceImages().doc(serviceId), { data: Buffer.from(bytes), contentType: v.contentType, size: bytes.length, updatedAt: now });
    tx.update(serviceRef, { imageVersion: version });
  });
  return version;
}

export async function deleteServiceImage(serviceId: string): Promise<void> {
  await db().runTransaction(async (tx) => {
    tx.delete(cols.serviceImages().doc(serviceId));
    tx.update(cols.services().doc(serviceId), { imageVersion: FieldValue.delete() });
  });
}

export async function readServiceImage(serviceId: string): Promise<{ bytes: Buffer; contentType: string } | null> {
  const snap = await cols.serviceImages().doc(serviceId).get();
  if (!snap.exists) return null;
  const d = snap.data()!;
  const raw = d.data as Buffer | { toUint8Array?: () => Uint8Array };
  const bytes = Buffer.isBuffer(raw) ? raw : Buffer.from((raw as { toUint8Array: () => Uint8Array }).toUint8Array());
  return { bytes, contentType: String(d.contentType) };
}
