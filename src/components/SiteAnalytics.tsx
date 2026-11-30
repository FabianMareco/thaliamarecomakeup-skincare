"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

// Estadísticas de visitas (Vercel Web Analytics, sin cookies).
// El panel de Thalia no se mide, y los links personales de pago y gestión llegan
// sin el token (con él se podría abrir la reserva).
export function cleanAnalyticsEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (url.pathname.startsWith("/panel")) return null;
  url.pathname = url.pathname.replace(/^(\/turnos\/(?:pago|gestionar))\/[^/]+/, "$1/[token]");
  url.search = "";
  url.hash = "";
  return { ...event, url: url.toString() };
}

export function SiteAnalytics() {
  return <Analytics beforeSend={cleanAnalyticsEvent} />;
}
