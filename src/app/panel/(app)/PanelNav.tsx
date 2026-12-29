"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/components/ui";

const ITEMS = [
  { href: "/panel", label: "Pendientes", main: true },
  { href: "/panel/agenda", label: "Agenda", main: true },
  { href: "/panel/horarios", label: "Horarios", main: true },
  { href: "/panel/pacientes", label: "Pacientes", main: true },
  { href: "/panel/servicios", label: "Servicios", main: false },
  { href: "/panel/posteos", label: "Posteos", main: false },
  { href: "/panel/gift-cards", label: "Gift cards", main: false },
  { href: "/panel/fotos", label: "Fotos", main: false },
  { href: "/panel/resenas", label: "Reseñas", main: false },
  { href: "/panel/configuracion", label: "Configuración", main: false },
];

export function PanelNav({ pending, reviews = 0, variant }: { pending: number; reviews?: number; variant: "top" | "bottom" }) {
  const path = usePathname();
  const active = (href: string) => (href === "/panel" ? path === "/panel" : path.startsWith(href));
  const badge = (href: string) => {
    const n = href === "/panel" ? pending : href === "/panel/resenas" ? reviews : 0;
    return n > 0 ? (
      <span className="ml-1 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] font-semibold tracking-normal text-ivory">
        {n}
      </span>
    ) : null;
  };

  if (variant === "top") {
    return (
      <nav className="mx-auto max-w-4xl overflow-x-auto px-2">
        <ul className="flex gap-0.5 text-[11px] font-semibold uppercase tracking-[0.11em]">
          {ITEMS.map((i) => (
            <li key={i.href} className={cx(i.main && "hidden md:block")}>
              <Link
                href={i.href}
                aria-current={active(i.href) ? "page" : undefined}
                className={cx(
                  "inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-2 transition-colors",
                  active(i.href) ? "border-accent text-ink" : "border-transparent text-muted hover:text-accent",
                )}
              >
                {i.label}
                {badge(i.href)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }
  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-4">
        {ITEMS.filter((i) => i.main).map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={active(i.href) ? "page" : undefined}
              className={cx(
                "flex min-h-14 flex-col items-center justify-center border-t-2 text-[10px] font-semibold uppercase tracking-[0.06em]",
                active(i.href) ? "border-accent text-ink" : "border-transparent text-muted",
              )}
            >
              <span className="flex items-center">
                {i.label}
                {badge(i.href)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
