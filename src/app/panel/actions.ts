"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { validateTemplate } from "@/lib/domain/slots";
import { isValidTimeStr } from "@/lib/domain/time";
import { WEEKDAYS, type Service, type Tenant } from "@/lib/domain/types";
import type { AcceptMakeupInput, AdminBookingInput, PricingInput } from "@/lib/schemas";
import { assertAdmin, createSession, destroySession } from "@/server/auth";
import { toResult, UserError, type ActionResult } from "@/server/errors";
import {
  adminCancel,
  adminReschedule,
  approveReceipt,
  approveSameDay,
  confirmDepositManually,
  markAttendance,
  markRefunded,
  markRefundPending,
  registerBalance,
  rejectBooking,
  requestResubmit,
  resendNotice,
  saveInternalNotes,
  updateBookingPricing,
  type ResendKind,
} from "@/server/flows/admin";
import { acceptMakeup, type OverlapWarning } from "@/server/flows/makeup";
import { isToggleKind, MAX_MEDIA_CAPTION, MAX_MEDIA_TITLE } from "@/lib/domain/siteMedia";
import { moveSiteMedia, setGalleryEnabled, updateSiteMediaInfo } from "@/server/siteMedia";
import { addGoogleReview, deleteReview, importGoogleReviews, setGoogleReviewsUrl, setReviewStatus } from "@/server/reviews";
import type { GoogleReviewInput } from "@/lib/domain/reviews";
import { createAdminBooking } from "@/server/flows/manualBooking";
import { updatePatient, type PatientInput } from "@/server/flows/patients";
import { closeDay, closeWeek, copyPreviousWeek, createSlot, deleteSlot, generateRange, saveWeeklyTemplate, updateSlot } from "@/server/flows/schedule";
import { recordScheduleChange, undoScheduleChange } from "@/server/scheduleChanges";
import { availabilityFor, type AvailabilityDay } from "@/server/flows/skincare";
import { addDaysStr, arDateStr, mondayOf } from "@/lib/domain/time";
import { searchPatients } from "@/server/panel";
import { getBooking, getSlot } from "@/server/repo/bookings";
import { getService, newServiceId, saveService } from "@/server/repo/services";
import { loadTenant, updateTenant } from "@/server/repo/tenant";
import { createGiftCard, deleteGiftCard, resetGiftTemplate, saveGiftTemplate, setGiftCardStatus } from "@/server/giftCards";
import type { GiftCardInput, GiftCardStatus } from "@/lib/domain/giftCards";
import { resetCategoryLook, saveCategoryLook } from "@/server/categories";
import type { CategoryKey } from "@/lib/domain/categories";

// Acciones del panel. Todas verifican la sesión de administradora.

async function admin<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  const r = await toResult(async () => {
    await assertAdmin();
    return fn();
  });
  if (r.ok) refresh();
  return r;
}

const id = (v: unknown) => {
  if (typeof v !== "string" || !/^[A-Za-z0-9_-]{1,150}$/.test(v)) throw new UserError("Identificador inválido");
  return v;
};

// ---- Sesión ----

export async function loginAction(idToken: string): Promise<ActionResult> {
  return toResult(async () => {
    await createSession(String(idToken));
    return undefined;
  });
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/panel/login");
}

// ---- Reservas ----

export const approveReceiptAction = async (bookingId: string) => admin(async () => void (await approveReceipt(id(bookingId))));
export const resubmitAction = async (bookingId: string, reason: string) =>
  admin(async () => void (await requestResubmit(id(bookingId), String(reason))));
export const rejectAction = async (bookingId: string, reason: string) =>
  admin(async () => void (await rejectBooking(id(bookingId), String(reason ?? ""))));
export const approveSameDayAction = async (bookingId: string) => admin(async () => void (await approveSameDay(id(bookingId))));

export async function acceptMakeupAction(
  bookingId: string,
  input: AcceptMakeupInput,
): Promise<ActionResult<{ accepted: boolean; warnings: OverlapWarning[] }>> {
  return admin(async () => {
    const r = await acceptMakeup(id(bookingId), input);
    return r.accepted ? { accepted: true, warnings: [] } : { accepted: false, warnings: r.warnings };
  });
}

