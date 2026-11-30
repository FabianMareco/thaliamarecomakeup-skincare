import { bookingTotal, serviceLabel } from "@/lib/domain/money";
import { displayPhone } from "@/lib/domain/phone";
import { arDateStr } from "@/lib/domain/time";
import { DEPOSIT_LABEL, STATUS_LABEL } from "@/lib/domain/transitions";
import type { Booking, Client } from "@/lib/domain/types";

// Planillas para Excel (CSV). Se usan ";" y BOM de UTF-8 porque así las abre bien
// Excel en español (acentos incluidos) con doble clic.

const SEP = ";";

/** Celda segura: entre comillas si hace falta, y sin fórmulas (un texto que empieza con =, +, - o @ se toma como texto). */
export function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && typeof v !== "number") s = `'${s}`;
  if (/[";\n\r]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(header: string[], rows: (string | number | null | undefined)[][]): string {
  const lines = [header, ...rows].map((r) => r.map(csvCell).join(SEP));
  return "﻿" + lines.join("\r\n") + "\r\n";
}

const day = (d?: Date) => (d ? arDateStr(d) : "");

/** Fecha del turno o del evento (YYYY-MM-DD), para filtrar y ordenar. */
export function bookingDate(b: Booking): string {
  return b.date ?? b.makeup?.eventDate ?? arDateStr(b.createdAt);
}

export function bookingsCsv(bookings: Booking[]): string {
  const header = [
    "Código", "Tipo", "Estado", "Fecha", "Hora", "Servicio", "Paciente", "WhatsApp", "Email",
    "Total", "Seña", "Estado de la seña", "Seña verificada el", "Titular de la transferencia",
    "Saldo", "Saldo cobrado el", "Medio del saldo", "Asistencia", "Creada el",
  ];
  const rows = [...bookings]
    .sort((a, b) => bookingDate(a).localeCompare(bookingDate(b)) || (a.time ?? "").localeCompare(b.time ?? ""))
    .map((b) => [
      b.code,
      b.line === "makeup" ? "Maquillaje" : "Facial",
      STATUS_LABEL[b.status] ?? b.status,
      bookingDate(b),
      b.time ?? b.makeup?.startTime ?? b.makeup?.readyByTime ?? "",
      serviceLabel(b),
      b.client.name,
      displayPhone(b.client.phone),
      b.client.email,
      bookingTotal(b),
      b.deposit.amount,
      DEPOSIT_LABEL[b.deposit.status] ?? b.deposit.status,
      day(b.deposit.verifiedAt),
      b.deposit.receipts.at(-1)?.payerName ?? "",
      b.balance.amount,
      day(b.balance.paidAt),
      b.balance.method ?? "",
      b.attendance === "attended" ? "Asistió" : b.attendance === "no_show" ? "No vino" : "",
      day(b.createdAt),
    ]);
  return toCsv(header, rows);
}

export function clientsCsv(clients: Client[]): string {
  const header = ["Nombre", "WhatsApp", "Email", "Primera reserva", "Última reserva", "Reservas", "Ausencias"];
  const rows = [...clients]
    .sort((a, b) => a.name.localeCompare(b.name, "es"))
    .map((c) => [c.name, displayPhone(c.phone), c.email, day(c.firstSeenAt), day(c.lastBookingAt), c.bookingsCount, c.noShowCount]);
  return toCsv(header, rows);
}
