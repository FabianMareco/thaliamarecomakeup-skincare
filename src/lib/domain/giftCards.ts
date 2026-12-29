import { z } from "zod";
import { addDaysStr, isValidDateStr } from "./time";

// Gift cards: la plantilla que Thalía diseña en el panel y cada tarjeta que emite.
// Cada tarjeta guarda una copia de la plantilla (snapshot): si después cambia el
// diseño, las ya emitidas no cambian.

export const GIFT_CARD_SIZE = { width: 1600, height: 1000 } as const;

/** Colores de la capa sugeridos (de la paleta de la web). */
export const GIFT_OVERLAY_PRESETS = [
  { label: "Crema", value: "#f6efed" },
  { label: "Rosa empolvado", value: "#e9d6d0" },
  { label: "Cacao", value: "#302724" },
  { label: "Rosa viejo", value: "#855c59" },
] as const;

/** Dorado suave de los detalles (marco, filetes y sello). */
export const GIFT_GOLD = "#b89a6a";

export const GIFT_LIMITS = {
  title: 30,
  closing: 90,
  terms: 120,
  to: 40,
  from: 40,
  message: 140,
  item: 80,
  overlayOpacityMax: 90,
  blurMax: 12,
  zoomMin: 1,
  zoomMax: 2.5,
  validityDaysDefault: 90,
} as const;

/** Archivos de la plantilla (foto y sello): JPG, PNG o WEBP de hasta 8 MB antes de achicarlos. */
export const GIFT_UPLOAD_MAX_INPUT_BYTES = 8 * 1024 * 1024;
export const GIFT_FILE_MAX_BYTES = 900 * 1024;

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color inválido");
const fileRef = z.object({
  fileId: z.string().regex(/^[A-Za-z0-9_-]{1,80}$/),
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
});

export const giftTemplateSchema = z.object({
  photo: fileRef
    .extend({
      focusX: z.number().min(0).max(100),
      focusY: z.number().min(0).max(100),
      zoom: z.number().min(GIFT_LIMITS.zoomMin).max(GIFT_LIMITS.zoomMax),
    })
    .nullable(),
  overlayColor: hex,
  overlayOpacity: z.number().int().min(0).max(GIFT_LIMITS.overlayOpacityMax),
  blur: z.number().min(0).max(GIFT_LIMITS.blurMax),
  seal: z.object({
    custom: fileRef.nullable(),
    opacity: z.number().int().min(20).max(100),
    corner: z.enum(["tl", "tr", "bl", "br"]),
  }),
  layout: z.enum(["left", "right", "bottom"]),
  title: z.string().trim().min(1, "Poné un título").max(GIFT_LIMITS.title),
  closing: z.string().trim().max(GIFT_LIMITS.closing),
  terms: z.string().trim().max(GIFT_LIMITS.terms),
});

export type GiftTemplate = z.infer<typeof giftTemplateSchema>;
export type GiftFileRef = z.infer<typeof fileRef>;

export const DEFAULT_GIFT_TEMPLATE: GiftTemplate = {
  photo: null,
  overlayColor: "#f6efed",
  overlayOpacity: 55,
  blur: 0,
  seal: { custom: null, opacity: 90, corner: "tr" },
  layout: "left",
  title: "Gift Card",
  closing: "Un momento para vos, con cariño.",
  terms: "Válida por 90 días. Reservá por WhatsApp.",
};

/** La plantilla guardada, completada con los valores por defecto (por si faltan campos). */
export function withTemplateDefaults(raw: unknown): GiftTemplate {
  const merged = { ...DEFAULT_GIFT_TEMPLATE, ...(raw && typeof raw === "object" ? raw : {}) };
  const p = giftTemplateSchema.safeParse({ ...merged, seal: { ...DEFAULT_GIFT_TEMPLATE.seal, ...(merged as GiftTemplate).seal } });
  return p.success ? p.data : DEFAULT_GIFT_TEMPLATE;
}

/** Archivos que usa una plantilla (para no borrarlos mientras alguna tarjeta los use). */
export function templateFileIds(t: GiftTemplate): string[] {
  return [t.photo?.fileId, t.seal.custom?.fileId].filter((x): x is string => !!x);
}

