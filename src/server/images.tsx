import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { isSlotFree } from "@/lib/domain/availability";
import { displayPhone } from "@/lib/domain/phone";
import { balanceFor, bookingTotal, formatARS, serviceLabel } from "@/lib/domain/money";
import { arTimeStr, datesBetween, fmtDateStrLong } from "@/lib/domain/time";
import type { Booking, Tenant } from "@/lib/domain/types";
import { env } from "./env";
import { agenda, type AgendaItem } from "./panel";

// Imágenes que genera el panel: turnos libres para publicar en redes y la
// agenda del día para Thalía. Se dibujan con JSX (Satori), que solo admite
// flexbox: cada contenedor con más de un hijo lleva display: "flex".

// Misma paleta y tipografías que la web (globals.css): marfil, papel, champagne,
// rosa viejo y espresso; Cormorant Garamond para títulos y Manrope para el texto.
export const C = {
  ivory: "#f6efed",
  paper: "#fcf8f7",
  sand: "#eee2de",
  blush: "#e9d6d0",
  champagne: "#d8c6b8",
  rosewood: "#a77c79",
  ink: "#302724",
  muted: "#6e5f58",
  accent: "#855c59",
  line: "#e3d1cb",
  ok: "#3f6b4e",
  warn: "#8a5a1c",
};
export const DISPLAY = "Cormorant Garamond";
export const SANS = "Manrope";

type Font = { name: string; data: Buffer; weight: 400 | 500 | 600; style: "normal" | "italic" };
let fontsPromise: Promise<Font[]> | undefined;
export function fonts() {
  fontsPromise ??= Promise.all(
    (
      [
        [DISPLAY, "cormorant-garamond-latin-500-normal.woff", 500, "normal"],
        [DISPLAY, "cormorant-garamond-latin-500-italic.woff", 500, "italic"],
        [SANS, "manrope-latin-400-normal.woff", 400, "normal"],
        [SANS, "manrope-latin-600-normal.woff", 600, "normal"],
      ] as const
    ).map(async ([name, file, weight, style]) => ({
      name,
      data: await readFile(join(process.cwd(), "assets/fonts", file)),
      weight,
      style,
    })),
  );
  return fontsPromise;
}

/** Sobretítulo en versalitas espaciadas, con el filete champagne de la web. */
export function Eyebrow({ children, size = 22 }: { children: string; size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <div style={{ display: "flex", width: 56, height: 2, background: C.champagne }} />
      <div style={{ display: "flex", fontSize: size, fontWeight: 600, letterSpacing: size * 0.28, color: C.accent }}>{children.toUpperCase()}</div>
    </div>
  );
}

/** Logo como en el encabezado de la web: nombre en Cormorant y bajada en versalitas. */
export function Logo({ name, size }: { name: string; size: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: size, fontWeight: 500, lineHeight: 1 }}>{name}</div>
      <div style={{ display: "flex", fontSize: size * 0.36, fontWeight: 600, letterSpacing: size * 0.13, color: C.muted, marginTop: size * 0.28 }}>
        SKINCARE · MAKEUP
      </div>
    </div>
  );
}

export type ImageFormat = "story" | "post";
export const SIZES: Record<ImageFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  post: { width: 1080, height: 1350 },
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const dayTitle = (date: string) => capitalize(fmtDateStrLong(date));

// ---------- Turnos libres (para redes) ----------

export type FreeDay = { date: string; slots: { time: string; virtual: boolean }[] };

/** Horarios de skincare libres y futuros, por día, entre dos fechas. */
export async function freeSlotsByDay(from: string, to: string, now = new Date()): Promise<FreeDay[]> {
  const items = await agenda(from, to);
  return datesBetween(from, to)
    .map((date) => ({
      date,
      slots: (items.get(date) ?? [])
        .filter((i): i is Extract<AgendaItem, { kind: "slot" }> => i.kind === "slot")
        .map((i) => i.slot)
        .filter((s) => isSlotFree(s, now) && s.startAt.getTime() > now.getTime())
        .map((s) => ({ time: s.time, virtual: s.modality === "virtual" })),
    }))
    .filter((d) => d.slots.length > 0);
}

