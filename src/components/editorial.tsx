import Link from "next/link";
import { SocialLinks } from "./Social";
import type { CSSProperties, ReactNode } from "react";
import { PrivacyNotice } from "./site";
import { cx } from "./ui";

// Piezas editoriales del sitio público: encabezado, pie, contenedor y espacios para fotos.

/** La web sale el 1/1/2027: el © nunca muestra un año anterior, y después sigue al año en curso. */
const LAUNCH_YEAR = 2027;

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
          <Link href="/turnos/sobre-mi" className="hidden py-3 transition-colors hover:text-accent md:inline">
            Sobre mí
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
              <li>
                <Link href="/turnos/sobre-mi" className="inline-block py-1.5 hover:text-accent">
                  Sobre mí
                </Link>
              </li>
              <li>
                <Link href="/turnos/resenas" className="inline-block py-1.5 hover:text-accent">
                  Reseñas
                </Link>
              </li>
              <li>
                <Link href="/turnos/regalar" className="inline-block py-1.5 hover:text-accent">
                  Regalá una experiencia
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-muted">Contacto</p>
            {whatsapp}
            <p className="mb-2 mt-6 text-[11px] font-semibold uppercase tracking-[0.24em] text-muted">Seguime</p>
            <SocialLinks labels className="flex-col items-start gap-0" />
          </div>
        </div>
        <div className="mt-10 border-t border-line pt-6">
          <PrivacyNotice />
        </div>
        {/* Firma del sitio */}
        <div className="mt-6 flex flex-col gap-2 border-t border-line pt-5 text-[12px] leading-relaxed text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {Math.max(new Date().getFullYear(), LAUNCH_YEAR)} Thalía Mareco. Todos los derechos reservados.</p>
          <p>
            Desarrollado por{" "}
            <a
              href="https://solucionesdigitalesamedida.vercel.app"
              target="_blank"
              rel="noopener"
              className="font-semibold text-ink underline-offset-4 hover:text-accent hover:underline"
            >
              Soluciones Digitales a Medida
            </a>{" "}
            · Fabián Mareco, Full Stack Web Developer
          </p>
        </div>
      </Container>
    </footer>
  );
}

/**
 * Espacio para una foto real de Thalía. Sin foto muestra una composición tipográfica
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
  marquee,
}: {
  /** Frases que pasan en cintas animadas cuando todavía no hay foto. */
  marquee?: string[];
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
      ) : marquee?.length ? (
        <MarqueeFill phrases={marquee} monogram={monogram} label={label} />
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


/** Cintas de texto en direcciones alternadas, con el monograma al centro. Decorativo. */
/**
 * Cintas de frases que se desplazan (fondo animado del retrato sin foto). `repeat` duplica
 * las cintas para cubrir superficies altas (el fondo del ingreso al panel).
 */
export function MarqueeFill({
  phrases,
  monogram,
  label,
  repeat = 1,
  className = "absolute inset-3.5 overflow-hidden border border-champagne",
}: {
  phrases: string[];
  monogram?: string;
  label?: string;
  repeat?: number;
  className?: string;
}) {
  const base = [
    { style: "font-display text-[44px] italic text-rosewood-dark/80", speed: "46s" },
    { style: "text-[11px] font-semibold uppercase tracking-[0.32em] text-taupe", speed: "30s" },
    { style: "font-display text-[56px] font-medium text-transparent [-webkit-text-stroke:1px_#a77c79]", speed: "58s" },
    { style: "text-[11px] font-semibold uppercase tracking-[0.32em] text-taupe", speed: "34s" },
    { style: "font-display text-[44px] text-espresso/70", speed: "50s" },
    { style: "text-[11px] font-semibold uppercase tracking-[0.32em] text-taupe", speed: "28s" },
    { style: "font-display text-[56px] italic font-medium text-transparent [-webkit-text-stroke:1px_#a77c79]", speed: "62s" },
    { style: "text-[11px] font-semibold uppercase tracking-[0.32em] text-taupe", speed: "36s" },
    { style: "font-display text-[44px] text-rosewood-dark/80", speed: "48s" },
  ];
  const rows = Array.from({ length: repeat }, () => base).flat();
  return (
    <div aria-hidden className={className}>
      <div className="absolute inset-0 flex flex-col justify-center gap-3 py-4">
        {rows.map((r, i) => {
          // Cada cinta arranca en otra frase para que no se lean todas iguales.
          const list = [...phrases.slice(i % phrases.length), ...phrases.slice(0, i % phrases.length)];
          const run = (k: string) => (
            <span key={k} className={cx("flex shrink-0 items-center whitespace-nowrap leading-none", r.style)}>
              {list.map((p, j) => (
                <span key={j} className="flex items-center">
                  <span className="px-4">{p}</span>
                  <span className="text-[0.5em] text-champagne">●</span>
                </span>
              ))}
            </span>
          );
          return (
            <div key={i} className="marquee-track" data-dir={i % 2 ? "right" : "left"} style={{ "--marquee-speed": r.speed } as CSSProperties}>
              {run("a")}
              {run("b")}
            </div>
          );
        })}
      </div>
      {monogram && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex flex-col items-center border border-champagne bg-ivory/90 px-9 py-6 text-center shadow-[0_10px_40px_-20px_rgba(48,39,36,0.45)] backdrop-blur-[2px]">
            <span className="font-display text-7xl font-medium leading-none text-[#94776d] sm:text-8xl">{monogram}</span>
            {label && <span className="mt-3 text-[10.5px] font-semibold uppercase tracking-[0.24em] text-muted">{label}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
