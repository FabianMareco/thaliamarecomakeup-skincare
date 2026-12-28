import type { Metadata } from "next";
import Link from "next/link";
import { DraftNotice, LegalSection } from "@/components/legal";
import { PageTitle } from "@/components/ui";
import { formatARS } from "@/lib/domain/money";
import { displayPhone } from "@/lib/domain/phone";
import { getTenant } from "@/server/repo/tenant";

export const metadata: Metadata = {
  title: "Términos y condiciones de reserva",
  description: "Cómo funcionan las reservas, las señas, las cancelaciones y las reprogramaciones de tratamientos faciales y maquillaje.",
};

// Los números salen de la configuración del panel, así que se mantienen al día solos.
export default async function TerminosPage() {
  const t = await getTenant();
  const sk = t.skincare;
  const mk = t.makeup;
  return (
    <article className="mx-auto w-full max-w-2xl space-y-8 px-5 py-12 sm:py-16">
      <PageTitle eyebrow="Legal" title="Términos y condiciones de reserva" />
      <DraftNotice />

      <LegalSection title="Tratamientos faciales">
        <p>{t.policies.skincare}</p>
        <ul>
          <li>
            Al reservar, el horario queda tomado y tenés {sk.receiptUploadMinutes} minutos para transferir la seña de {formatARS(sk.depositAmount)} y subir
            el comprobante. Si no llega a tiempo, el horario se libera.
          </li>
          <li>La reserva queda confirmada cuando Thalía verifica la transferencia. Te avisamos por email.</li>
          {sk.sameDayRequiresApproval && <li>Los turnos para el mismo día quedan sujetos a la aprobación de Thalía.</li>}
          <li>
            Desde el link de tu reserva podés reprogramarla{sk.maxSelfReschedules > 0 ? ` (hasta ${sk.maxSelfReschedules} ${sk.maxSelfReschedules === 1 ? "vez" : "veces"})` : ""} o cancelarla
            según la política de {sk.cancellationWindowHours} hs indicada arriba.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Maquillaje y peinado">
        <p>{t.policies.makeup}</p>
        <ul>
          <li>Enviar el formulario es una solicitud: la fecha queda reservada recién cuando Thalía la acepta y se acredita la seña.</li>
          <li>
            Una vez aceptada, tenés {mk.receiptUploadHours} horas para transferir la seña del {mk.depositPercent} % y subir el comprobante.
          </li>
          <li>El precio final, el horario y el viático (si es a domicilio) los confirma Thalía al aceptar la solicitud.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Precios y pagos">
        <ul>
          <li>Los precios publicados están en pesos argentinos y pueden actualizarse. Se respeta el precio vigente al momento de reservar.</li>
          <li>La seña se abona por transferencia bancaria a la cuenta indicada en la página de pago. El saldo se abona el día del turno o del evento.</li>
          <li>Los reintegros que correspondan se hacen por transferencia al alias o CBU/CVU que indiques.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Datos de contacto">
        <p>
          Para consultas, cambios o reclamos: WhatsApp {displayPhone(t.whatsappNumber)}. Cómo tratamos tus datos está explicado en la{" "}
          <Link className="underline" href="/turnos/privacidad">
            política de privacidad
          </Link>
          .
        </p>
      </LegalSection>
    </article>
  );
}
