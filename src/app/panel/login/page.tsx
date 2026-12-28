import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/server/auth";
import { Eyebrow } from "@/components/ui";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Ingresar al panel", robots: { index: false } };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/panel");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-12">
      <div className="animate-reveal space-y-8 rounded-[4px] border border-line bg-paper p-7 sm:p-8">
        <div className="space-y-3 text-center">
          <Eyebrow className="justify-center">Panel</Eyebrow>
          <h1 className="font-display text-[2.6rem] font-medium leading-none tracking-[-0.01em]">Thalia Mareco</h1>
          <p className="text-[10px] font-semibold uppercase tracking-[0.34em] text-muted">Skincare · Makeup</p>
          <span aria-hidden className="mx-auto block h-px w-10 bg-champagne" />
        </div>
        <LoginForm />
      </div>
    </main>
  );
}
