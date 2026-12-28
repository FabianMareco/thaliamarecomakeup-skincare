import { addDaysStr, mondayOf } from "./time";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** "YYYY-MM" válido (año 2000–2100). */
export function isValidMonthStr(s: string): boolean {
  const m = /^(\d{4})-(\d{2})$/.exec(s);
  return !!m && +m[1] >= 2000 && +m[1] <= 2100 && +m[2] >= 1 && +m[2] <= 12;
}

/** Suma meses a "YYYY-MM". */
export function addMonthsStr(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
}

/** «Enero 2027». */
export function monthLabel(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${MONTHS[m - 1][0].toUpperCase()}${MONTHS[m - 1].slice(1)} ${y}`;
}

/**
 * Semanas (de lunes a domingo) que cubren el mes: entre 4 y 6 filas de 7 fechas
 * "YYYY-MM-DD". Los días de los meses vecinos completan la primera y la última fila.
 */
export function monthWeeks(month: string): string[][] {
  const first = `${month}-01`;
  const next = `${addMonthsStr(month, 1)}-01`;
  const weeks: string[][] = [];
  for (let mon = mondayOf(first); mon < next; mon = addDaysStr(mon, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDaysStr(mon, i)));
  }
  return weeks;
}