export async function confirmManualAction(bookingId: string, form: FormData): Promise<ActionResult> {
  return admin(async () => {
    const file = form.get("file");
    const bytes = file instanceof Blob && file.size > 0 ? new Uint8Array(await file.arrayBuffer()) : undefined;
    await confirmDepositManually(id(bookingId), { payerName: String(form.get("payerName") ?? ""), file: bytes });
    return undefined;
  });
}

export async function rescheduleOptionsAction(bookingId: string): Promise<ActionResult<{ days: AvailabilityDay[]; today: string }>> {
  return toResult(async () => {
    await assertAdmin();
    const b = await getBooking(id(bookingId));
    if (!b || b.line !== "skincare") throw new UserError("Solo se pueden reprogramar turnos de skincare.");
    const now = new Date();
    const days = await availabilityFor({ durationMin: b.service.durationMin, modality: b.modality ?? "in_person" }, now, 365, b.slotId);
    return { days, today: arDateStr(now) };
  });
}

export const rescheduleAction = async (bookingId: string, slotId: string) =>
  admin(async () => void (await adminReschedule(id(bookingId), id(slotId))));
export const cancelAction = async (bookingId: string, refund: boolean, destination?: string) =>
  admin(async () => void (await adminCancel(id(bookingId), { refund: !!refund, destination: destination ? String(destination) : undefined })));
export const refundPendingAction = async (bookingId: string, destination: string) =>
  admin(async () => void (await markRefundPending(id(bookingId), String(destination))));
export const markRefundedAction = async (bookingId: string) => admin(async () => void (await markRefunded(id(bookingId))));
export const attendanceAction = async (bookingId: string, attended: boolean) =>
  admin(async () => void (await markAttendance(id(bookingId), !!attended)));
export const balanceAction = async (bookingId: string, method: string) =>
  admin(async () => void (await registerBalance(id(bookingId), String(method ?? ""))));
export async function resendAction(bookingId: string, kind: ResendKind): Promise<ActionResult<{ message: string }>> {
  return admin(async () => {
    if (!["reminder", "payment_link", "confirmation"].includes(kind)) throw new UserError("Aviso inválido");
    const { channels } = await resendNotice(id(bookingId), kind);
    if (channels.length === 0) {
      throw new UserError("No se pudo enviar automáticamente (la paciente no tiene email o el email no está configurado). Mandalo con el botón de WhatsApp.");
    }
    return { message: `Enviado por ${channels.join(" y ")}.` };
  });
}

export const pricingAction = async (bookingId: string, input: PricingInput) =>
  admin(async () => void (await updateBookingPricing(id(bookingId), input)));
export const notesAction = async (bookingId: string, notes: string) =>
  admin(async () => void (await saveInternalNotes(id(bookingId), String(notes ?? ""))));

export async function adminBookingAction(input: AdminBookingInput): Promise<ActionResult<{ bookingId: string; status: string }>> {
  return admin(async () => {
    const b = await createAdminBooking(input);
    return { bookingId: b.id, status: b.status };
  });
}

export type PatientSuggestion = { phone: string; name: string; email: string; bookingsCount: number; noShowCount: number };

export async function searchPatientsAction(q: string): Promise<ActionResult<PatientSuggestion[]>> {
  return toResult(async () => {
    await assertAdmin();
    const list = await searchPatients(String(q ?? "").slice(0, 80));
    return list.map((c) => ({ phone: c.phone, name: c.name, email: c.email, bookingsCount: c.bookingsCount, noShowCount: c.noShowCount }));
  });
}

export async function updatePatientAction(clientId: string, input: PatientInput): Promise<ActionResult<{ id: string }>> {
  return admin(async () => {
    if (typeof clientId !== "string" || !/^\+\d{8,15}$/.test(clientId)) throw new UserError("Paciente inválida");
    const c = await updatePatient(clientId, { name: String(input?.name ?? ""), phone: String(input?.phone ?? ""), email: String(input?.email ?? "") });
    return { id: c.id };
  });
}

// ---- Horarios ----

const slotInput = z.object({
  date: z.string(),
  time: z.string(),
  durationMin: z.coerce.number().int(),
  modality: z.enum(["in_person", "virtual"]),
});

const fmtDay = (date: string) => `${Number(date.slice(8))}/${Number(date.slice(5, 7))}`;
const range = (from: string, to: string) => (from === to ? `el ${fmtDay(from)}` : `del ${fmtDay(from)} al ${fmtDay(to)}`);

