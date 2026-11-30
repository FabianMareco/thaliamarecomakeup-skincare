"use client";

import { useEffect } from "react";

// Error que rompe hasta el layout raíz: no hay estilos globales, así que va con estilos propios.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Sentry se carga solo cuando hace falta (no suma peso a las páginas que andan bien).
    import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
  }, [error]);

  return (
    <html lang="es-AR">
      <body style={{ margin: 0, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#faf6f3", color: "#3b2f2f", fontFamily: "system-ui, sans-serif" }}>
        <title>Algo salió mal · Thalia Mareco</title>
        <main style={{ maxWidth: 420, padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Algo salió mal</h1>
          <p style={{ margin: "0 0 20px", color: "#6D6875" }}>Hubo un problema al cargar la página. Probá de nuevo en unos segundos.</p>
          <button onClick={() => retry()} style={{ minHeight: 44, padding: "12px 24px", border: 0, borderRadius: 999, background: "#8a5a4a", color: "#fff", fontSize: 16 }}>
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
