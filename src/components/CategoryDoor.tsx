import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { CategoryDoorLook } from "@/lib/domain/categories";
import { rgba } from "@/lib/domain/giftCards";

/**
 * Tarjeta de acceso a una categoría de /turnos: foto de fondo con una capa de color y un
 * velo para que el texto se lea sobre cualquier foto. `size` fuerza el tamaño de celular
 * o de compu (para la vista previa del panel); `preview` la dibuja sin enlace.
 */
export function CategoryDoor({
  href,
  number,
  eyebrow,
  title,
  text,
  cta,
  look,
  size = "auto",
  preview = false,
}: {
  href: string;
  number: string;
  eyebrow: string;
  title: ReactNode;
  text: string;
  cta: string;
  look: CategoryDoorLook;
  size?: "auto" | "mobile" | "desktop";
  preview?: boolean;
}) {
  const { dark } = look;
  const box = { auto: "min-h-[360px] p-8 sm:min-h-[440px] sm:p-11", mobile: "min-h-[360px] p-8", desktop: "min-h-[440px] p-11" }[size];
  const h2 = { auto: "text-[40px] sm:text-[46px]", mobile: "text-[40px]", desktop: "text-[46px]" }[size];
  const className =
    "group relative isolate flex flex-col justify-end overflow-hidden " + box + " " + (dark ? "bg-espresso text-ivory" : "bg-paper text-ink");
  const body = (
    <>
      <Image
        src={look.src}
        alt={look.alt}
        fill
        sizes={size === "auto" ? "(max-width: 768px) 100vw, 50vw" : size === "mobile" ? "360px" : "600px"}
        style={{ objectPosition: look.position }}
        className="-z-10 object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
      />
      {/* Capa de color (se aclara un poco al pasar el mouse) y velo para el texto. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-(--veil) transition-opacity duration-700 group-hover:opacity-[calc(var(--veil)-0.1)]"
        style={{ background: look.overlayColor, "--veil": look.overlayOpacity / 100 } as CSSProperties}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{ background: `linear-gradient(to top, ${rgba(look.overlayColor, dark ? 0.85 : 0.9)} 0%, ${rgba(look.overlayColor, dark ? 0.3 : 0.4)} 50%, ${rgba(look.overlayColor, 0)} 100%)` }}
      />
      <p className={"flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] " + (dark ? "text-champagne" : "text-accent")}>
        <span className="font-display text-sm tracking-normal">{number}</span>
        <span aria-hidden className={"h-px w-8 " + (dark ? "bg-champagne/50" : "bg-champagne")} />
        {eyebrow}
      </p>
      <h2 className={"mt-4 font-display font-medium leading-none " + h2 + " " + (dark ? "[&_em]:text-champagne!" : "")}>{title}</h2>
      <p className={"mt-4 max-w-[26em] text-[15px] font-medium leading-relaxed " + (dark ? "text-[#eee2de]" : "text-ink")}>{text}</p>
      <span className="mt-7 inline-flex w-fit items-center gap-2 border-b border-current pb-1 text-[12.5px] font-semibold uppercase tracking-[0.15em]">
        {cta}
        <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
          →
        </span>
      </span>
    </>
  );
  return preview ? (
    <div className={className} aria-hidden>
      {body}
    </div>
  ) : (
    <Link href={href} className={className}>
      {body}
    </Link>
  );
}

/** Textos fijos de las dos tarjetas (los usan /turnos y la vista previa del panel). */
export const CATEGORY_DOORS = {
  skincare: {
    href: "/turnos/estetica",
    number: "01",
    eyebrow: "Skincare",
    title: (
      <>
        Tratamientos <em>faciales</em>
      </>
    ),
    text: "Limpiezas profundas, dermaplaning, dermapen, peelings y protocolos para cada tipo de piel. Elegí el día y el horario y reservá con seña.",
    cta: "Ver tratamientos",
  },
  makeup: {
    href: "/turnos/maquillaje",
    number: "02",
    eyebrow: "Makeup",
    title: (
      <>
        Maquillaje <em>&amp; peinado</em>
      </>
    ),
    text: "Para novias, quinceañeras, eventos y producciones. Contame la fecha y te confirmo si la tengo disponible.",
    cta: "Solicitar fecha",
  },
} as const;
