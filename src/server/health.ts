import "server-only";
import { siteUrl } from "@/lib/site-url";
import { cols, fromSnap } from "./db";
import { env } from "./env";

// «Estado del sistema» del panel: dice qué integraciones están configuradas en el
// servidor sin mostrar nunca una clave (solo sí/no y datos que ya son públicos).

export type HealthLevel = "ok" | "warn" | "error" | "info";
export type HealthItem = { key: string; label: string; level: HealthLevel; detail: string };

/** La tarea programada corre cada 15 minutos: más de 1 hora sin correr es una alerta. */
export const CRON_STALE_MS = 60 * 60_000;

export async function lastCronRun(): Promise<Date | null> {
  const snap = await cols.siteSettings().doc("cron").get();
  if (!snap.exists) return null;
  const d = fromSnap<{ id: string; lastRunAt?: Date }>(snap)?.lastRunAt;
  return d instanceof Date ? d : null;
}

export function healthItems(lastRun: Date | null, now = new Date()): HealthItem[] {
  const items: HealthItem[] = [];
  const url = siteUrl();
  const base = process.env.BASE_URL?.trim().replace(/\/+$/, "");
  const fromVercel = base !== url;
  items.push(
    url.includes("localhost")
      ? { key: "url", label: "Dirección de la web", level: env.usingEmulators ? "info" : "error", detail: `Los links salen con ${url}. Falta BASE_URL.` }
      : { key: "url", label: "Dirección de la web", level: fromVercel ? "warn" : "ok", detail: fromVercel ? base ? `${url} (BASE_URL dice «${base}» y se ignora; corregila en Vercel).` : `${url} (tomada de Vercel; conviene cargar BASE_URL).` : url },
  );
  items.push(
    process.env.LINK_SECRET?.trim()
      ? { key: "links", label: "Links de pago y de gestión", level: "ok", detail: "Firmados con su clave secreta." }
      : { key: "links", label: "Links de pago y de gestión", level: env.usingEmulators ? "info" : "error", detail: "Falta LINK_SECRET: las reservas nuevas no se pueden crear." },
  );
  const email = env.resendApiKey ? `Resend, desde ${env.emailFrom}` : env.smtp ? `Gmail/SMTP (${env.smtp.user})` : null;
  items.push(
    email
      ? { key: "email", label: "Emails automáticos", level: "ok", detail: `${email}. Usá «Enviar email de prueba» para confirmarlo.` }
      : { key: "email", label: "Emails automáticos", level: "error", detail: "No hay servicio de email configurado (RESEND_API_KEY o SMTP_USER/SMTP_PASS): las clientas no reciben avisos." },
  );
  if (!env.cronSecret) {
    items.push({ key: "cron", label: "Tarea programada", level: "error", detail: "Falta CRON_SECRET: no se vencen las reservas sin seña ni salen los recordatorios." });
  } else if (!lastRun) {
    items.push({ key: "cron", label: "Tarea programada", level: "warn", detail: "Todavía no corrió nunca. Revisá el programador (cada 15 minutos)." });
  } else {
    const ago = Math.round((now.getTime() - lastRun.getTime()) / 60_000);
    const when = ago < 1 ? "hace menos de un minuto" : ago < 120 ? `hace ${ago} min` : `hace ${Math.round(ago / 60)} h`;
    items.push(
      now.getTime() - lastRun.getTime() > CRON_STALE_MS
        ? { key: "cron", label: "Tarea programada", level: "warn", detail: `Última vez ${when}. Debería correr cada 15 minutos.` }
        : { key: "cron", label: "Tarea programada", level: "ok", detail: `Última vez ${when}. Vence reservas sin seña y manda recordatorios.` },
    );
  }
  items.push(
    env.whatsappMode === "cloud_api" && env.whatsappPhoneNumberId && env.whatsappAccessToken
      ? { key: "wa", label: "WhatsApp automático", level: "ok", detail: "Envío automático por WhatsApp Cloud API." }
      : { key: "wa", label: "WhatsApp automático", level: "info", detail: "Apagado: los mensajes de WhatsApp los mandás vos con los botones del panel." },
  );
  items.push(
    env.receiptStorage === "storage" && !env.storageBucket
      ? { key: "receipts", label: "Comprobantes", level: "error", detail: "RECEIPT_STORAGE=storage pero falta FIREBASE_STORAGE_BUCKET." }
      : { key: "receipts", label: "Comprobantes", level: "ok", detail: env.receiptStorage === "storage" ? "Se guardan en Firebase Storage." : "Se guardan en la base de datos." },
  );
  items.push({ key: "db", label: "Base de datos", level: "ok", detail: "Conectada (esta página se cargó desde ahí)." });
  return items;
}