export const createSlotAction = async (input: z.input<typeof slotInput>) =>
  admin(async () => {
    const slot = await createSlot(slotInput.parse(input));
    await recordScheduleChange("createSlot", `Agregaste el horario del ${fmtDay(slot.date)} a las ${slot.time}`, { created: [slot.id] });
  });
export const updateSlotAction = async (slotId: string, input: Omit<z.input<typeof slotInput>, "date">) =>
  admin(async () => {
    const before = await getSlot(id(slotId));
    const next = await updateSlot(id(slotId), slotInput.omit({ date: true }).parse(input));
    if (before) await recordScheduleChange("updateSlot", `Editaste el horario del ${fmtDay(before.date)} de las ${before.time}`, { created: [next.id], removed: [before] });
  });
export const deleteSlotAction = async (slotId: string) =>
  admin(async () => {
    const before = await getSlot(id(slotId));
    await deleteSlot(id(slotId));
    if (before) await recordScheduleChange("deleteSlot", `Borraste el horario del ${fmtDay(before.date)} a las ${before.time}`, { removed: [before] });
  });
export const closeDayAction = async (date: string) =>
  admin(async () => {
    const r = await closeDay(String(date));
    const changeId = await recordScheduleChange("closeDay", `Cerraste el día ${fmtDay(String(date))} (${r.deleted} horarios libres)`, { removed: r.deletedSlots });
    return { deleted: r.deleted, kept: r.kept, changeId };
  });
export const closeWeekAction = async (date: string) =>
  admin(async () => {
    const r = await closeWeek(String(date));
    const monday = mondayOf(String(date));
    const changeId = await recordScheduleChange("closeWeek", `Quitaste los horarios libres ${range(monday, addDaysStr(monday, 6))} (${r.deleted})`, { removed: r.deletedSlots });
    return { deleted: r.deleted, kept: r.kept, changeId };
  });

export async function generateRangeAction(from: string, to: string) {
  return admin(async () => {
    const r = await generateRange(String(from), String(to));
    const changeId = await recordScheduleChange("generate", `Publicaste ${r.toCreate.length} horarios ${range(String(from), String(to))}`, { created: r.toCreate.map((s) => s.id) });
    return { created: r.toCreate.length, skipped: r.skipped.length, changeId };
  });
}

export async function copyWeekAction(date: string) {
  return admin(async () => {
    const r = await copyPreviousWeek(String(date));
    const monday = mondayOf(String(date));
    const changeId = await recordScheduleChange("copyWeek", `Copiaste la semana anterior ${range(monday, addDaysStr(monday, 6))} (${r.toCreate.length} horarios)`, { created: r.toCreate.map((s) => s.id) });
    return { created: r.toCreate.length, skipped: r.skipped.length, changeId };
  });
}

export async function undoScheduleChangeAction(changeId: string) {
  return admin(() => undoScheduleChange(id(changeId)));
}

const templateDay = z.array(
  z.object({
    time: z.string().refine(isValidTimeStr, "Hora inválida"),
    durationMin: z.coerce.number().int().min(10).max(600),
    modality: z.enum(["in_person", "virtual"]),
  }),
);
const templateSchema = z.object({
  mon: templateDay,
  tue: templateDay,
  wed: templateDay,
  thu: templateDay,
  fri: templateDay,
  sat: templateDay,
  sun: templateDay,
});

export async function saveTemplateAction(template: Tenant["weeklyTemplate"]) {
  return admin(async () => {
    const parsed = templateSchema.safeParse(template);
    if (!parsed.success) throw new UserError(parsed.error.issues[0].message);
    const t: Tenant["weeklyTemplate"] = parsed.data;
    for (const d of WEEKDAYS) t[d].sort((a, b) => a.time.localeCompare(b.time));
    const err = validateTemplate(t);
    if (err) throw new UserError(err);
    await saveWeeklyTemplate(t);
  });
}

// ---- Servicios ----

