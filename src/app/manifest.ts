import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Thalía Mareco · Skincare & Makeup",
    short_name: "Thalía Mareco",
    description: "Tratamientos faciales y maquillaje profesional en Zona Tribunales, CABA. Reservá tu turno online.",
    start_url: "/turnos",
    display: "standalone",
    background_color: "#f6efed",
    theme_color: "#f6efed",
    lang: "es-AR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
