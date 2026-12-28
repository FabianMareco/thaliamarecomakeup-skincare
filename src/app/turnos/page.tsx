import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Container, PhotoFrame } from "@/components/editorial";
import { WhatsAppButton } from "@/components/site";
import { ButtonLink } from "@/components/ui";
import { formatARS } from "@/lib/domain/money";
import { avatarUrl, GALLERY_KINDS, galleryItems, siteMediaUrl } from "@/lib/domain/siteMedia";
import { listServices } from "@/server/repo/services";
import { getTenant } from "@/server/repo/tenant";
import { getGallerySettings, listSiteMedia } from "@/server/siteMedia";
import { GalleryStrip } from "@/components/GalleryStrip";
import { AboutEyebrow, AboutVideo } from "@/components/AboutVideo";
import { SocialLinks } from "@/components/Social";
import { ReviewsWall } from "@/components/Reviews";
import { ABOUT_TEXT } from "@/lib/domain/about";
import { WA_MESSAGES } from "@/lib/domain/whatsappMessages";
import { toPublicReview } from "@/lib/domain/reviews";
import { ensureGoogleReviewsImported, getReviewSettings, publicReviews } from "@/server/reviews";

export const metadata: Metadata = {
  title: "Reservá tu turno",
  description: "Reservá online tu tratamiento facial o pedí tu fecha de maquillaje y peinado con Thalia Mareco, en Zona Tribunales, CABA.",
  alternates: { canonical: "/turnos" },
};

