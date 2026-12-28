import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// Solo páginas públicas e indexables. El panel y los links con token no van:
// se protegen con sesión o token, y además llevan noindex.
export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    { url: `${base}/turnos`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/turnos/estetica`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/turnos/maquillaje`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/turnos/sobre-mi`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/turnos/resenas`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/turnos/regalar`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${base}/turnos/terminos`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/turnos/privacidad`, changeFrequency: "yearly", priority: 0.3 },
  ];
}
