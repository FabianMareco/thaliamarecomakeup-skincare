/** URL pública del sitio (BASE_URL), sin barra final. Se usa en metadatos, sitemap y robots. */
export function siteUrl(): string {
  return (process.env.BASE_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");
}
