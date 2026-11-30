"use client";

import Link from "next/link";
import { useEffect } from "react";

// Error inesperado dentro de una página: se avisa a Sentry y se ofrece reintentar.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    // Sentry se carga solo cuando hace falta (no suma peso a las páginas que andan bien).
    import("@sentry/nextjs").then((Sentry) => Sentry.captureException(error));
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <h1 className="font-display text-3xl">Algo salió mal</h1>
      <p className="text-muted">Hubo un problema al cargar esta página. Probá de nuevo en unos segundos.</p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <button onClick={() => retry()} className="inline-flex min-h-11 items-center rounded-full bg-accent px-6 py-3 text-white">
          Reintentar
        </button>
        <Link href="/turnos" className="inline-flex min-h-11 items-center rounded-full border border-line px-6 py-3">
          Ir a turnos
        </Link>
      </div>
    </main>
  );
}