export default async function TurnosPage() {
  await ensureGoogleReviewsImported();
  const [tenant, skincare, makeup, media, gallerySettings, reviews, reviewSettings] = await Promise.all([
    getTenant(),
    listServices({ line: "skincare", activeOnly: true }),
    listServices({ line: "makeup", activeOnly: true }),
    listSiteMedia(),
    getGallerySettings(),
    publicReviews(500),
    getReviewSettings(),
  ]);
  // Galerías que Thalia habilitó desde el panel y que tienen fotos.
  const galleries = GALLERY_KINDS.map((kind) => ({ kind, items: gallerySettings[kind] ? media.filter((m) => m.kind === kind) : [] })).filter(
    (g) => g.items.length > 0,
  );
  const photo = media.find((m) => m.kind === "portrait");
  const avatar = avatarUrl(gallerySettings, media.find((m) => m.kind === "avatar"));
  const studio = media.filter((m) => m.kind === "studio");
  const [first, ...rest] = tenant.name.split(" ");
  const makeupKinds = new Set(makeup.map((s) => s.category)).size;

  return (
    <>
      {/* Portada */}
      <Container className="grid items-center gap-12 py-12 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16 lg:py-20">
        <div className="animate-reveal">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Cosmetología &amp; maquillaje · {tenant.publicZone}</p>
          <h1 className="mt-5 font-display text-[64px] font-medium leading-[0.92] tracking-[-0.015em] sm:text-[88px] lg:text-[104px]">
            {first}
            {rest.length > 0 && (
              <>
                <br />
                <em>{rest.join(" ")}</em>
              </>
            )}
          </h1>
          <p className="mt-6 max-w-[30em] text-[17px] leading-relaxed text-muted">
            Tratamientos faciales personalizados y maquillaje profesional para eventos, novias, quinceañeras y producciones.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/turnos/estetica">Reservar tratamiento</ButtonLink>
            <ButtonLink href="/turnos/maquillaje" variant="secondary">
              Solicitar fecha de makeup
            </ButtonLink>
          </div>
          <dl className="mt-11 flex flex-wrap gap-x-10 gap-y-4 border-t border-line pt-6 text-[13px] text-muted">
            {skincare.length > 0 && (
              <div>
                <dt className="sr-only">Skincare</dt>
                <dd>
                  <span className="block font-display text-[28px] font-medium leading-tight text-ink">{skincare.length}</span>
                  servicios de skincare
                </dd>
              </div>
            )}
            {makeupKinds > 0 && (
              <div>
                <dt className="sr-only">Makeup</dt>
                <dd>
                  <span className="block font-display text-[28px] font-medium leading-tight text-ink">{makeupKinds}</span>
                  tipos de servicios de maquillaje
                </dd>
              </div>
            )}
            <div>
              <dt className="sr-only">Reservas</dt>
              <dd>
                <span className="block font-display text-[28px] font-medium leading-tight text-ink">Online</span>
                reservá cuando quieras
              </dd>
            </div>
          </dl>
        </div>
        <PhotoFrame
          src={photo ? siteMediaUrl(photo) : undefined}
          alt={photo?.alt || tenant.name}
          monogram={tenant.name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)}
          label={tenant.name}
          marquee={["Skincare & Makeup", "Thalia Mareco", "Cosmetología", "Maquillaje profesional", "Tratamientos faciales", "Novias & eventos"]}
          eager
          className="aspect-[4/5] w-full animate-fade lg:max-w-none"
        />
      </Container>

      {/* Accesos */}
      <Container>
        <div className="grid border border-line md:grid-cols-2">
          <Door
            href="/turnos/estetica"
            number="01"
            eyebrow="Skincare"
            title={
              <>
                Tratamientos <em>faciales</em>
              </>
            }
            text="Limpiezas profundas, dermaplaning, dermapen, peelings y protocolos para cada tipo de piel. Elegí el día y el horario y reservá con seña."
            cta="Ver tratamientos"
            image="/images/turnos/tratamientos-faciales.jpg"
          />
          <Door
            dark
            href="/turnos/maquillaje"
            number="02"
            eyebrow="Makeup"
            title={
              <>
                Maquillaje <em>&amp; peinado</em>
              </>
            }
            text="Para novias, quinceañeras, eventos y producciones. Contame la fecha y te confirmo si la tengo disponible."
            cta="Solicitar fecha"
            image="/images/turnos/maquillaje-y-peinado.jpg"
          />
        </div>
      </Container>

      {/* Quién soy */}
      <Container className="pt-16 sm:pt-20">
        <div className="grid items-center gap-8 border border-line bg-paper p-6 sm:grid-cols-[220px_1fr] sm:gap-10 sm:p-10 lg:grid-cols-[260px_1fr]">
          <AboutVideo className="mx-auto w-full max-w-[260px]" />
          <div>
            <AboutEyebrow avatar={avatar}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Quién soy</p>
              <h2 className="mt-3 font-display text-4xl font-medium leading-none sm:text-[44px]">
                Hola, soy <em>Thalia</em>
              </h2>
            </AboutEyebrow>
            <p className="mt-5 line-clamp-6 text-[16px] leading-relaxed text-muted sm:line-clamp-none">{ABOUT_TEXT}</p>
            <Link
              href="/turnos/sobre-mi"
              className="mt-6 inline-flex min-h-11 items-center gap-2 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-ink underline-offset-4 hover:text-accent hover:underline"
            >
              Conocé más sobre mí <span aria-hidden>→</span>
            </Link>
            <div className="mt-5 flex items-center gap-3 border-t border-line pt-5">
              <p className="text-[13px] text-muted">Seguime en mis redes</p>
              <SocialLinks />
            </div>
          </div>
        </div>
      </Container>

      {/* El estudio (solo con fotos reales subidas desde el panel). */}
      {studio.length > 0 && (
        <Container className="pt-16 sm:pt-20">
          <div className="flex items-end justify-between gap-4 border-b border-espresso pb-4">
            <h2 className="font-display text-4xl font-medium">
              El <em>estudio</em>
            </h2>
            <p className="text-[13px] text-muted">{tenant.publicZone}</p>
          </div>
          <div className="-mx-5 mt-6 flex snap-x scroll-px-5 gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0">
            {studio.map((m) => (
              <PhotoFrame key={m.id} src={siteMediaUrl(m)} alt={m.alt || "Estudio de Thalia"} className="aspect-[4/5] w-[72vw] shrink-0 snap-start sm:w-auto" />
            ))}
          </div>
        </Container>
      )}

      {/* Trabajos y resultados (habilitable desde el panel). */}
      {galleries.length > 0 && (
        <Container className="pt-16 sm:pt-20">
          <div className="flex items-end justify-between gap-4 border-b border-espresso pb-4">
            <h2 className="font-display text-4xl font-medium">
              Trabajos <em>&amp; resultados</em>
            </h2>
            <p className="text-[13px] text-muted">Deslizá para ver más</p>
          </div>
          <div className="mt-8 space-y-12">
            {galleries.map((g) => (
              <section key={g.kind} aria-label={g.kind === "skincare" ? "Resultados de skincare" : "Trabajos de makeup"}>
                <p className="mb-1 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">
                  <span className="font-display text-sm tracking-normal">{g.kind === "skincare" ? "01" : "02"}</span>
                  <span aria-hidden className="h-px w-8 bg-champagne" />
                  {g.kind === "skincare" ? "Skincare" : "Makeup"}
                </p>
                <GalleryStrip
                  label={g.kind === "skincare" ? "Resultados de skincare" : "Trabajos de makeup"}
                  items={galleryItems(g.items, g.kind === "skincare" ? "Resultado de un tratamiento facial" : "Maquillaje realizado por Thalia")}
                />
              </section>
            ))}
          </div>
        </Container>
      )}

      {/* Regalo */}
      <Container className="pt-16 sm:pt-20">
        <div className="grid items-center gap-8 rounded-[4px] bg-espresso p-8 text-ivory sm:p-12 md:grid-cols-[1.3fr_1fr]">
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-champagne">Gift card</p>
            <h2 className="font-display text-[40px] font-medium leading-none sm:text-5xl">
              Regalá una <em className="text-champagne!">experiencia</em>
            </h2>
            <p className="max-w-md text-[15px] leading-relaxed text-champagne/90">
              Un tratamiento facial o un maquillaje para una amiga, tu mamá o alguien especial. Lo armás en un minuto y te mando la tarjeta.
            </p>
          </div>
          <Link
            href="/turnos/regalar"
            className="inline-flex min-h-12 items-center justify-center gap-2 justify-self-start rounded-[3px] bg-ivory px-7 py-3 text-[12.5px] font-semibold uppercase tracking-[0.14em] text-espresso transition-colors hover:bg-champagne md:justify-self-end"
          >
            Regalar <span aria-hidden>→</span>
          </Link>
        </div>
      </Container>

      {/* Reseñas: las aprobadas por Thalia, y la invitación a dejar una. */}
      <Container className="pt-16 sm:pt-20">
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-espresso pb-4">
          <h2 className="font-display text-4xl font-medium">
            Lo que <em>dicen</em>
          </h2>
          {reviews.length > 0 && (
            <Link href="/turnos/resenas" className="text-[13px] text-muted underline-offset-4 hover:text-accent hover:underline">
              Ver todas
            </Link>
          )}
        </div>
        <ReviewsWall reviews={reviews.map(toPublicReview)} total={reviews.length} googleUrl={reviewSettings.googleUrl || undefined} />
      </Container>

      {/* Políticas */}
      <Container className="py-16 sm:py-20">
        <h2 className="sr-only">Políticas de reserva</h2>
        <div className="grid gap-10 md:grid-cols-3">
          <Policy n="i." eyebrow="Seña" title="Reservás con una seña">
            Faciales: {formatARS(tenant.skincare.depositAmount)} por transferencia. Maquillaje: {tenant.makeup.depositPercent} % del servicio, una vez
            coordinada la fecha (no se reintegra).
          </Policy>
          <Policy n="ii." eyebrow="Cambios" title={`${tenant.skincare.cancellationWindowHours} hs para reprogramar`}>
            En faciales, con {tenant.skincare.cancellationWindowHours} hs o más de anticipación elegís reintegro o nuevo turno. Con menos, la seña no
            se reintegra.
          </Policy>
          <Policy n="iii." eyebrow="Puntualidad" title="Tu horario es tuyo">
            El estudio no tiene sala de espera y los turnos empiezan puntuales.
          </Policy>
        </div>
        <div className="mt-14 flex flex-col items-start gap-4 border-t border-line pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-display text-2xl">¿Tenés dudas antes de reservar?</p>
          <WhatsAppButton number={tenant.whatsappNumber} text={WA_MESSAGES.general} />
        </div>
      </Container>
    </>
  );
}