function rangeLabel(from: string, to: string): string {
  const f = (d: string) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;
  return from === to ? dayTitle(from) : `Del ${f(from)} al ${f(to)}`;
}

export async function freeSlotsImage(tenant: Tenant, from: string, to: string, format: ImageFormat, now = new Date()) {
  const days = await freeSlotsByDay(from, to, now);
  const size = SIZES[format];
  // Pocos días en historia: tarjetas grandes. Si no entran (post o muchos días): una fila por día.
  const rows = format === "post" || days.length > 6;
  const maxDays = format === "post" ? 8 : 14;
  const shown = days.slice(0, maxDays);
  const hidden = days.length - shown.length;
  const site = env.baseUrl.replace(/^https?:\/\//, "");
  const shortDay = (date: string) => {
    const [dow] = fmtDateStrLong(date).split(" ");
    return `${capitalize(dow.slice(0, 3))} ${Number(date.slice(8))}/${Number(date.slice(5, 7))}`;
  };
  const chip = (s: { time: string; virtual: boolean }, big: boolean) => (
    <div key={s.time} style={{ display: "flex", alignItems: "center", background: C.ivory, color: C.ink, border: `2px solid ${C.champagne}`, borderRadius: 4, padding: big ? "10px 24px" : "6px 16px", fontSize: big ? 34 : 27, fontWeight: 600, letterSpacing: 1 }}>
      {s.time}
      {s.virtual ? <span style={{ fontSize: big ? 18 : 15, fontWeight: 600, letterSpacing: 3, marginLeft: 10, color: C.accent }}>VIRTUAL</span> : null}
    </div>
  );
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.ivory, color: C.ink, fontFamily: SANS, padding: format === "story" ? "110px 80px" : "64px 72px" }}>
        <Logo name={tenant.name} size={format === "story" ? 58 : 48} />
        <div style={{ display: "flex", flexDirection: "column", marginTop: format === "story" ? 90 : 40 }}>
          <Eyebrow size={format === "story" ? 24 : 21}>{rangeLabel(from, to)}</Eyebrow>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: DISPLAY, fontSize: format === "story" ? 124 : 92, fontWeight: 500, lineHeight: 0.98, letterSpacing: -1, marginTop: format === "story" ? 26 : 18 }}>
            <div style={{ display: "flex" }}>Turnos</div>
            <div style={{ display: "flex", fontStyle: "italic", color: C.accent }}>disponibles</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: format === "story" ? 60 : 32, gap: rows ? 12 : 34, flexGrow: 1 }}>
          {shown.length === 0 ? (
            <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 48, color: C.muted }}>No quedan turnos libres en estas fechas. ¡Escribime y te aviso!</div>
          ) : rows ? (
            shown.map((d) => (
              <div key={d.date} style={{ display: "flex", alignItems: "center", background: C.paper, borderRadius: 4, border: `2px solid ${C.line}`, borderLeft: `5px solid ${C.rosewood}`, padding: "12px 20px" }}>
                <div style={{ display: "flex", width: 190, fontFamily: DISPLAY, fontSize: 36, fontWeight: 500 }}>{shortDay(d.date)}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, flex: 1 }}>{d.slots.map((s) => chip(s, false))}</div>
              </div>
            ))
          ) : (
            shown.map((d) => (
              <div key={d.date} style={{ display: "flex", flexDirection: "column", background: C.paper, borderRadius: 4, border: `2px solid ${C.line}`, borderLeft: `6px solid ${C.rosewood}`, padding: "26px 32px" }}>
                <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 46, fontWeight: 500 }}>{dayTitle(d.date)}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 16 }}>{d.slots.map((s) => chip(s, true))}</div>
              </div>
            ))
          )}
          {hidden > 0 ? (
            <div style={{ display: "flex", fontSize: 26, color: C.muted }}>{`Y ${hidden === 1 ? "1 día más" : `${hidden} días más`} con turnos: miralos en la web.`}</div>
          ) : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 28, background: C.ink, color: C.ivory, borderRadius: 4, padding: format === "story" ? "30px 36px" : "22px 30px" }}>
          {/* La zona va en la línea de arriba: así la dirección tiene todo el ancho y nunca se pisan. */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 24 }}>
            <div style={{ display: "flex", fontSize: format === "story" ? 22 : 19, fontWeight: 600, letterSpacing: 6, color: C.champagne }}>RESERVÁ ONLINE</div>
            {tenant.publicZone ? (
              <div style={{ display: "flex", fontFamily: DISPLAY, fontStyle: "italic", fontSize: format === "story" ? 30 : 26, color: C.blush, whiteSpace: "nowrap" }}>{tenant.publicZone}</div>
            ) : null}
          </div>
          <div style={{ display: "flex", fontSize: format === "story" ? 34 : 30, fontWeight: 600, marginTop: format === "story" ? 14 : 10 }}>{`${site}/turnos`}</div>
        </div>
      </div>
    ),
    { ...size, fonts: await fonts(), headers: { "Cache-Control": "private, no-store" } },
  );
}

