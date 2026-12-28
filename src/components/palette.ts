// Tonos del panel, en la misma paleta editorial de la web: marfil, champagne,
// rosa viejo y espresso. Las cards son papel con un filete de color a la
// izquierda; cada una rota el tono para que la lista se lea variada pero sobria.

const MIXES = [
  { card: "bg-paper border-l-champagne", dot: "bg-champagne" },
  { card: "bg-paper border-l-rosewood", dot: "bg-rosewood" },
  { card: "bg-paper border-l-espresso", dot: "bg-espresso" },
  { card: "bg-paper border-l-rosewood-dark", dot: "bg-rosewood-dark" },
  { card: "bg-paper border-l-taupe", dot: "bg-taupe" },
] as const;

/** Tono siempre igual para un mismo id (cada reserva o paciente conserva su color). */
export function toneFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return cardTone(h);
}

/** Colores de la agenda según el estado del horario o evento. */
export const AGENDA_TONES = {
  open: { item: "border-l-champagne bg-paper", dot: "bg-champagne", label: "Libre" },
  held: { item: "border-l-rosewood bg-blush/35", dot: "bg-rosewood", label: "Retenido" },
  booked: { item: "border-l-espresso bg-sand/70", dot: "bg-espresso", label: "Reservado" },
  makeup_event: { item: "border-l-rosewood-dark bg-blush/60", dot: "bg-rosewood-dark", label: "Evento maquillaje" },
  makeup_trial: { item: "border-l-taupe bg-sand/40", dot: "bg-taupe", label: "Prueba" },
} as const;

/** Tono para la card número `index` (se repiten en orden). */
export function cardTone(index: number) {
  return MIXES[index % MIXES.length];
}
