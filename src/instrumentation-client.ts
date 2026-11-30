import { privateDataCollection, scrubEvent } from "@/lib/sentry-scrub";

// Monitoreo de errores en el navegador. Los eventos viajan por el propio dominio
// (tunnel), así la CSP no necesita permitir dominios de Sentry.
// El SDK (~100 KB) se carga cuando el navegador está libre, después de mostrar la
// página, para no demorar la carga inicial en el celular.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim();
if (dsn && typeof window !== "undefined") {
  const load = () =>
    import("@sentry/nextjs").then((Sentry) =>
      Sentry.init({
        dsn,
        tunnel: true,
        dataCollection: privateDataCollection,
        tracesSampleRate: 0,
        beforeSend: scrubEvent,
        // Sin "sesiones": solo se envía algo a Sentry cuando hay un error.
        integrations: (defaults) => defaults.filter((i) => i.name !== "BrowserSession"),
      }),
    );
  if ("requestIdleCallback" in window) window.requestIdleCallback(load, { timeout: 4000 });
  else setTimeout(load, 2000);
}
