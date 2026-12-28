"use client";

import { useMemo, useState } from "react";
import { addDaysStr, fmtDateStrLong, weekdayOf } from "@/lib/domain/time";
import { cx } from "./ui";

export type PickerDay = { date: string; slots: { id: string; time: string }[] };

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const HEAD = ["L", "M", "M", "J", "V", "S", "D"];
const DAY_IDX = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 } as const;

/**
 * Calendario de días con horarios disponibles y selección de horario.
 * Las fechas son "YYYY-MM-DD" en hora argentina; `today` viene del servidor.
 */
export function SlotPicker({
  days,
  today,
  horizonDays,
  value,
  onChange,
}: {
  days: PickerDay[];
  today: string;
  horizonDays: number;
  value: string | null;
  onChange: (slotId: string, date: string, time: string) => void;
}) {
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const last = addDaysStr(today, horizonDays);
  const months = useMemo(() => {
    const out: string[] = [];
    let ym = today.slice(0, 7);
    while (ym <= last.slice(0, 7)) {
      out.push(ym);
      const [y, m] = ym.split("-").map(Number);
      ym = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
    }
    return out;
  }, [today, last]);
  const firstAvailableMonth = days[0]?.date.slice(0, 7) ?? today.slice(0, 7);
  const [monthIdx, setMonthIdx] = useState(Math.max(0, months.indexOf(firstAvailableMonth)));
  const selectedDate = value ? value.slice(0, 10) : null;
  const [openDate, setOpenDate] = useState<string | null>(selectedDate ?? days[0]?.date ?? null);

  if (days.length === 0) {
    return (
      <div className="border-l-2 border-champagne bg-paper px-5 py-5">
        <p className="font-display text-xl">Por ahora no hay horarios libres</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          No quedan turnos para este tratamiento en los próximos {horizonDays} días. Probá con otro tratamiento o escribile a Thalia por WhatsApp.
        </p>
      </div>
    );
  }

  const ym = months[monthIdx];
  const [y, m] = ym.split("-").map(Number);
  const first = `${ym}-01`;
  const lead = DAY_IDX[weekdayOf(first)];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`)];
  const openDay = openDate ? byDate.get(openDate) : undefined;

  return (
    <div className="space-y-4">
      <div className="rounded-[4px] border border-line bg-paper p-4 sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMonthIdx((i) => Math.max(0, i - 1))}
            disabled={monthIdx === 0}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-line text-lg text-ink transition-colors hover:border-espresso disabled:opacity-30 disabled:hover:border-line"
            aria-label="Mes anterior"
          >
            ‹
          </button>
          <p aria-live="polite" className="font-display text-2xl font-medium capitalize">
            {MONTHS[m - 1]} {y}
          </p>
          <button
            type="button"
            onClick={() => setMonthIdx((i) => Math.min(months.length - 1, i + 1))}
            disabled={monthIdx === months.length - 1}
            className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] border border-line text-lg text-ink transition-colors hover:border-espresso disabled:opacity-30 disabled:hover:border-line"
            aria-label="Mes siguiente"
          >
            ›
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1.5 text-center text-[10.5px] font-bold tracking-[0.14em] text-muted">
          {HEAD.map((h, i) => (
            <div key={i} className="py-1">
              {h}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((date, i) => {
            if (!date) return <div key={i} />;
            const available = byDate.has(date);
            const isOpen = date === openDate;
            return (
              <button
                key={date}
                type="button"
                disabled={!available}
                onClick={() => setOpenDate(date)}
                aria-pressed={isOpen}
                aria-label={`${fmtDateStrLong(date)}${available ? ", con horarios" : ", sin horarios"}`}
                className={cx(
                  "aspect-square rounded-[3px] text-sm tabular-nums transition-[background-color,border-color,color] duration-150 sm:aspect-auto sm:h-12",
                  !available && "cursor-default text-[#9c8d84]",
                  available && !isOpen && "border border-line bg-ivory font-semibold text-ink hover:border-espresso",
                  isOpen && "bg-espresso font-semibold text-ivory",
                  date === today && "shadow-[inset_0_-2px_0_#a77c79]",
                )}
              >
                {Number(date.slice(8))}
              </button>
            );
          })}
        </div>
      </div>

      {openDay && (
        <div key={openDay.date} className="animate-fade space-y-3">
          <p className="inline-block font-display text-[22px] first-letter:uppercase">{fmtDateStrLong(openDay.date)}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {openDay.slots.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChange(s.id, openDay.date, s.time)}
                aria-pressed={value === s.id}
                className={cx(
                  "min-h-12 rounded-[3px] border px-3 py-2 text-[15px] font-semibold tabular-nums transition-[background-color,border-color,color] duration-150",
                  value === s.id ? "border-espresso bg-espresso text-ivory" : "border-line bg-paper hover:border-espresso",
                )}
              >
                {s.time}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
