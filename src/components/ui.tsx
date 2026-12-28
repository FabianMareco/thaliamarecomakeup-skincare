import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// Componentes visuales básicos, compartidos por el sitio y el panel.
// Lenguaje "Editorial Luxury": esquinas apenas suavizadas, filetes finos en lugar de
// sombras, botones en versalitas espaciadas y foco siempre visible.

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-espresso text-ivory hover:bg-espresso-soft disabled:bg-espresso/35 disabled:text-ivory/90",
  secondary: "border border-espresso/25 bg-transparent text-espresso hover:border-espresso hover:bg-paper disabled:opacity-45",
  ghost: "text-accent hover:bg-sand/70 disabled:opacity-45",
  danger: "border border-red-300 bg-paper text-red-800 hover:bg-red-50 disabled:opacity-45",
};

const btnBase =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-[3px] px-6 py-3 text-[13px] font-semibold uppercase tracking-[0.14em] transition-[background-color,border-color,color,transform] duration-200 ease-out active:scale-[0.985] disabled:cursor-not-allowed disabled:active:scale-100";

/** Clases del botón, para enlaces comunes (<a download>, wa.me) que no son <Link>. */
export function buttonClass(variant: Variant = "primary", className?: string): string {
  return cx(btnBase, variants[variant], className);
}

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button className={cx(btnBase, variants[variant], className)} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(btnBase, variants[variant], className)} {...props} />;
}

export function Card({ className, ...props }: ComponentProps<"div">) {
  return <div className={cx("rounded-[4px] border border-line bg-paper p-5", className)} {...props} />;
}

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: "neutral" | "accent" | "warn" | "ok" | "danger" | "info";
  children: ReactNode;
  className?: string;
}) {
  const tones = {
    neutral: "bg-sand text-ink",
    accent: "bg-blush text-accent-dark",
    warn: "bg-amber-100 text-amber-900",
    ok: "bg-emerald-100 text-emerald-900",
    danger: "bg-red-100 text-red-800",
    info: "bg-sky-100 text-sky-900",
  };
  return (
    <span className={cx("inline-flex items-center rounded-[2px] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.08em]", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Alert({ tone = "info", title, children }: { tone?: "info" | "warn" | "danger" | "ok"; title?: string; children: ReactNode }) {
  const tones = {
    info: "border-sky-700/40 bg-sky-50/70 text-sky-950",
    warn: "border-amber-600/50 bg-amber-50/80 text-amber-950",
    danger: "border-red-700/50 bg-red-50/80 text-red-900",
    ok: "border-emerald-700/50 bg-emerald-50/80 text-emerald-950",
  };
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx("animate-fade rounded-[3px] border-l-2 px-4 py-3.5 text-sm leading-relaxed", tones[tone])}
    >
      {title && <p className="mb-1 font-semibold">{title}</p>}
      {children}
    </div>
  );
}

export function Field({ label, hint, error, htmlFor, children }: { label: string; hint?: string; error?: string; htmlFor?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[13px] font-semibold tracking-[0.02em] text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs leading-relaxed text-muted">{hint}</p>}
      {error && <p className="text-xs text-red-800">{error}</p>}
    </div>
  );
}

const inputBase =
  "block w-full rounded-[3px] border border-line bg-paper px-4 py-3 text-base text-ink transition-[border-color,box-shadow] duration-150 placeholder:text-muted/70 hover:border-champagne focus:border-espresso focus:outline-none focus:ring-1 focus:ring-espresso/40";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cx(inputBase, className)} {...props} />;
}

// La flecha del select es una imagen de fondo (clase .select-arrow en globals.css).
const selectArrow = "select-arrow appearance-none pr-11";

export function Select({ className, ...props }: ComponentProps<"select">) {
  return <select className={cx(inputBase, selectArrow, className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cx(inputBase, "min-h-24 leading-relaxed", className)} {...props} />;
}

/** Sobretítulo en versalitas espaciadas (opcionalmente con número editorial: "01"). */
export function Eyebrow({ number, children, className }: { number?: string; children: ReactNode; className?: string }) {
  return (
    <p className={cx("flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-accent", className)}>
      {number && (
        <>
          <span className="font-display text-sm tracking-normal">{number}</span>
          <span aria-hidden className="h-px w-8 bg-champagne" />
        </>
      )}
      <span>{children}</span>
    </p>
  );
}

export function PageTitle({ eyebrow, title, children }: { eyebrow?: string; title: ReactNode; children?: ReactNode }) {
  return (
    <header className="animate-reveal space-y-4">
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h1 className="font-display text-[2.6rem] font-medium leading-[1.02] tracking-[-0.01em] sm:text-5xl">{title}</h1>
      {children && <div className="max-w-xl text-[15px] leading-relaxed text-muted">{children}</div>}
    </header>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-[15px]">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}