const serviceSchema = z.object({
  id: z.string().optional(),
  line: z.enum(["skincare", "makeup"]),
  category: z.string().trim().min(1, "Indicá la categoría").max(60),
  name: z.string().trim().min(2, "Indicá el nombre").max(120),
  description: z.string().trim().max(2000, "La descripción puede tener hasta 2000 caracteres.").optional(),
  badge: z
    .string()
    .trim()
    .max(100, "La etiqueta es un texto corto de hasta 100 caracteres (ej.: \"Ideal 1ª sesión\"). El texto largo va en la descripción.")
    .optional(),
  price: z.coerce.number().int().min(0),
  durationMin: z.coerce.number().int().min(10).max(600).optional(),
  modality: z.enum(["in_person", "virtual"]),
  includesTrial: z.boolean().optional(),
  active: z.boolean(),
  order: z.coerce.number().int(),
  imageOpacity: z.coerce.number().int().min(10, "La intensidad de la foto va de 10 % a 90 %.").max(90, "La intensidad de la foto va de 10 % a 90 %.").optional(),
});

export async function saveServiceAction(input: z.input<typeof serviceSchema>) {
  return admin(async () => {
    const p = serviceSchema.safeParse(input);
    if (!p.success) throw new UserError(p.error.issues[0].message);
    const s = p.data;
    if (s.line === "skincare" && !s.durationMin) throw new UserError("Los servicios de skincare necesitan duración.");
    const existing = s.id ? await getService(id(s.id)) : null;
    const service: Service = {
      ...s,
      id: existing?.id ?? newServiceId(),
      description: s.description || undefined,
      badge: s.badge || undefined,
      durationMin: s.line === "skincare" ? s.durationMin : undefined,
      modality: s.line === "makeup" ? "in_person" : s.modality,
      includesTrial: s.line === "makeup" ? !!s.includesTrial : undefined,
      // La foto se sube aparte (ruta /api/panel/servicios/imagen): se conserva al guardar.
      imageVersion: existing?.imageVersion,
      imageOpacity: s.line === "skincare" && s.imageOpacity !== undefined && s.imageOpacity !== 50 ? s.imageOpacity : undefined,
    };
    await saveService(service);
    return { id: service.id };
  });
}

// ---- Reseñas ----

export async function setReviewStatusAction(reviewId: string, status: string) {
  return admin(async () => {
    if (status !== "approved" && status !== "hidden" && status !== "pending") throw new UserError("Estado inválido.");
    await setReviewStatus(id(reviewId), status);
  });
}

export async function addGoogleReviewAction(input: GoogleReviewInput) {
  return admin(async () => {
    await addGoogleReview(input);
  });
}

export async function importGoogleReviewsAction() {
  return admin(() => importGoogleReviews());
}

export async function setGoogleReviewsUrlAction(url: string) {
  return admin(async () => {
    await setGoogleReviewsUrl(String(url ?? ""));
  });
}

export async function deleteReviewAction(reviewId: string) {
  return admin(async () => {
    await deleteReview(id(reviewId));
  });
}

// ---- Fotos del sitio ----

export async function setGalleryEnabledAction(kind: string, enabled: boolean) {
  return admin(async () => {
    if (!isToggleKind(kind)) throw new UserError("Sección inválida.");
    await setGalleryEnabled(kind, enabled === true);
  });
}

const mediaInfoSchema = z.object({
  title: z.string().max(MAX_MEDIA_TITLE, `El título puede tener hasta ${MAX_MEDIA_TITLE} caracteres.`).optional(),
  caption: z.string().max(MAX_MEDIA_CAPTION, `El texto puede tener hasta ${MAX_MEDIA_CAPTION} caracteres.`).optional(),
});

export async function updateSiteMediaInfoAction(mediaId: string, input: z.input<typeof mediaInfoSchema>) {
  return admin(async () => {
    const p = mediaInfoSchema.safeParse(input);
    if (!p.success) throw new UserError(p.error.issues[0].message);
    await updateSiteMediaInfo(id(mediaId), p.data);
  });
}

export async function moveSiteMediaAction(mediaId: string, dir: number) {
  return admin(async () => {
    await moveSiteMedia(id(mediaId), dir < 0 ? -1 : 1);
  });
}

// ---- Configuración ----

