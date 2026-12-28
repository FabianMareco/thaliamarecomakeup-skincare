// Montos siempre en pesos argentinos enteros.

export type DepositBreakdown = { deposit: number; balance: number };

/** Skincare: seña fija, nunca mayor al precio. */
export function skincareDeposit(price: number, depositAmount: number): DepositBreakdown {
  const deposit = Math.max(0, Math.min(depositAmount, price));
  return { deposit, balance: price - deposit };
}

/**
 * Makeup: seña = porcentaje del precio del servicio. El viático no entra en la
 * seña; se cobra con el saldo el día del evento.
 */
export function makeupDeposit(
  finalPrice: number,
  depositPercent: number,
  travelFee = 0,
): DepositBreakdown {
  const deposit = Math.round((finalPrice * depositPercent) / 100);
  return { deposit, balance: finalPrice - deposit + travelFee };
}

/** Una línea de una solicitud de maquillaje: un servicio, su precio por persona y cuántas personas lo toman. */
export type MakeupLine = { name: string; price: number; quantity: number };

const qty = (n: number) => (Number.isFinite(n) ? Math.max(1, Math.floor(n)) : 1);

/**
 * Líneas de una solicitud de maquillaje: el servicio principal por la cantidad
 * de personas, más cada servicio sumado (otra persona con otro servicio).
 */
export function makeupLines(b: {
  service: { name: string; price: number };
  makeup?: { peopleCount: number; additions?: MakeupLine[] };
}): MakeupLine[] {
  return [
    { name: b.service.name, price: b.service.price, quantity: qty(b.makeup?.peopleCount ?? 1) },
    ...(b.makeup?.additions ?? []).map((a) => ({ name: a.name, price: a.price, quantity: qty(a.quantity) })),
  ];
}

/**
 * Makeup: los precios de lista son por persona y cada persona puede tener un
 * servicio distinto. Estimado = suma de precio × personas de cada línea (sin
 * viático). Es el que se propone en el panel al aceptar; Thalia puede ajustarlo.
 */
export function makeupEstimate(lines: MakeupLine[]): number {
  return lines.reduce((sum, l) => sum + l.price * qty(l.quantity), 0);
}

/** Total de personas de una solicitud de maquillaje. */
export function makeupPeople(lines: MakeupLine[]): number {
  return lines.reduce((sum, l) => sum + qty(l.quantity), 0);
}

/** Detalle en una línea, ej. "1 × Combo maquillaje + peinado ($300.000) + 1 × Maquillaje social ($150.000)". */
export function makeupLinesText(lines: MakeupLine[]): string {
  return lines.map((l) => `${qty(l.quantity)} × ${l.name} (${formatARS(l.price)}${qty(l.quantity) > 1 ? " c/u" : ""})`).join(" + ");
}

export type Extra = { serviceId?: string; name: string; price: number };

/** Precio de lista: tratamiento principal más los extras. */
export function listPrice(servicePrice: number, extras: Extra[] = []): number {
  return servicePrice + extras.reduce((sum, e) => sum + e.price, 0);
}

/** Total a cobrar: el precio de combo que fijó Thalia o, si no hay, el de lista. */
export function bookingTotal(b: { service: { price: number }; extras?: Extra[]; totalPrice?: number }): number {
  return b.totalPrice ?? listPrice(b.service.price, b.extras);
}

/** Saldo cuando cambia el total de una reserva ya hecha: la seña no cambia. */
export function balanceFor(total: number, depositAmount: number): number {
  return Math.max(0, total - depositAmount);
}

/** Nombre del tratamiento con sus extras, ej. "Limpieza profunda Clásica + Diseño + perfilado de cejas". */
export function serviceLabel(b: { service: { name: string }; extras?: Extra[] }): string {
  return [b.service.name, ...(b.extras ?? []).map((e) => e.name)].join(" + ");
}

export function formatARS(amount: number): string {
  return "$" + Math.round(amount).toLocaleString("es-AR");
}
