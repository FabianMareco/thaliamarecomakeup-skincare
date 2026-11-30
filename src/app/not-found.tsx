import Link from "next/link";

export const metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">Error 404</p>
      <h1 className="font-display text-3xl">No encontramos esta página</h1>
      <p className="text-muted">
        Puede que el link esté incompleto o que la reserva ya no exista. Si te llegó por email o WhatsApp, revisá que esté copiado entero.
      </p>
      <Link href="/turnos" className="mt-2 inline-flex min-h-11 items-center rounded-full bg-accent px-6 py-3 text-white">
        Ir a turnos
      </Link>
    </main>
  );
}