// ---------- Agenda del día (para Thalía) ----------

/** Lo que Thalía cobra en el turno: el saldo, o todo si la seña todavía no llegó. */
function amountToCollect(b: Booking): { amount: number; includesDeposit: boolean } {
  const total = b.line === "skincare" ? bookingTotal(b) : (b.makeup?.finalPrice ?? b.service.price) + (b.makeup?.travelFee ?? 0);
  if (b.deposit.status !== "verified") return { amount: total, includesDeposit: true };
  return { amount: b.line === "skincare" ? balanceFor(total, b.deposit.amount) : b.balance.amount, includesDeposit: false };
}

function depositBadge(b: Booking): { text: string; color: string } {
  if (b.deposit.status === "verified") return { text: "Seña recibida", color: C.ok };
  if (b.status === "awaiting_verification") return { text: "Comprobante por verificar", color: C.warn };
  return { text: "Seña pendiente", color: C.warn };
}

function Card({ children, accent = C.rosewood }: { children: ReactNode; accent?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", background: C.paper, borderRadius: 4, border: `2px solid ${C.line}`, borderLeft: `6px solid ${accent}`, padding: "22px 28px" }}>
      {children}
    </div>
  );
}

function BookingCard({ time, b, kind }: { time: string; b: Booking; kind: "skincare" | "makeup_event" | "makeup_trial" }) {
  const dep = depositBadge(b);
  const collect = amountToCollect(b);
  const tag = kind === "makeup_event" ? "Maquillaje" : kind === "makeup_trial" ? "Prueba de maquillaje" : null;
  return (
    <Card accent={kind === "skincare" ? C.rosewood : kind === "makeup_event" ? C.accent : C.muted}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
          <div style={{ display: "flex", fontSize: 36, fontWeight: 600, letterSpacing: 1 }}>{time}</div>
          <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 44, fontWeight: 500 }}>{b.client.name}</div>
        </div>
        <div style={{ display: "flex", fontSize: 20, fontWeight: 600, letterSpacing: 3, color: C.muted }}>{b.code}</div>
      </div>
      <div style={{ display: "flex", fontSize: 28, color: C.ink, marginTop: 6 }}>{(tag ? `${tag}: ` : "") + serviceLabel(b)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 12, fontSize: 24 }}>
        <div style={{ display: "flex", color: C.muted }}>{displayPhone(b.client.phone)}</div>
        {b.client.firstVisit && b.line === "skincare" ? <div style={{ display: "flex", color: C.accent, fontWeight: 600 }}>· Primera vez</div> : null}
        {b.makeup?.location === "home" ? <div style={{ display: "flex", color: C.accent }}>· A domicilio: {b.makeup.homeAddress ?? ""}</div> : null}
        {kind === "makeup_event" && b.makeup ? <div style={{ display: "flex", color: C.muted }}>· Lista a las {b.makeup.readyByTime}</div> : null}
      </div>
      <div style={{ display: "flex", gap: 18, marginTop: 12, fontSize: 24 }}>
        <div style={{ display: "flex", color: dep.color, fontWeight: 600 }}>{dep.text}</div>
        {kind !== "makeup_trial" ? (
          <div style={{ display: "flex", color: C.ink }}>
            {b.balance.paidAt
              ? "Saldo cobrado"
              : `A cobrar: ${formatARS(collect.amount)}${collect.includesDeposit ? " (incluye la seña)" : ""}${b.makeup?.travelFee ? ` · viático incluido` : ""}`}
          </div>
        ) : null}
      </div>
      {b.internalNotes ? (
        <div style={{ display: "flex", fontSize: 22, color: C.muted, marginTop: 10 }}>Nota: {b.internalNotes.slice(0, 140)}</div>
      ) : null}
    </Card>
  );
}