function Door({
  href,
  number,
  eyebrow,
  title,
  text,
  cta,
  image,
  dark = false,
}: {
  href: string;
  number: string;
  eyebrow: string;
  title: React.ReactNode;
  text: string;
  cta: string;
  image: string;
  dark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={
        "group relative isolate flex min-h-[360px] flex-col justify-end overflow-hidden p-8 sm:min-h-[440px] sm:p-11 " +
        (dark ? "bg-espresso text-ivory" : "bg-paper text-ink")
      }
    >
      <Image
        src={image}
        alt=""
        fill
        sizes="(max-width: 768px) 100vw, 50vw"
        className={
          "-z-10 object-cover transition-[transform,opacity] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] " +
          (dark ? "opacity-40 group-hover:opacity-50" : "opacity-50 group-hover:opacity-60")
        }
      />
      {/* Velo para que el texto se lea sobre cualquier foto. */}
      <div
        aria-hidden
        className={"-z-10 absolute inset-0 " + (dark ? "bg-linear-to-t from-espresso/85 via-espresso/30 to-transparent" : "bg-linear-to-t from-paper/90 via-paper/40 to-transparent")}
      />
      <p className={"flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] " + (dark ? "text-champagne" : "text-accent")}>
        <span className="font-display text-sm tracking-normal">{number}</span>
        <span aria-hidden className={"h-px w-8 " + (dark ? "bg-champagne/50" : "bg-champagne")} />
        {eyebrow}
      </p>
      <h2 className={"mt-4 font-display text-[40px] font-medium leading-none sm:text-[46px] " + (dark ? "[&_em]:text-champagne!" : "")}>{title}</h2>
      <p className={"mt-4 max-w-[26em] text-[15px] font-medium leading-relaxed " + (dark ? "text-[#eee2de]" : "text-ink")}>{text}</p>
      <span className="mt-7 inline-flex w-fit items-center gap-2 border-b border-current pb-1 text-[12.5px] font-semibold uppercase tracking-[0.15em]">
        {cta}
        <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
          →
        </span>
      </span>
    </Link>
  );
}

function Policy({ n, eyebrow, title, children }: { n: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">
        <span className="font-display text-sm tracking-normal">{n}</span>
        <span aria-hidden className="h-px w-8 bg-champagne" />
        {eyebrow}
      </p>
      <h3 className="mt-4 font-display text-[26px] font-medium leading-tight">{title}</h3>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">{children}</p>
    </div>
  );
}
