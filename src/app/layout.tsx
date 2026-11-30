import type { Metadata, Viewport } from "next";
import { Fraunces, Geist } from "next/font/google";
import { SiteAnalytics } from "@/components/SiteAnalytics";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

const sans = Geist({ variable: "--font-sans-base", subsets: ["latin"] });
const display = Fraunces({ variable: "--font-display-base", subsets: ["latin"] });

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
  themeColor: "#faf6f3",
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
