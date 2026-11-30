import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site-url";

// No se listan las rutas privadas (eso solo las anunciaría): se protegen con sesión o
// token y llevan "noindex" (metadatos y cabecera X-Robots-Tag).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
