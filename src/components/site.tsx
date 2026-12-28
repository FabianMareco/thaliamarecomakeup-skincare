import Link from "next/link";
import { waLink } from "@/lib/domain/phone";
import { cx } from "./ui";

const WA_ICON = (
  <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 fill-current">
    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.6 4c1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.8-1.2.2-.6.2-1.1.1-1.2l-.5-.3Z" />
  </svg>
);

/** Botón de WhatsApp en el lenguaje del sitio (borde fino, ícono de línea). */
export function WhatsAppButton({
  number,
  text,
  label = "Escribime por WhatsApp",
  className,
  dark = false,
}: {
  number: string;
  text?: string;
  label?: string;
  className?: string;
  dark?: boolean;
}) {
  return (
    <a
      href={waLink(number, text)}
      target="_blank"
      rel="noopener noreferrer"
      className={cx(
        "inline-flex min-h-12 items-center justify-center gap-2.5 rounded-[3px] border px-6 py-3 text-[12.5px] font-semibold uppercase tracking-[0.14em] transition-colors",
        dark ? "border-champagne/50 text-ivory hover:border-ivory hover:bg-espresso-soft" : "border-espresso/25 text-ink hover:border-espresso hover:bg-paper",
        className,
      )}
    >
      {WA_ICON}
      {label}
    </a>
  );
}

/** Link discreto de WhatsApp (pie de página). */
export function WhatsAppLink({ number, text, label = "Escribime por WhatsApp" }: { number: string; text?: string; label?: string }) {
  return (
    <a href={waLink(number, text)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2.5 py-1.5 text-[15px] hover:text-accent">
      {WA_ICON}
      {label}
    </a>
  );
}

export function PrivacyNotice({ className }: { className?: string }) {
  return (
    <p className={cx("text-xs leading-relaxed text-muted", className)}>
      Usamos tus datos (nombre, WhatsApp y email) solo para gestionar tu reserva y enviarte avisos sobre ella. No los vendemos ni los usamos
      para publicidad. Podés pedir acceso, rectificación o supresión escribiéndome por WhatsApp (Ley 25.326 de Protección de Datos Personales).{" "}
      <Link href="/turnos/privacidad" className="underline">
        Política de privacidad
      </Link>{" "}
      ·{" "}
      <Link href="/turnos/terminos" className="underline">
        Términos de reserva
      </Link>
    </p>
  );
}
