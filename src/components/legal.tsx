import type { ReactNode } from "react";

// Piezas compartidas de las páginas legales (privacidad y términos).

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-display text-xl">{title}</h2>
      <div className="space-y-2 text-[15px] leading-relaxed text-ink/90 [&_li]:ml-5 [&_li]:list-disc">{children}</div>
    </section>
  );
}
