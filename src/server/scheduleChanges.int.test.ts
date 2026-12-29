import { beforeEach, describe, expect, it } from "vitest";
import { addDaysStr, arDateStr, mondayOf } from "@/lib/domain/time";
import { closeDay, closeWeek, createSlot, generateRange } from "./flows/schedule";
import { cols } from "./db";
import { listSlotsBetween, slotRef } from "./repo/bookings";
import { listScheduleChanges, recordScheduleChange, undoScheduleChange } from "./scheduleChanges";
import { setupTenant } from "./test-helpers";

// Una semana entera bien a futuro, sin horarios del seed.
const monday = addDaysStr(mondayOf(arDateStr(new Date())), 28);
const sunday = addDaysStr(monday, 6);

beforeEach(async () => {
  await setupTenant();
  for (const s of await listSlotsBetween(monday, sunday)) await slotRef(s.id).delete();
});

describe("deshacer cambios de la agenda", () => {
  it("deshace una publicación sin tocar los horarios ya reservados", async () => {
    const r = await generateRange(monday, sunday);
    expect(r.toCreate.length).toBeGreaterThan(2);
    const id = await recordScheduleChange("generate", "Publicaste", { created: r.toCreate.map((s) => s.id) });
    // Una paciente reservó uno mientras tanto.
    await slotRef(r.toCreate[0].id).update({ status: "booked", bookingId: "b1" });

    const res = await undoScheduleChange(id!);
    expect(res).toEqual({ deleted: r.toCreate.length - 1, restored: 0, keptBooked: 1, notRestored: 0 });
    expect((await listSlotsBetween(monday, sunday)).map((s) => s.id)).toEqual([r.toCreate[0].id]);
    await expect(undoScheduleChange(id!)).rejects.toThrow(/ya se deshizo/);
    expect((await listScheduleChanges())[0]).toMatchObject({ id, kind: "generate", undoneAt: expect.any(Date) });
  });

  it("vaciar la semana y cerrar un día se deshacen volviendo a crear los horarios", async () => {
    await createSlot({ date: monday, time: "10:00", durationMin: 60, modality: "in_person" });
    await createSlot({ date: addDaysStr(monday, 2), time: "15:00", durationMin: 90, modality: "virtual" });
    const week = await closeWeek(addDaysStr(monday, 3));
    expect(week.deleted).toBe(2);
    const id = await recordScheduleChange("closeWeek", "Vaciaste", { removed: week.deletedSlots });
    expect(await listSlotsBetween(monday, sunday)).toEqual([]);
    expect(await undoScheduleChange(id!)).toMatchObject({ restored: 2, notRestored: 0 });
    const back = await listSlotsBetween(monday, sunday);
    expect(back.map((s) => [s.date, s.time, s.durationMin, s.modality])).toEqual([
      [monday, "10:00", 60, "in_person"],
      [addDaysStr(monday, 2), "15:00", 90, "virtual"],
    ]);

    const day = await closeDay(monday);
    const id2 = await recordScheduleChange("closeDay", "Cerraste", { removed: day.deletedSlots });
    // Mientras tanto se cargó otro horario que se superpone: ese no se recrea.
    await createSlot({ date: monday, time: "10:30", durationMin: 60, modality: "in_person" });
    expect(await undoScheduleChange(id2!)).toMatchObject({ restored: 0, notRestored: 1 });
  });

  it("no registra cambios vacíos", async () => {
    expect(await recordScheduleChange("generate", "nada", { created: [] })).toBeNull();
    expect((await cols.scheduleChanges().get()).size).toBe(0);
  });
});
