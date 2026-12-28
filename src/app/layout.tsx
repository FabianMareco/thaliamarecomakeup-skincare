import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Manrope } from "next/font/google";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// Cormorant Garamond para títulos (con su cursiva) y Manrope para textos y formularios.
const sans = Manrope({ variable: "--font-sans-base", subsets: ["latin"], display: "swap" });
const display = Cormorant_Garamond({
  variable: "--font-display-base",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const description = "Tratamientos faciales y maquillaje profesional en Zona Tribunales, CABA. Reservá tu turno online.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Thalia Mareco · Skincare & Makeup", template: "%s · Thalia Mareco" },
  description,
  applicationName: "Thalia Mareco",
  // La imagen al compartir sale de app/opengraph-image.jpg y app/twitter-image.jpg.
  openGraph: { type: "website", locale: "es_AR", siteName: "Thalia Mareco · Skincare & Makeup", description },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#f8ecea",
  // La web es solo clara: así Chrome y Samsung Internet no la oscurecen solos
  // cuando el celular está en modo oscuro (eso la hacía ver apagada).
  colorScheme: "only light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${sans.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        {children}
        {/* Solo en producción de Vercel: el script de Analytics existe únicamente ahí. */}
        {process.env.VERCEL_ENV === "production" && <SiteAnalytics />}
      </body>
    </html>
  );
}