const intMin = (min: number) => z.coerce.number().int().min(min);
const configSchema = z.object({
  name: z.string().trim().min(1),
  whatsappNumber: z.string().trim().regex(/^\+\d{8,15}$/, "El WhatsApp tiene que estar en formato +5491100000000"),
  publicZone: z.string().trim().min(1),
  privateAddress: z.string().trim().max(200),
  notificationEmail: z.union([z.literal(""), z.email("Email de avisos inválido")]),
  bankTransfer: z.object({
    holderName: z.string().trim().min(1),
    alias: z.string().trim().min(1),
    cvu: z.string().trim().regex(/^\d{22}$/, "El CVU/CBU tiene 22 dígitos"),
    provider: z.string().trim().min(1),
  }),
  skincare: z.object({
    depositAmount: intMin(0),
    cancellationWindowHours: intMin(1),
    receiptUploadMinutes: intMin(5),
    bookingHorizonDays: intMin(1).max(365),
    sameDayRequiresApproval: z.boolean(),
    sameDayApprovalTimeoutMinutes: intMin(10),
    maxSelfReschedules: intMin(0),
    reminderOffsetsHours: z.array(intMin(1)).max(5),
  }),
  makeup: z.object({
    depositPercent: intMin(0).max(100),
    receiptUploadHours: intMin(1),
    reminderOffsetsHours: z.array(intMin(1)).max(5),
  }),
  verificationReminderMinutes: intMin(5),
  policies: z.object({ skincare: z.string().trim().min(1).max(3000), makeup: z.string().trim().min(1).max(3000) }),
});

export type ConfigInput = z.input<typeof configSchema>;

export async function saveConfigAction(input: ConfigInput) {
  return admin(async () => {
    const p = configSchema.safeParse(input);
    if (!p.success) throw new UserError(p.error.issues[0].message);
    const current = await loadTenant();
    const next: Partial<Tenant> = {
      ...p.data,
      skincare: { ...p.data.skincare, reminderOffsetsHours: [...new Set(p.data.skincare.reminderOffsetsHours)].sort((a, b) => b - a) },
      makeup: { ...p.data.makeup, reminderOffsetsHours: [...new Set(p.data.makeup.reminderOffsetsHours)].sort((a, b) => b - a) },
      timezone: current.timezone,
    };
    await updateTenant(next);
  });
}

// ---- Estado del sistema ----

/** Manda un email de prueba a tu email de avisos, para confirmar que los emails salen. */
export const sendTestEmailAction = async () =>
  admin(async () => {
    const tenant = await loadTenant();
    if (!tenant.notificationEmail) throw new UserError("Cargá primero tu email de avisos en Configuración.");
    const { emailProvider } = await import("@/server/notify/providers");
    const r = await emailProvider().send({
      to: tenant.notificationEmail,
      subject: "Prueba de emails · Panel de Thalía Mareco",
      html: "<p>¡Hola, Thalía!</p><p>Este es un email de prueba enviado desde tu panel. Si te llegó, los avisos por email de tu web funcionan bien.</p>",
      text: "¡Hola, Thalía! Este es un email de prueba enviado desde tu panel. Si te llegó, los avisos por email de tu web funcionan bien.",
    });
    if (r.status === "sent") return { to: tenant.notificationEmail };
    if (r.status === "skipped") throw new UserError("No hay servicio de email configurado en el servidor.");
    throw new UserError(`El servicio de email respondió con un error: ${r.error ?? "desconocido"}`);
  });

// ---- Gift cards ----

export async function saveGiftTemplateAction(template: unknown) {
  return admin(async () => {
    await saveGiftTemplate(template);
  });
}

export async function resetGiftTemplateAction() {
  return admin(() => resetGiftTemplate());
}

export async function createGiftCardAction(input: GiftCardInput) {
  return admin(async () => {
    const card = await createGiftCard(input);
    return { id: card.id, code: card.code };
  });
}

export async function setGiftCardStatusAction(cardId: string, status: GiftCardStatus) {
  return admin(async () => {
    if (!["active", "redeemed", "cancelled"].includes(status)) throw new UserError("Estado inválido");
    await setGiftCardStatus(id(cardId), status);
  });
}

export async function deleteGiftCardAction(cardId: string) {
  return admin(() => deleteGiftCard(id(cardId)));
}

// ---- Imágenes de las categorías de /turnos ----

export async function saveCategoryLookAction(key: CategoryKey, look: unknown) {
  return admin(async () => {
    const saved = await saveCategoryLook(key, look);
    revalidatePath("/turnos");
    return saved;
  });
}

export async function resetCategoryLookAction(key: CategoryKey) {
  return admin(async () => {
    const saved = await resetCategoryLook(key);
    revalidatePath("/turnos");
    return saved;
  });
}
