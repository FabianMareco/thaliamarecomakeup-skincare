import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/server/auth";
import Link from "next/link";
import { MarqueeFill } from "@/components/editorial";
import { Eyebrow } from "@/components/ui";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Ingresar al panel", robots: { index: false } };

const PHRASES = ["Skincare & Makeup", "Thalia Mareco", "Cosmetología", "Maquillaje profesional", "Tratamientos faciales", "Novias & eventos"];

export default async function LoginPage() {
  if (await getAdmin()) redirect("/panel");
  return (
    <main className="relative isolate flex min-h-dvh w-full flex-1 flex-col items-center justify-center overflow-hidden px-5 py-12">
      {/* Fondo: las mismas cintas animadas del retrato de la portada, a pantalla completa. */}
      <MarqueeFill phrases={PHRASES} repeat={2} className="absolute inset-0 -z-10 overflow-hidden bg-sand" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(246,239,237,0.92)_0%,rgba(246,239,237,0.55)_45%,rgba(246,239,237,0.15)_100%)]" />
      <div aria-hidden className="absolute inset-3.5 -z-10 border border-champagne sm:inset-6" />
      <div className="animate-reveal w-full max-w-sm space-y-8 rounded-[4px] border border-champagne bg-paper/95 p-7 shadow-[0_24px_70px_-30px_rgba(48,39,36,0.55)] backdrop-blur-sm sm:p-9">
        <div className="space-y-3 text-center">
          <Eyebrow className="justify-center">Panel</Eyebrow>
          <h1 className="font-display text-[2.6rem] font-medium leading-none tracking-[-0.01em]">Thalia Mareco</h1>
          <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-muted">Skincare · Makeup</p>
          <span aria-hidden className="mx-auto block h-px w-10 bg-champagne" />
        </div>
        <LoginForm />
      </div>
      <Link href="/turnos" className="mt-6 inline-flex min-h-11 items-center bg-ivory/80 px-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted backdrop-blur-sm transition-colors hover:text-accent">
        ← Volver a la web
      </Link>
    </main>
  );
}
