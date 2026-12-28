import type { Metadata } from "next";
import Link from "next/link";
import { DraftNotice, LegalSection } from "@/components/legal";
import { PageTitle } from "@/components/ui";
import { displayPhone, waLink } from "@/lib/domain/phone";
import { getTenant } from "@/server/repo/tenant";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: "Qué datos pide el sistema de turnos, para qué se usan, con quién se comparten y cómo pedir su acceso o eliminación.",
};

// Basada en lo que el sistema guarda de verdad (ver src/lib/domain/types.ts).
export default async function PrivacidadPage() {
  const t = await getTenant();
  const wa = t.whatsappNumber;
  return (
    <article className="mx-auto w-full max-w-2xl space-y-8 px-5 py-12 sm:py-16">
      <PageTitle eyebrow="Legal" title="Política de privacidad" />
      <DraftNotice />

      <LegalSection title="Quién es responsable de tus datos">
        <p>
          {t.name} ({t.bankTransfer.holderName}), {t.publicZone}. Para cualquier consulta sobre tus datos podés escribir por WhatsApp al{" "}
          <a className="underline" href={waLink(wa)} target="_blank" rel="noopener noreferrer">
            {displayPhone(wa)}
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Qué datos pedimos">
        <ul>
          <li>Para reservar o solicitar una fecha: nombre y apellido, WhatsApp y email.</li>
          <li>En tratamientos faciales: si es tu primera vez.</li>
          <li>En maquillaje: fecha y horario del evento, cantidad de personas, si es en el estudio o a domicilio (con la dirección o el barrio), comentarios y la fecha preferida para la prueba.</li>
          <li>Para la seña: el comprobante de la transferencia (imagen o PDF) y el nombre del titular de la cuenta desde la que transferiste.</li>
          <li>Si pedís un reintegro: el alias o CBU/CVU donde querés recibirlo.</li>
          <li>Si dejás una reseña: el nombre que elijas, el servicio, la puntuación y tu texto. Se publica solo si Thalia la aprueba y podés pedir que se borre cuando quieras.</li>
          <li>Datos de la reserva: tratamiento, fecha, precio, seña, asistencia y las notas que Thalia agregue para atenderte.</li>
          <li>Datos técnicos: una versión cifrada (no reversible) de tu dirección IP, que se usa solo para evitar abusos del formulario.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Para qué los usamos">
        <ul>
          <li>Gestionar tu reserva: confirmarla, verificar la seña, reprogramarla o cancelarla.</li>
          <li>Enviarte avisos sobre tu turno por email (confirmación y recordatorios) y, si hace falta, escribirte por WhatsApp.</li>
          <li>Llevar el historial de tus tratamientos para atenderte mejor.</li>
          <li>Proteger el sistema contra el spam y los usos indebidos.</li>
        </ul>
        <p>No usamos tus datos para publicidad ni los vendemos.</p>
      </LegalSection>

      <LegalSection title="Con quién se comparten">
        <p>Solo con los servicios necesarios para que el sistema funcione:</p>
        <ul>
          <li>Google Firebase: base de datos donde se guardan las reservas y los comprobantes, y el inicio de sesión del panel de Thalia.</li>
          <li>Vercel: el servidor donde funciona la página.</li>
          <li>Gmail (Google): el envío de los emails sobre tu reserva.</li>
          <li>Sentry: el aviso de errores técnicos de la página. Antes de enviarse, se quitan emails, teléfonos, la IP y los links de tu reserva.</li>
          <li>Vercel Web Analytics: estadísticas anónimas de visitas (qué páginas se ven, desde qué tipo de dispositivo y de dónde llega la visita). No usa cookies ni identifica a las personas, y no registra los links de tu reserva.</li>
        </ul>
        <p>Estos servicios pueden guardar la información en servidores fuera de la Argentina.</p>
      </LegalSection>

      <LegalSection title="Cookies">
        <p>
          La página no usa cookies de publicidad ni de medición: las estadísticas de visitas funcionan sin cookies. La única cookie es la de inicio de
          sesión del panel de Thalia, que es necesaria para que funcione.
        </p>
      </LegalSection>

      <LegalSection title="Cuánto tiempo los guardamos">
        <p>
          Los datos de tus reservas y comprobantes se guardan mientras sean necesarios para gestionar tus turnos y llevar tu historial. Podés pedir que se
          eliminen en cualquier momento.
        </p>
      </LegalSection>

      <LegalSection title="Tus derechos">
        <p>
          Podés pedir acceso, rectificación, actualización o supresión de tus datos escribiendo por WhatsApp al {displayPhone(wa)}. Se responde dentro de
          los plazos de la Ley 25.326 de Protección de Datos Personales.
        </p>
        <p>
          La Agencia de Acceso a la Información Pública (AAIP), en su carácter de órgano de control de la Ley 25.326, tiene la atribución de atender las
          denuncias y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de
          protección de datos personales.
        </p>
      </LegalSection>

      <p className="text-sm text-muted">
        Ver también los{" "}
        <Link className="underline" href="/turnos/terminos">
          términos y condiciones de reserva
        </Link>
        .
      </p>
    </article>
  );
}
