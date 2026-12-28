import Link from "next/link";
import { cx } from "@/components/ui";
import { addMonthsStr, monthLabel, monthWeeks } from "@/lib/domain/monthGrid";
import { mondayOf } from "@/lib/domain/time";
import type { AgendaItem } from "@/server/panel";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

type DaySummary = { booked: number; free: number; makeup: number };

function summarize(list: AgendaItem[] | undefined): DaySummary {
  const s: DaySummary = { booked: 0, free: 0, makeup: 0 };
  for (const i of list ?? []) {
    if (i.kind !== "slot") s.makeup++;
    else if (i.slot.status === "open") s.free++;
    else s.booked++;
  }
  return s;
}

/**
 * Mini calendario del mes en la Agenda: cada día muestra si tiene turnos reservados,
 * horarios libres o maquillajes. Tocar un día lo abre (en la vista elegida); en la vista
 * Semana, la semana abierta queda marcada como franja.
 */
export function MiniCalendar({
  month,
  date,
  today,
  view,
  items,
}: {
  month: string;
  date: string;
  today: string;
  view: "day" | "week";
  items: Map<string, AgendaItem[]>;
}) {
  const weeks = monthWeeks(month);
  const selectedMonday = mondayOf(date);
  const href = (d: string, m = month) => `/panel/agenda?date=${d}&view=${view}&mes=${m}`;
  const arrow = "inline-flex h-9 w-9 items-center justify-center rounded-[3px] border border-line bg-paper text-sm transition-colors hover:border-espresso";
  return (
    <section className="rounded-[3px] border border-line bg-paper p-3 sm:p-4" aria-label="Calendario del mes">
      <div className="mb-2 flex items-center justify-between gap-2">
        <Link href={href(date, addMonthsStr(month, -1))} className={arrow} aria-label="Mes anterior">
          ‹
        </Link>
        <p className="font-display text-[1.35rem] font-medium leading-none">{monthLabel(month)}</p>
        <Link href={href(date, addMonthsStr(month, 1))} className={arrow} aria-label="Mes siguiente">
          ›
        </Link>
      </div>
      <div className="grid grid-cols-7 text-center text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="py-1.5">
            {d}
          </span>
        ))}
      </div>
      <div className="space-y-1">
        {weeks.map((week) => {
          const isSelectedWeek = view === "week" && week[0] === selectedMonday;
          return (
            <div key={week[0]} className={cx("grid grid-cols-7 rounded-[3px]", isSelectedWeek && "bg-blush/60 ring-1 ring-rosewood/50")}>
              {week.map((d) => {
                const s = summarize(items.get(d));
                const outside = !d.startsWith(month);
                const selected = view === "day" && d === date;
                const total = s.booked + s.makeup;
                const title = [
                  s.booked && `${s.booked} ${s.booked === 1 ? "turno" : "turnos"}`,
                  s.makeup && `${s.makeup} maquillaje${s.makeup === 1 ? "" : "s"}`,
                  s.free && `${s.free} libre${s.free === 1 ? "" : "s"}`,
                ]
                  .filter(Boolean)
                  .join(" · ");
                return (
                  <Link
                    key={d}
                    href={href(d)}
                    title={title || "Sin horarios"}
                    aria-label={`${Number(d.slice(8))}${title ? `: ${title}` : ""}`}
                    aria-current={selected || (isSelectedWeek && d === date) ? "date" : undefined}
                    className={cx(
                      "flex min-h-11 flex-col items-center justify-center gap-1 rounded-[3px] py-1 md:min-h-10 transition-colors hover:bg-sand",
                      outside && d !== today && "opacity-40",
                      selected && "bg-espresso text-ivory hover:bg-espresso",
                    )}
                  >
                    <span className={cx("text-sm tabular-nums", d === today && !selected && "font-bold text-accent underline underline-offset-4")}>
                      {Number(d.slice(8))}
                    </span>
                    <span className="flex h-1.5 items-center gap-0.5" aria-hidden>
                      {total > 0 && <span className={cx("h-1.5 w-1.5 rounded-full", selected ? "bg-ivory" : "bg-espresso")} />}
                      {s.makeup > 0 && <span className="h-1.5 w-1.5 rounded-full bg-rosewood-dark" />}
                      {s.free > 0 && <span className={cx("h-1.5 w-1.5 rounded-full", "bg-champagne")} />}
                    </span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-2.5 text-[11.5px] text-muted">
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-espresso" />Con turnos</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-rosewood-dark" />Maquillaje</span>
        <span><span className="mr-1 inline-block h-2 w-2 rounded-full bg-champagne" />Horarios libres</span>
      </div>
    </section>
  );
}
