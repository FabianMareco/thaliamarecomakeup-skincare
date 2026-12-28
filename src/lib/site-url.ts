/**
 * URL pública del sitio, sin barra final: links de pago y de gestión (emails y WhatsApp),
 * imágenes para redes, metadatos, sitemap y robots.
 *
 * 1. BASE_URL, si está configurada.
 * 2. En Vercel, el dominio de producción del proyecto (VERCEL_PROJECT_PRODUCTION_URL, que
 *    Vercel define solo). Así los links nunca salen con "localhost" aunque falte BASE_URL.
 * 3. En la compu, http://localhost:3000.
 */
export function siteUrl(): string {
  const base = process.env.BASE_URL?.trim();
  if (base) return base.replace(/\/+$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  return "http://localhost:3000";
}
