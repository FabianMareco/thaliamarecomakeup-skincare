import { Alert, Card } from "@/components/ui";
import { GALLERY_KINDS, SITE_MEDIA_LABELS, SITE_MEDIA_LIMITS, siteMediaUrl, type SiteMediaKind } from "@/lib/domain/siteMedia";
import { requireAdmin } from "@/server/auth";
import { getGallerySettings, listSiteMedia } from "@/server/siteMedia";
import { PhotoDelete, PhotoUpload } from "../../_components/PhotoUpload";
import { GalleryItemEditor, GalleryToggle } from "./GalleryEditor";

export const metadata = { title: "Fotos del sitio" };

const ALT: Record<SiteMediaKind, string> = {
  portrait: "Thalia Mareco",
  avatar: "Thalia Mareco",
  studio: "Estudio de Thalia",
  skincare: "Resultado de un tratamiento facial",
  makeup: "Maquillaje realizado por Thalia",
};

export default async function FotosPage() {
  await requireAdmin();
  const [all, settings] = await Promise.all([listSiteMedia(), getGallerySettings()]);
  const of = (k: SiteMediaKind) => all.filter((m) => m.kind === k);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl font-medium">Fotos del sitio</h1>
      <p className="text-sm leading-relaxed text-muted">
        Subí solo fotos tuyas: tu retrato, tu estudio y tus trabajos. Mientras una sección no tenga fotos, la web muestra un diseño tipográfico en su
        lugar. Las fotos de cada tratamiento se cargan desde <strong>Servicios</strong>.
      </p>

      {/* Galerías habilitables */}
      {GALLERY_KINDS.map((kind) => {
        const items = of(kind);
        const label = SITE_MEDIA_LABELS[kind];
        const full = items.length >= SITE_MEDIA_LIMITS[kind];
        return (
          <Card key={kind} className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-medium">{label.title}</h2>
              <p className="text-xs leading-relaxed text-muted">{label.hint}</p>
            </div>
            <GalleryToggle kind={kind} enabled={settings[kind]} count={items.length} />
            <Alert tone="warn">
              Si en la foto aparece una paciente o clienta, subila solo si te dio su permiso para publicarla (Ley 25.326 de datos personales).
            </Alert>
            {items.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((m, i) => (
                  <GalleryItemEditor key={`${m.id}-${m.version}-${m.beforeVersion ?? 0}-${m.title ?? ""}-${m.caption ?? ""}`} m={m} first={i === 0} last={i === items.length - 1} />
                ))}
              </ul>
            ) : (
              <p className="rounded-[3px] border border-dashed border-champagne bg-paper p-4 text-center text-xs uppercase tracking-[0.16em] text-muted">
                Todavía no hay fotos
              </p>
            )}
            {full ? (
              <p className="text-xs text-muted">Llegaste al máximo de esta sección. Borrá alguna para subir otra.</p>
            ) : (
              <PhotoUpload endpoint="/api/panel/fotos" fields={{ kind, alt: ALT[kind] }} label="Subir foto" variant="primary" />
            )}
          </Card>
        );
      })}

      {/* Foto de «Quién soy» (habilitable) */}
      {(() => {
        const items = of("avatar");
        const label = SITE_MEDIA_LABELS.avatar;
        return (
          <Card className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-medium">{label.title}</h2>
              <p className="text-xs leading-relaxed text-muted">{label.hint}</p>
            </div>
            <GalleryToggle
              kind="avatar"
              enabled={settings.avatar}
              count={items.length}
              shownHint="Se ve redonda junto a «Hola, soy Thalia»."
              emptyHint="Está habilitada, pero no se ve hasta que subas tu foto."
            />
            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border border-line bg-sand">
                {items[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={siteMediaUrl(items[0])} alt={label.title} className="absolute inset-0 h-full w-full object-cover" />
                ) : (
                  <span className="absolute inset-0 flex items-center justify-center font-display text-2xl text-muted">TM</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <PhotoUpload endpoint="/api/panel/fotos" fields={{ kind: "avatar", alt: ALT.avatar }} label={items[0] ? "Cambiar foto" : "Subir foto"} variant="primary" />
                {items[0] && <PhotoDelete url={`/api/panel/fotos?id=${encodeURIComponent(items[0].id)}`} label="Borrar" />}
              </div>
            </div>
          </Card>
        );
      })()}

      {/* Retrato y estudio */}
      {(["portrait", "studio"] as const).map((kind) => {
        const items = of(kind);
        const label = SITE_MEDIA_LABELS[kind];
        const full = kind !== "portrait" && items.length >= SITE_MEDIA_LIMITS[kind];
        return (
          <Card key={kind} className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-medium">{label.title}</h2>
              <p className="text-xs leading-relaxed text-muted">{label.hint}</p>
            </div>
            {items.length > 0 ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {items.map((m) => (
                  <li key={m.id} className="space-y-2">
                    <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] border border-line bg-sand">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={siteMediaUrl(m)} alt={m.alt || label.title} className="absolute inset-0 h-full w-full object-cover" />
                    </div>
                    <PhotoDelete url={`/api/panel/fotos?id=${encodeURIComponent(m.id)}`} label="Borrar" />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-[3px] border border-dashed border-champagne bg-paper p-4 text-center text-xs uppercase tracking-[0.16em] text-muted">
                Espacio para tu foto
              </p>
            )}
            {!full && (
              <PhotoUpload
                endpoint="/api/panel/fotos"
                fields={{ kind, alt: ALT[kind] }}
                label={kind === "portrait" && items.length > 0 ? "Cambiar retrato" : "Subir foto"}
                variant="primary"
              />
            )}
            {full && <p className="text-xs text-muted">Llegaste al máximo de esta sección. Borrá alguna para subir otra.</p>}
          </Card>
        );
      })}
    </div>
  );
}