// ---------- Tarjetas ----------

export const giftCardInputSchema = z.object({
  to: z.string().trim().min(2, "¿Para quién es?").max(GIFT_LIMITS.to),
  from: z.string().trim().min(2, "¿De parte de quién?").max(GIFT_LIMITS.from),
  message: z.string().trim().max(GIFT_LIMITS.message, `El mensaje puede tener hasta ${GIFT_LIMITS.message} caracteres`),
  item: z.string().trim().min(2, "Elegí el servicio o el monto").max(GIFT_LIMITS.item),
  expiresOn: z.string().refine(isValidDateStr, "Fecha de vencimiento inválida"),
});
export type GiftCardInput = z.infer<typeof giftCardInputSchema>;

export type GiftCardStatus = "active" | "redeemed" | "cancelled";

export type GiftCard = GiftCardInput & {
  id: string;
  code: string;
  status: GiftCardStatus;
  createdAt: Date;
  redeemedAt?: Date;
  template: GiftTemplate;
};

/** Estado para mostrar: una activa con la fecha pasada figura como vencida. */
export function giftCardDisplayStatus(c: Pick<GiftCard, "status" | "expiresOn">, today: string): GiftCardStatus | "expired" {
  if (c.status === "active" && c.expiresOn < today) return "expired";
  return c.status;
}

export const GIFT_STATUS_LABEL: Record<GiftCardStatus | "expired", string> = {
  active: "Activa",
  redeemed: "Canjeada",
  cancelled: "Anulada",
  expired: "Vencida",
};

export function defaultExpiry(today: string): string {
  return addDaysStr(today, GIFT_LIMITS.validityDaysDefault);
}

// Sin 0/O, 1/I/L ni 5/S: se dictan por teléfono sin confusiones.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRTUVWXYZ2346789";

/** Código de canje «TM-XXXX-XXXX». `random` devuelve enteros en [0, n). */
export function makeGiftCode(random: (n: number) => number): string {
  const part = () => Array.from({ length: 4 }, () => CODE_ALPHABET[random(CODE_ALPHABET.length)]).join("");
  return `TM-${part()}-${part()}`;
}

export function isGiftCode(s: string): boolean {
  return new RegExp(`^TM-[${CODE_ALPHABET}]{4}-[${CODE_ALPHABET}]{4}$`).test(s);
}

/** «31/3/2027». */
export function fmtGiftDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${d}/${m}/${y}`;
}

/**
 * Recorte de la foto de fondo: con `cover` y el zoom, qué rectángulo de la foto original
 * (en píxeles) se ve en una tarjeta de `w`×`h`, centrado en el punto de encuadre.
 */
export function coverCrop(
  img: { width: number; height: number },
  box: { width: number; height: number },
  focus: { x: number; y: number },
  zoom: number,
): { left: number; top: number; width: number; height: number } {
  const scale = Math.max(box.width / img.width, box.height / img.height) * zoom;
  const width = Math.min(img.width, Math.round(box.width / scale));
  const height = Math.min(img.height, Math.round(box.height / scale));
  const cx = (focus.x / 100) * img.width;
  const cy = (focus.y / 100) * img.height;
  const left = Math.round(Math.min(Math.max(cx - width / 2, 0), img.width - width));
  const top = Math.round(Math.min(Math.max(cy - height / 2, 0), img.height - height));
  return { left, top, width, height };
}

/** Datos de ejemplo para la vista previa de la plantilla. */
export const SAMPLE_GIFT: GiftCardInput & { code: string } = {
  to: "Sofía",
  from: "Mamá",
  message: "Para que te regales un mimo. ¡Feliz cumple!",
  item: "Limpieza profunda Clásica",
  expiresOn: "2027-04-01",
  code: "TM-K7RA-9MXQ",
};

/** ¿El color es oscuro? (luminancia relativa) — define si el texto va claro u oscuro. */
export function isDarkColor(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.35;
}

/** «#rrggbb» + opacidad (0-1) → «rgba(...)». */
export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}
