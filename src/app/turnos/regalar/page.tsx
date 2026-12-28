import type { Metadata } from "next";
import { Container } from "@/components/editorial";
import { PageTitle } from "@/components/ui";
import { formatARS } from "@/lib/domain/money";
import { listServices } from "@/server/repo/services";
import { loadTenant } from "@/server/repo/tenant";
import { GiftForm, type GiftOption } from "./GiftForm";

export const metadata: Metadata = {
  title: "Regalá una experiencia",
  description: "Regalale a alguien especial un tratamiento facial o un maquillaje con Thalia Mareco.",
  alternates: { canonical: "/turnos/regalar" },
};

export default async function RegalarPage() {
  const [tenant, skincare, makeup] = await Promise.all([
    loadTenant(),
    listServices({ line: "skincare", activeOnly: true }),
    listServices({ line: "makeup", activeOnly: true }),
  ]);
  const options: GiftOption[] = [
    ...skincare.map((s) => ({ group: s.category || "Tratamientos faciales", name: s.name, price: formatARS(s.price) })),
    ...makeup.map((s) => ({ group: "Maquillaje", name: s.name, price: `desde ${formatARS(s.price)}` })),
  ];
  return (
    <Container className="grid gap-10 py-12 sm:py-16 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14">
      <div className="space-y-8">
        <PageTitle
          eyebrow="Gift card"
          title={
            <>
              Regalá una <em>experiencia</em>
            </>
          }
        >
          Un tratamiento facial o un maquillaje para alguien especial: cumpleaños, aniversario, Día de la Madre o porque sí.
        </PageTitle>
        <ol className="space-y-5 border-t border-line pt-8">
          {[
            ["Elegís el regalo", "Un servicio puntual, o dejás que Thalia recomiende el ideal."],
            ["Lo pedís por WhatsApp", "Se abre el chat con tu pedido listo. Thalia te pasa el pago y los detalles."],
            ["Recibís la tarjeta", "Digital para mandar por WhatsApp, o impresa para entregar en mano."],
            ["La persona reserva", "Escribe a Thalia con su tarjeta y elige el día que le quede cómodo."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span className="font-display text-3xl leading-none text-accent">{String(i + 1).padStart(2, "0")}</span>
              <span>
                <span className="block text-[15px] font-semibold">{t}</span>
                <span className="text-[14px] leading-relaxed text-muted">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="self-start rounded-[4px] border border-line bg-paper p-6 sm:p-9">
        <GiftForm options={options} whatsapp={tenant.whatsappNumber} />
      </div>
    </Container>
  );
}
