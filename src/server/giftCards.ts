import "server-only";
import { randomInt } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import {
  DEFAULT_GIFT_TEMPLATE,
  giftCardInputSchema,
  giftTemplateSchema,
  makeGiftCode,
  templateFileIds,
  withTemplateDefaults,
  type GiftCard,
  type GiftCardInput,
  type GiftCardStatus,
  type GiftTemplate,
} from "@/lib/domain/giftCards";
import { arDateStr } from "@/lib/domain/time";
import { assertAssets, claimAssets, deleteAssets } from "./assets";
import { cols, revive, tenantRef } from "./db";
import { UserError } from "./errors";

// Plantilla de la gift card (tenants/{id}.giftCardTemplate) y tarjetas emitidas
// (colección giftCards). Thalía carga cada tarjeta a mano después de cerrar la venta
// por WhatsApp; la web pública no cambia.

export async function loadGiftTemplate(): Promise<GiftTemplate> {
  const snap = await tenantRef().get();
  return withTemplateDefaults(snap.get("giftCardTemplate"));
}

/** Archivos que ya no usa la plantilla ni ninguna tarjeta: se pueden borrar. */
async function unusedFiles(ids: string[], keep: GiftTemplate): Promise<string[]> {
  const inUse = new Set(templateFileIds(keep));
  const out: string[] = [];
  for (const id of ids) {
    if (inUse.has(id)) continue;
    const [byPhoto, bySeal] = await Promise.all([
      cols.giftCards().where("template.photo.fileId", "==", id).limit(1).get(),
      cols.giftCards().where("template.seal.custom.fileId", "==", id).limit(1).get(),
    ]);
    if (byPhoto.empty && bySeal.empty) out.push(id);
  }
  return out;
}

export async function saveGiftTemplate(raw: unknown): Promise<GiftTemplate> {
  const p = giftTemplateSchema.safeParse(raw);
  if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Revisá los datos de la plantilla.");
  const t = p.data;
  const before = await loadGiftTemplate();
  await assertAssets(templateFileIds(t), "private");
  await claimAssets(templateFileIds(t));
  await tenantRef().set({ giftCardTemplate: t }, { mergeFields: ["giftCardTemplate"] });
  await deleteAssets(await unusedFiles(templateFileIds(before), t));
  return t;
}

export async function resetGiftTemplate(): Promise<GiftTemplate> {
  return saveGiftTemplate(DEFAULT_GIFT_TEMPLATE);
}

function fromDoc(id: string, data: unknown): GiftCard {
  const d = revive<Omit<GiftCard, "id">>(data);
  return { ...d, id, template: withTemplateDefaults(d.template) };
}

export async function getGiftCard(id: string): Promise<GiftCard> {
  const snap = await cols.giftCards().doc(id).get();
  if (!snap.exists) throw new UserError("No encontramos esa gift card.");
  return fromDoc(snap.id, snap.data());
}

export async function listGiftCards(limit = 200): Promise<GiftCard[]> {
  const snap = await cols.giftCards().orderBy("createdAt", "desc").limit(limit).get();
  return snap.docs.map((d) => fromDoc(d.id, d.data()));
}

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 8; i++) {
    const code = makeGiftCode((n) => randomInt(n));
    const dup = await cols.giftCards().where("code", "==", code).limit(1).get();
    if (dup.empty) return code;
  }
  throw new Error("No se pudo generar un código único");
}

/** Emite una tarjeta con una copia de la plantilla actual. */
export async function createGiftCard(raw: GiftCardInput, now = new Date()): Promise<GiftCard> {
  const p = giftCardInputSchema.safeParse(raw);
  if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Revisá los datos de la gift card.");
  if (p.data.expiresOn < arDateStr(now)) throw new UserError("La fecha de vencimiento ya pasó.");
  const template = await loadGiftTemplate();
  const code = await uniqueCode();
  const ref = cols.giftCards().doc();
  const card = { ...p.data, code, status: "active" as const, createdAt: now, template };
  await ref.set(card);
  return { ...card, id: ref.id };
}

export async function setGiftCardStatus(id: string, status: GiftCardStatus, now = new Date()): Promise<void> {
  const ref = cols.giftCards().doc(id);
  const snap = await ref.get();
  if (!snap.exists) throw new UserError("No encontramos esa gift card.");
  await ref.update({ status, redeemedAt: status === "redeemed" ? now : FieldValue.delete() });
}

/** Borra una tarjeta (por ejemplo, cargada por error) y los archivos que solo usaba ella. */
export async function deleteGiftCard(id: string): Promise<void> {
  const card = await getGiftCard(id);
  await cols.giftCards().doc(id).delete();
  await deleteAssets(await unusedFiles(templateFileIds(card.template), await loadGiftTemplate()));
}
