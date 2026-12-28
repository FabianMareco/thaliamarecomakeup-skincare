import Link from "next/link";

export const metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">Error 404</p>
      <h1 className="font-display text-4xl font-medium">No encontramos <em>esta página</em></h1>
      <p className="text-muted">
        Puede que el link esté incompleto o que la reserva ya no exista. Si te llegó por email o WhatsApp, revisá que esté copiado entero.
      </p>
      <Link href="/turnos" className="mt-2 inline-flex min-h-12 items-center justify-center rounded-[3px] bg-espresso px-6 py-3 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-ivory hover:bg-espresso-soft">
        Ir a turnos
      </Link>
    </main>
  );
}
