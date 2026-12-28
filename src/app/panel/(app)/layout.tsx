import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/server/auth";
import { pendingCounts } from "@/server/panel";
import { countPendingReviews } from "@/server/reviews";
import { logoutAction } from "../actions";
import { PanelNav } from "./PanelNav";

export const metadata: Metadata = { title: { default: "Panel", template: "%s · Panel" }, robots: { index: false } };

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  await requireAdmin();
  const [counts, reviews] = await Promise.all([pendingCounts(), countPendingReviews()]);
  return (
    <div className="flex min-h-full flex-1 flex-col pb-20 md:pb-0">
      <header className="sticky top-0 z-20 border-b border-line bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 pt-4 pb-3">
          <Link href="/panel" className="block leading-none">
            <span className="block font-display text-[24px] font-medium tracking-[0.01em] text-ink">Thalia Mareco</span>
            <span className="mt-1.5 block text-[9.5px] font-semibold uppercase tracking-[0.34em] text-muted">Panel · Skincare · Makeup</span>
          </Link>
          <div className="flex items-center gap-1">
            <Link href="/turnos" target="_blank" className="hidden min-h-11 items-center px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted transition-colors hover:text-accent sm:inline-flex">
              Ver la web
            </Link>
            <form action={logoutAction}>
              <button className="inline-flex min-h-11 items-center px-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted transition-colors hover:text-accent">
                Salir
              </button>
            </form>
          </div>
        </div>
        <PanelNav pending={counts.total} reviews={reviews} variant="top" />
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">{children}</main>
      <PanelNav pending={counts.total} reviews={reviews} variant="bottom" />
    </div>
  );
}
