import "server-only";
import { newOpenSlot } from "@/lib/domain/slots";
import type { Modality, Slot } from "@/lib/domain/types";
import { cols, revive } from "./db";
import { UserError } from "./errors";
import { db } from "./firebase";
import { createSlot } from "./flows/schedule";
import { slotRef } from "./repo/bookings";

// Registro de los últimos cambios de la agenda hechos desde el panel (publicar, copiar
// semana, cerrar día o semana, agregar, editar o borrar un horario), para poder
// deshacerlos. Deshacer nunca toca un horario que ya tiene una reserva.

export type ScheduleChangeKind = "generate" | "copyWeek" | "closeDay" | "closeWeek" | "createSlot" | "updateSlot" | "deleteSlot";
type SlotSnapshot = { date: string; time: string; durationMin: number; modality: Modality };

export type ScheduleChange = {
  id: string;
  at: Date;
  kind: ScheduleChangeKind;
  summary: string;
  /** Ids de los horarios que se crearon. */
  created: string[];
  /** Horarios libres que se borraron (para volver a crearlos). */
  removed: SlotSnapshot[];
  undoneAt: Date | null;
};

export type UndoResult = { deleted: number; restored: number; keptBooked: number; notRestored: number };

/** Cuánto tiempo se puede deshacer un cambio. */
const UNDO_DAYS = 14;

const snap = (s: Slot): SlotSnapshot => ({ date: s.date, time: s.time, durationMin: s.durationMin, modality: s.modality });

/** Guarda un cambio (si cambió algo) y devuelve su id. */
export async function recordScheduleChange(
  kind: ScheduleChangeKind,
  summary: string,
  change: { created?: string[]; removed?: Slot[] },
  now = new Date(),
): Promise<string | null> {
  const created = change.created ?? [];
  const removed = (change.removed ?? []).map(snap);
  if (!created.length && !removed.length) return null;
  const ref = cols.scheduleChanges().doc();
  await ref.set({ at: now, kind, summary, created, removed, undoneAt: null });
  return ref.id;
}

export async function listScheduleChanges(limit = 12, now = new Date()): Promise<ScheduleChange[]> {
  const since = new Date(now.getTime() - UNDO_DAYS * 86_400_000);
  const s = await cols.scheduleChanges().where("at", ">=", since).orderBy("at", "desc").limit(limit).get();
  return s.docs.map((d) => ({ ...revive<Omit<ScheduleChange, "id">>(d.data()), id: d.id }));
}

/**
 * Deshace un cambio: borra los horarios que creó (si siguen libres) y vuelve a crear los
 * que borró (si son a futuro y no se superponen con otro).
 */
export async function undoScheduleChange(id: string, now = new Date()): Promise<UndoResult> {
  const ref = cols.scheduleChanges().doc(id);
  const doc = await ref.get();
  if (!doc.exists) throw new UserError("Ese cambio ya no está en el registro.");
  const change = revive<Omit<ScheduleChange, "id">>(doc.data());
  if (change.undoneAt) throw new UserError("Ese cambio ya se deshizo.");
  if (change.at.getTime() < now.getTime() - UNDO_DAYS * 86_400_000) throw new UserError(`Solo se pueden deshacer cambios de los últimos ${UNDO_DAYS} días.`);
  // Se marca primero, así dos toques seguidos no lo deshacen dos veces.
  const claimed = await db().runTransaction(async (tx) => {
    const cur = await tx.get(ref);
    if (cur.get("undoneAt")) return false;
    tx.update(ref, { undoneAt: now });
    return true;
  });
  if (!claimed) throw new UserError("Ese cambio ya se deshizo.");

  const result: UndoResult = { deleted: 0, restored: 0, keptBooked: 0, notRestored: 0 };
  for (const slotId of change.created) {
    const r = await db().runTransaction(async (tx) => {
      const s = await tx.get(slotRef(slotId));
      if (!s.exists) return "gone" as const;
      if (s.get("status") !== "open") return "booked" as const;
      tx.delete(slotRef(slotId));
      return "deleted" as const;
    });
    if (r === "deleted") result.deleted++;
    if (r === "booked") result.keptBooked++;
  }
  for (const s of change.removed) {
    // Un horario que ya pasó no se vuelve a crear.
    if (newOpenSlot(s).startAt.getTime() <= now.getTime()) {
      result.notRestored++;
      continue;
    }
    try {
      await createSlot(s);
      result.restored++;
    } catch (e) {
      if (!(e instanceof UserError)) throw e;
      result.notRestored++;
    }
  }
  return result;
}
