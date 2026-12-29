import Link from "next/link";
import { requireAdmin } from "@/server/auth";
import { loadGiftTemplate } from "@/server/giftCards";
import { GiftTemplateEditor } from "./GiftTemplateEditor";

export const metadata = { title: "Diseño de la gift card" };

export default async function GiftCardTemplatePage() {
  await requireAdmin();
  const template = await loadGiftTemplate();
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/panel/configuracion" className="text-sm text-accent underline-offset-4 hover:underline">
          ← Configuración
        </Link>
        <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Diseño de la gift card</h1>
        <p className="text-sm text-muted">
          Así se ven las gift cards que emitís desde{" "}
          <Link href="/panel/gift-cards" className="text-accent underline underline-offset-4">
            Gift cards
          </Link>
          . Cada tarjeta guarda el diseño con que se hizo: cambiarlo no modifica las ya entregadas.
        </p>
      </div>
      <GiftTemplateEditor initial={template} />
    </div>
  );
}
