import type { Metadata } from "next";
import { AboutEyebrow, AboutVideo } from "@/components/AboutVideo";
import { Container } from "@/components/editorial";
import { SocialLinks } from "@/components/Social";
import { WhatsAppButton } from "@/components/site";
import { ButtonLink } from "@/components/ui";
import { ABOUT_HIGHLIGHTS, ABOUT_TEXT } from "@/lib/domain/about";
import { WA_MESSAGES } from "@/lib/domain/whatsappMessages";
import { getTenant } from "@/server/repo/tenant";
import { publicAvatarUrl } from "@/server/siteMedia";

export const metadata: Metadata = {
  title: "Sobre mí",
  description: "Thalía Mareco: maquilladora profesional con más de 6 años de experiencia y Técnica Cosmetóloga egresada de la UBA.",
  alternates: { canonical: "/turnos/sobre-mi" },
};

export default async function SobreMiPage() {
  const [avatar, tenant] = await Promise.all([publicAvatarUrl(), getTenant()]);
  return (
    <Container className="grid items-start gap-10 py-12 sm:py-16 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
      <AboutVideo className="mx-auto w-full max-w-[380px] lg:sticky lg:top-8" />
      <div className="animate-reveal">
        <AboutEyebrow avatar={avatar}>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Quién soy</p>
          <h1 className="mt-4 font-display text-[52px] font-medium leading-[0.95] sm:text-[68px]">
            Hola, soy <em>Thalía</em>
          </h1>
        </AboutEyebrow>
        <p className="mt-7 font-display text-[23px] leading-snug text-ink sm:text-[26px]">{ABOUT_TEXT}</p>
        <dl className="mt-10 grid gap-6 border-t border-line pt-7 sm:grid-cols-3">
          {ABOUT_HIGHLIGHTS.map((h) => (
            <div key={h.value}>
              <dt className="font-display text-[34px] font-medium leading-none text-ink">{h.value}</dt>
              <dd className="mt-2 text-[13px] leading-snug text-muted">{h.label}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/turnos/estetica">Reservar tratamiento</ButtonLink>
          <ButtonLink href="/turnos/maquillaje" variant="secondary">
            Solicitar fecha de makeup
          </ButtonLink>
        </div>
        <div className="mt-4">
          <WhatsAppButton number={tenant.whatsappNumber} text={WA_MESSAGES.about} />
        </div>
        <div className="mt-10 border-t border-line pt-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-accent">Seguime en mis redes</p>
          <p className="mt-2 text-[14px] text-muted">Mirá mis trabajos y novedades en Instagram y TikTok.</p>
          <SocialLinks className="mt-4" />
        </div>
      </div>
    </Container>
  );
}
