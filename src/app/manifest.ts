import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Thalia Mareco · Skincare & Makeup",
    short_name: "Thalia Mareco",
    description: "Tratamientos faciales y maquillaje profesional en Zona Tribunales, CABA. Reservá tu turno online.",
    start_url: "/turnos",
    display: "standalone",
    background_color: "#faf6f3",
    theme_color: "#faf6f3",
    lang: "es-AR",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
