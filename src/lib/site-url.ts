/**
 * URL pública del sitio, sin barra final: links de pago y de gestión (emails y WhatsApp),
 * imágenes para redes, metadatos, sitemap y robots.
 *
 * 1. BASE_URL, si está configurada (y, en Vercel, si no apunta a localhost: un valor
 *    copiado del .env de ejemplo no puede romper los links de producción).
 * 2. En Vercel, el dominio de producción del proyecto (VERCEL_PROJECT_PRODUCTION_URL, que
 *    Vercel define solo) o, si no está, el de este despliegue (VERCEL_URL).
 * 3. En la compu, http://localhost:3000.
 */
const LOCAL = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i;

function host(v: string | undefined): string | undefined {
  const h = v?.trim().replace(/^https?:\/\//, "").replace(/\/+$/, "");
  return h ? `https://${h}` : undefined;
}

export function siteUrl(): string {
  const onVercel = !!process.env.VERCEL?.trim() || !!process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const base = process.env.BASE_URL?.trim().replace(/\/+$/, "");
  if (base && !(onVercel && LOCAL.test(base))) return base;
  const vercel = host(process.env.VERCEL_PROJECT_PRODUCTION_URL) ?? host(process.env.VERCEL_URL);
  if (vercel) return vercel;
  return base || "http://localhost:3000";
}
