import type { Metadata } from "next";
import { Container } from "@/components/editorial";
import { WhatsAppButton } from "@/components/site";
import { WA_MESSAGES } from "@/lib/domain/whatsappMessages";
import { cx } from "@/components/ui";
import { MAKEUP_CATEGORIES, MAKEUP_SERVICES_NOTE } from "@/lib/domain/defaults";
import { formatARS, makeupGroupPrice } from "@/lib/domain/money";
import { GalleryStrip } from "@/components/GalleryStrip";
import { galleryItems } from "@/lib/domain/siteMedia";
import { arDateStr } from "@/lib/domain/time";
import { listServices } from "@/server/repo/services";
import { getTenant } from "@/server/repo/tenant";
import { publicGallery } from "@/server/siteMedia";
import { MakeupForm } from "./MakeupForm";

export const metadata: Metadata = {
  title: "Maquillaje y peinado",
  description: "Maquillaje y peinado para eventos, quinceañeras, novias y producciones, en el estudio o a domicilio. Solicitá tu fecha online.",
  alternates: { canonical: "/turnos/maquillaje" },
};

export default async function MaquillajePage() {
  const [tenant, services, gallery] = await Promise.all([
    getTenant(),
    listServices({ line: "makeup", activeOnly: true }),
    publicGallery("makeup"),
  ]);
  const categories = [
    ...MAKEUP_CATEGORIES.filter((c) => services.some((s) => s.category === c)),
    ...new Set(services.map((s) => s.category).filter((c) => !(MAKEUP_CATEGORIES as readonly string[]).includes(c))),
  ];
  const cols = categories.length >= 4 ? "lg:grid-cols-4" : categories.length === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2";

  return (
    <div className="bg-espresso text-ivory">
      <Container>
        {/* Portada */}
        <div className="grid items-end gap-6 border-b border-champagne/25 pb-12 pt-14 sm:pt-20 lg:grid-cols-2 lg:gap-14">
          <div className="animate-reveal">
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.28em] text-champagne">
              <span className="font-display text-sm tracking-normal">02</span>
              <span aria-hidden className="h-px w-8 bg-champagne/50" />
              Makeup
            </p>
            <h1 className="mt-5 font-display text-[60px] font-medium leading-[0.92] tracking-[-0.01em] sm:text-[84px] [&_em]:text-champagne">
              Maquillaje
              <br />
              <em>&amp; peinado</em>
            </h1>
          </div>
          <p className="max-w-[30em] text-base leading-relaxed text-[#e2d8cd] lg:pb-2">
            Para novias, quinceañeras, eventos y producciones, en el estudio o a domicilio. Contame la fecha de tu evento y te confirmo si tengo
            disponibilidad.
          </p>
        </div>

        {/* Servicios por ocasión */}
        <section aria-labelledby="ocasiones" className="border-b border-champagne/25">
          <h2 id="ocasiones" className="sr-only">
            Servicios y precios
          </h2>
          <div className={cx("grid sm:grid-cols-2", cols)}>
            {categories.map((cat, ci) => (
              <div
                key={cat}
                className={cx(
                  "border-champagne/25 py-9 sm:px-6",
                  "max-sm:border-b max-sm:last:border-b-0",
                  "sm:max-lg:nth-[odd]:border-r sm:max-lg:nth-[-n+2]:border-b",
                  "lg:border-r lg:last:border-r-0 lg:first:pl-0",
                )}
              >
                <span className="font-display text-[15px] text-champagne">{String(ci + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 font-display text-[32px] font-medium leading-none">{cat}</h3>
                <ul className="mt-5 text-[14px]">
                  {services
                    .filter((s) => s.category === cat)
                    .map((s) => (
                      <li key={s.id} className="border-t border-champagne/20 py-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-[#eee2de]">{s.name}</span>
                          <span className="shrink-0 font-semibold tabular-nums text-ivory">{formatARS(s.price)}</span>
                        </div>
                        {s.includesTrial && <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-champagne">Incluye prueba</span>}
                        {s.description && <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-[#cfc3b8]">{s.description}</p>}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
        <div className="grid gap-4 py-8 text-[13.5px] leading-relaxed text-[#d8cdc2] md:grid-cols-[auto_1fr] md:gap-10">
          <div className="space-y-1 font-semibold text-ivory">
            <p>Precios por persona.</p>
            <p>No incluyen viáticos.</p>
          </div>
          <div className="space-y-2">
            <p>
              Si se preparan varias personas (por ejemplo, la quinceañera con su mamá o la novia con sus damas), el precio se multiplica por la
              cantidad
              {services[0] ? `: 3 personas con un servicio de ${formatARS(services[0].price)} son ${formatARS(makeupGroupPrice(services[0].price, 3))}` : ""}. En
              el formulario ves la cuenta antes de enviar.
            </p>
            <p>{MAKEUP_SERVICES_NOTE}</p>
          </div>
        </div>

        {/* Galería de trabajos (Thalia la habilita desde el panel). */}
        {gallery.length > 0 && (
          <section aria-labelledby="trabajos" className="border-t border-champagne/25 py-14">
            <div className="mb-2 flex items-end justify-between gap-4">
              <h2 id="trabajos" className="font-display text-4xl font-medium [&_em]:text-champagne">
                Trabajos <em>reales</em>
              </h2>
              <p className="text-[13px] text-champagne">Deslizá para ver más</p>
            </div>
            <GalleryStrip dark label="Trabajos de maquillaje" items={galleryItems(gallery, "Maquillaje realizado por Thalia")} />
          </section>
        )}

        {/* Solicitud */}
        <section aria-labelledby="solicitud" className="grid gap-10 border-t border-champagne/25 py-14 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14">
          <div className="space-y-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-champagne">Solicitud de fecha</p>
            <h2 id="solicitud" className="font-display text-[44px] font-medium leading-none [&_em]:text-champagne">
              Contame sobre <em>tu evento</em>
            </h2>
            <p className="text-[15px] leading-relaxed text-[#e2d8cd]">
              No es una reserva todavía: reviso la fecha y te respondo con el precio final y el link para abonar la seña.
            </p>
            <div className="border-l-2 border-champagne/60 pl-5 text-sm leading-relaxed text-[#d8cdc2]">
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">Política de reserva</p>
              <p>{tenant.policies.makeup}</p>
            </div>
            <WhatsAppButton dark number={tenant.whatsappNumber} text={WA_MESSAGES.makeup} />
          </div>
          <div className="rounded-[4px] bg-ivory p-6 text-ink sm:p-9">
            <MakeupForm
              services={services.map((s) => ({ id: s.id, name: s.name, category: s.category, price: s.price, includesTrial: !!s.includesTrial }))}
              today={arDateStr(new Date())}
              depositPercent={tenant.makeup.depositPercent}
            />
          </div>
        </section>
      </Container>
    </div>
  );
}
