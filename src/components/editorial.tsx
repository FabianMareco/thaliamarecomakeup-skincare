import Link from "next/link";
import type { ReactNode } from "react";
import { PrivacyNotice } from "./site";
import { cx } from "./ui";

// Piezas editoriales del sitio público: encabezado, pie, contenedor y espacios para fotos.

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("mx-auto w-full max-w-6xl px-5 sm:px-8", className)}>{children}</div>;
}

export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  return (
    <span className="block leading-none">
      <span className={cx("block font-display text-[26px] font-medium tracking-[0.01em]", light ? "text-ivory" : "text-ink")}>{name}</span>
      <span className={cx("mt-1.5 block text-[9.5px] font-semibold uppercase tracking-[0.34em]", light ? "text-champagne" : "text-muted")}>
        Skincare · Makeup
      </span>
    </span>
  );
}

export function SiteHeader({ name }: { name: string }) {
  return (
    <header className="border-b border-line bg-ivory">
      <Container className="flex h-[76px] items-center justify-between gap-4">
        <Link href="/turnos">
          <Logo name={name} />
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-5 text-xs font-semibold uppercase tracking-[0.16em] sm:gap-8">
          <Link href="/turnos/estetica" className="hidden py-3 transition-colors hover:text-accent sm:inline">
            Skincare
          </Link>
          <Link href="/turnos/maquillaje" className="hidden py-3 transition-colors hover:text-accent sm:inline">
            Makeup
          </Link>
          <Link
            href="/turnos/estetica"
            className="inline-flex min-h-11 items-center rounded-[3px] bg-espresso px-4 text-ivory transition-colors hover:bg-espresso-soft sm:px-5"
          >
            Reservar
          </Link>
        </nav>
      </Container>
    </header>
  );
}

export function SiteFooter({ name, zone, whatsapp }: { name: string; zone: string; whatsapp: ReactNode }) {
  return (
    <footer className="border-t border-line bg-ivory">
      <Container className="py-14">
        <div className="grid gap-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-4">
            <Logo name={name} />
            <p className="max-w-xs text-sm leading-relaxed text-muted">Cosmetología y maquillaje profesional en {zone}.</p>
          </div>
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-muted">Reservas</p>
            <ul className="space-y-1 text-[15px]">
              <li>
                <Link href="/turnos/estetica" className="inline-block py-1.5 hover:text-accent">
                  Tratamientos faciales
                </Link>
              </li>
              <li>
                <Link href="/turnos/maquillaje" className="inline-block py-1.5 hover:text-accent">
                  Maquillaje y peinado
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-muted">Contacto</p>
            {whatsapp}
          </div>
        </div>
        <div className="mt-10 border-t border-line pt-6">
          <PrivacyNotice />
        </div>
      </Container>
    </footer>
  );
}

/**
 * Espacio para una foto real de Thalia. Sin foto muestra una composición tipográfica
 * sobria (nunca una imagen de stock ni un recuadro vacío).
 */
export function PhotoFrame({
  src,
  alt,
  className,
  label,
  monogram,
  dark = false,
  sizes = "(max-width: 768px) 100vw, 40vw",
  eager = false,
}: {
  src?: string;
  alt: string;
  className?: string;
  label?: string;
  monogram?: string;
  dark?: boolean;
  sizes?: string;
  eager?: boolean;
}) {
  return (
    <div className={cx("relative overflow-hidden border", dark ? "border-champagne/25 bg-espresso-soft" : "border-line bg-sand", className)}>
      {src ? (
        // Las fotos vienen de /api/media con caché larga; img simple evita una segunda optimización.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : "auto"}
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <div className={cx("absolute inset-3.5 flex flex-col items-center justify-center border text-center", dark ? "border-champagne/20" : "border-champagne")}>
          {monogram && <span className={cx("font-display text-7xl font-medium sm:text-8xl", dark ? "text-champagne" : "text-[#94776d]")}>{monogram}</span>}
          {label && <span className={cx("mt-3 px-4 text-[10.5px] font-semibold uppercase tracking-[0.24em]", dark ? "text-champagne/70" : "text-muted")}>{label}</span>}
        </div>
      )}
    </div>
  );
}

/** Separador de sección con número editorial ("01 — Skincare") y título. */
export function SectionHead({
  number,
  eyebrow,
  title,
  aside,
  dark = false,
  id,
}: {
  number?: string;
  eyebrow: string;
  title: ReactNode;
  aside?: ReactNode;
  dark?: boolean;
  id?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-3 border-b pb-5 sm:flex-row sm:items-end sm:justify-between", dark ? "border-champagne/40" : "border-espresso")}>
      <div>
        <p className={cx("flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em]", dark ? "text-champagne" : "text-accent")}>
          {number && (
            <>
              <span className="font-display text-sm tracking-normal">{number}</span>
              <span aria-hidden className={cx("h-px w-8", dark ? "bg-champagne/50" : "bg-champagne")} />
            </>
          )}
          {eyebrow}
        </p>
        <h2 id={id} className={cx("mt-3 font-display text-4xl font-medium leading-none sm:text-[44px]", dark && "text-ivory")}>
          {title}
        </h2>
      </div>
      {aside && <div className={cx("text-[13px]", dark ? "text-champagne" : "text-muted")}>{aside}</div>}
    </div>
  );
}

