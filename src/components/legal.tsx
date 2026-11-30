import type { ReactNode } from "react";
import { Alert } from "./ui";

// Piezas compartidas de las páginas legales (privacidad y términos).

export function DraftNotice() {
  return (
    <Alert tone="warn" title="BORRADOR – revisar con un profesional">
      Este texto describe lo que hace hoy el sistema de turnos, pero no fue revisado por un abogado. No reemplaza asesoramiento legal.
    </Alert>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-xl">{title}</h2>
      <div className="space-y-2 text-[15px] leading-relaxed text-ink/90 [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </section>
  );
}