export async function dayAgendaImage(tenant: Tenant, date: string, now = new Date()) {
  const items = (await agenda(date, date)).get(date) ?? [];
  const rows = items.filter(
    (i) => i.kind !== "slot" || (i.booking && ["awaiting_payment", "awaiting_verification", "confirmed", "completed"].includes(i.booking.status)),
  );
  const free = items.filter((i): i is Extract<AgendaItem, { kind: "slot" }> => i.kind === "slot" && !i.booking && isSlotFree(i.slot, now));
  const toCollect = rows.reduce((sum, i) => {
    const b = i.booking!;
    if (i.kind === "makeup_trial" || b.balance.paidAt || b.status === "completed") return sum;
    return sum + amountToCollect(b).amount;
  }, 0);
  // La altura crece con la cantidad de turnos (mínimo, formato historia).
  const height = Math.max(1920, 560 + rows.length * 300 + (free.length ? 140 : 0));

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: C.ivory, color: C.ink, fontFamily: SANS, padding: "90px 70px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <Eyebrow>Mi agenda · uso interno</Eyebrow>
          <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 92, fontWeight: 500, lineHeight: 1, letterSpacing: -1, marginTop: 22 }}>{dayTitle(date)}</div>
          <div style={{ display: "flex", gap: 24, fontSize: 30, fontWeight: 600, color: C.accent, marginTop: 16 }}>
            <div style={{ display: "flex" }}>{rows.length === 1 ? "1 turno" : `${rows.length} turnos`}</div>
            {toCollect > 0 ? <div style={{ display: "flex" }}>· A cobrar: {formatARS(toCollect)}</div> : null}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 50 }}>
          {rows.length === 0 ? (
            <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 46, color: C.muted }}>No tenés turnos reservados este día.</div>
          ) : (
            rows.map((i, idx) =>
              i.kind === "slot" ? (
                <BookingCard key={idx} time={i.slot.time} b={i.booking!} kind="skincare" />
              ) : (
                <BookingCard key={idx} time={arTimeStr(i.startAt)} b={i.booking} kind={i.kind} />
              ),
            )
          )}
        </div>
        {free.length > 0 ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 40 }}>
            <Eyebrow size={20}>Horarios libres</Eyebrow>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 10 }}>
              {free.map((i) => (
                <div key={i.slot.id} style={{ display: "flex", background: C.paper, border: `2px solid ${C.champagne}`, borderRadius: 4, padding: "8px 22px", fontSize: 28, fontWeight: 600, marginTop: 6 }}>
                  {i.slot.time}
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div style={{ display: "flex", marginTop: "auto", paddingTop: 24, borderTop: `2px solid ${C.line}`, fontSize: 22, color: C.muted }}>
          {tenant.name} · Contiene datos personales de pacientes: no compartir.
        </div>
      </div>
    ),
    { width: 1080, height, fonts: await fonts(), headers: { "Cache-Control": "private, no-store" } },
  );
}
