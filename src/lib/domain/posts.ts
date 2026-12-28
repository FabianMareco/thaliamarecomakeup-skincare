import { z } from "zod";

// Plantillas de posteos para redes que Thalía arma desde el panel (Panel → Posteos).
// Todos los textos se editan y cualquiera puede quedar vacío. En el título, lo que va
// entre asteriscos sale en cursiva rosa, como en la web: "Tu piel, *a medida*".

export const POST_TEMPLATES = ["portada", "skincare", "makeup"] as const;
export type PostTemplate = (typeof POST_TEMPLATES)[number];
export const POST_FORMATS = ["post", "story"] as const;
export type PostFormat = (typeof POST_FORMATS)[number];

export const POST_TEMPLATE_LABELS: Record<PostTemplate, string> = {
  portada: "Portada",
  skincare: "Skincare",
  makeup: "Makeup",
};

export const POST_LIMITS = { eyebrow: 40, title: 80, text: 220, list: 6, listItem: 40, note: 60, cta: 60 } as const;

export type PostTexts = {
  eyebrow: string;
  title: string;
  text: string;
  /** Un ítem por renglón (lista numerada, opcional). */
  list: string;
  note: string;
  /** Texto de la franja oscura de abajo. Vacío: sin franja. */
  cta: string;
};

export const POST_DEFAULTS: Record<PostTemplate, PostTexts> = {
  portada: {
    eyebrow: "Nuevo",
    title: "Reservá tu turno *online*",
    text: "Tratamientos faciales personalizados y maquillaje profesional para novias, 15 años y eventos.",
    list: "",
    note: "Desde el 1 de enero de 2027",
    cta: "Reservá online",
  },
  skincare: {
    eyebrow: "01 — Skincare",
    title: "Tu piel, *a medida*",
    text: "Cada tratamiento se adapta a tu piel. Reservá online y elegí tu horario.",
    list: "Limpiezas profundas\nDermaplaning\nPeeling\nDermapen",
    note: "",
    cta: "Reservá tu turno",
  },
  makeup: {
    eyebrow: "02 — Makeup",
    title: "Novias, 15 años *y eventos*",
    text: "Contame la fecha de tu evento y te confirmo si tengo disponibilidad.",
    list: "",
    note: "En el estudio o a domicilio",
    cta: "Solicitá tu fecha",
  },
};

const text = (max: number) => z.string().max(max).transform((s) => s.trim());

export const postSpecSchema = z.object({
  template: z.enum(POST_TEMPLATES),
  format: z.enum(POST_FORMATS),
  eyebrow: text(POST_LIMITS.eyebrow),
  title: text(POST_LIMITS.title),
  text: text(POST_LIMITS.text),
  list: z
    .string()
    .max(POST_LIMITS.list * (POST_LIMITS.listItem + 1))
    .transform((s) =>
      s
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, POST_LIMITS.list)
        .map((l) => l.slice(0, POST_LIMITS.listItem)),
    ),
  note: text(POST_LIMITS.note),
  cta: text(POST_LIMITS.cta),
  /** Cuánto tapa el velo marfil a la foto de fondo (0 = foto pura, 95 = casi no se ve). */
  veil: z.coerce.number().int().min(0).max(95).default(70),
  showSite: z.boolean().default(true),
});
export type PostSpec = z.infer<typeof postSpecSchema>;

/** Parte el título en tramos normales y en cursiva (lo que va entre *asteriscos*). */
export function titleRuns(title: string): { text: string; italic: boolean }[] {
  return title
    .split(/(\*[^*]+\*)/)
    .filter(Boolean)
    .map((t) => (t.startsWith("*") && t.endsWith("*") && t.length > 2 ? { text: t.slice(1, -1), italic: true } : { text: t.replace(/\*/g, ""), italic: false }))
    .filter((r) => r.text.length > 0);
}

export const MAX_POST_PHOTO_BYTES = 900 * 1024;
