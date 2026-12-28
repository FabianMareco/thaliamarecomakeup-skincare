import type { Metadata } from "next";
import { WhatsAppButton } from "@/components/site";
import { WA_MESSAGES } from "@/lib/domain/whatsappMessages";
import { Container } from "@/components/editorial";
import { PageTitle } from "@/components/ui";
import { formatARS } from "@/lib/domain/money";
import { serviceImageOpacity, serviceImageUrl } from "@/lib/domain/serviceImage";
import { arDateStr } from "@/lib/domain/time";
import { listServices } from "@/server/repo/services";
import { publicGallery } from "@/server/siteMedia";
import { GalleryStrip } from "@/components/GalleryStrip";
import { galleryItems } from "@/lib/domain/siteMedia";
import { getTenant } from "@/server/repo/tenant";
import { BookingWizard } from "./BookingWizard";

export const metadata: Metadata = {
  title: "Tratamientos faciales",
  description: "Limpiezas profundas, dermaplaning, dermapen, peelings y más. Elegí el tratamiento, el día y el horario y reservá online con seña.",
  alternates: { canonical: "/turnos/estetica" },
};

export default async function EsteticaPage() {
  const [tenant, services, gallery] = await Promise.all([
    getTenant(),
    listServices({ line: "skincare", activeOnly: true }),
    publicGallery("skincare"),
  ]);
  return (
    <Container className="space-y-12 py-12 sm:py-16">
      <PageTitle
        eyebrow="01 · Skincare"
        title={
          <>
            Tratamientos <em>faciales</em>
          </>
        }
      >
        Elegí el tratamiento, el día y el horario. Para confirmar se abona una seña de {formatARS(tenant.skincare.depositAmount)} por
        transferencia; el saldo se paga en el turno.
      </PageTitle>
      <BookingWizard
        services={services.map((s) => ({
          id: s.id,
          name: s.name,
          category: s.category,
          description: s.description,
          badge: s.badge,
          price: s.price,
          durationMin: s.durationMin,
          modality: s.modality,
          imageUrl: serviceImageUrl(s),
          imageOpacity: serviceImageOpacity(s),
        }))}
        depositAmount={tenant.skincare.depositAmount}
        horizonDays={tenant.skincare.bookingHorizonDays}
        policy={tenant.policies.skincare}
        today={arDateStr(new Date())}
      />

      {gallery.length > 0 && (
        <section aria-labelledby="resultados" className="border-t border-line pt-12">
          <div className="mb-2 flex items-end justify-between gap-4">
            <h2 id="resultados" className="font-display text-4xl font-medium">
              <em>Resultados</em> reales
            </h2>
            <p className="text-[13px] text-muted">Deslizá para ver más</p>
          </div>
          <GalleryStrip label="Resultados de tratamientos faciales" items={galleryItems(gallery, "Resultado de un tratamiento facial")} />
        </section>
      )}

      <div className="flex flex-col items-start gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-display text-2xl">¿No sabés qué tratamiento elegir?</p>
        <WhatsAppButton number={tenant.whatsappNumber} text={WA_MESSAGES.skincare} />
      </div>
    </Container>
  );
}
