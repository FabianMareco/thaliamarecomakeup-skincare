"use client";

import { useState } from "react";
import { Button, cx, Field, Input, Textarea } from "@/components/ui";
import { MAX_MEDIA_CAPTION, MAX_MEDIA_TITLE, siteMediaBeforeUrl, siteMediaUrl, type SiteMedia, type ToggleKind } from "@/lib/domain/siteMedia";
import { Feedback, useAction } from "../../_components/actions";
import { PhotoDelete, PhotoUpload } from "../../_components/PhotoUpload";
import { moveSiteMediaAction, setGalleryEnabledAction, updateSiteMediaInfoAction } from "../../actions";

/** Interruptor para mostrar u ocultar la galería en la web. */
export function GalleryToggle({
  kind,
  enabled,
  count,
  shownHint = "Se muestra como una tira que se desliza.",
  emptyHint = "Está habilitada, pero no se ve hasta que subas la primera foto.",
}: {
  kind: ToggleKind;
  enabled: boolean;
  count: number;
  shownHint?: string;
  emptyHint?: string;
}) {
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      <label className={cx("flex cursor-pointer items-center justify-between gap-4 rounded-[3px] border p-3", enabled ? "border-emerald-700/40 bg-emerald-50/60" : "border-line bg-paper")}>
        <span>
          <span className="block text-[14px] font-semibold">{enabled ? "Visible en la web" : "Oculta en la web"}</span>
          <span className="block text-xs text-muted">
            {enabled
              ? count > 0
                ? shownHint
                : emptyHint
              : "Podés ir cargando fotos y habilitarla cuando quieras."}
          </span>
        </span>
        <input
          type="checkbox"
          role="switch"
          className="h-6 w-6 shrink-0 accent-[#302724]"
          checked={enabled}
          disabled={pending}
          onChange={(e) => run(() => setGalleryEnabledAction(kind, e.target.checked))}
          aria-label={enabled ? "Ocultar en la web" : "Mostrar en la web"}
        />
      </label>
      <Feedback error={error} />
    </div>
  );
}

/** Una foto de la galería: info opcional, «antes» opcional, orden y borrar. */
export function GalleryItemEditor({ m, first, last }: { m: SiteMedia; first: boolean; last: boolean }) {
  const { pending, error, done, run } = useAction();
  const [title, setTitle] = useState(m.title ?? "");
  const [caption, setCaption] = useState(m.caption ?? "");
  const dirty = title !== (m.title ?? "") || caption !== (m.caption ?? "");
  const before = siteMediaBeforeUrl(m);
  return (
    <li className="space-y-3 rounded-[4px] border border-line bg-paper p-3">
      <div className={cx("grid gap-1.5", before ? "grid-cols-2" : "grid-cols-1")}>
        {before && <Thumb src={before} tag="Antes" />}
        <Thumb src={siteMediaUrl(m)} tag={before ? "Después" : undefined} />
      </div>
      <div className="flex flex-wrap gap-2">
        <PhotoUpload endpoint="/api/panel/fotos" fields={{ beforeOf: m.id }} label={before ? "Cambiar «antes»" : "+ Foto de «antes»"} />
        {before && <PhotoDelete url={`/api/panel/fotos?id=${encodeURIComponent(m.id)}&before=1`} label="Quitar «antes»" />}
      </div>
      <Field label="Título (opcional)" htmlFor={`t-${m.id}`} hint={`${title.length}/${MAX_MEDIA_TITLE}`}>
        <Input id={`t-${m.id}`} maxLength={MAX_MEDIA_TITLE} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej.: Novia · Maquillaje de día" />
      </Field>
      <Field label="Texto (opcional)" htmlFor={`c-${m.id}`} hint={`${caption.length}/${MAX_MEDIA_CAPTION}. Dejalo vacío si preferís la foto sola.`}>
        <Textarea id={`c-${m.id}`} rows={3} maxLength={MAX_MEDIA_CAPTION} value={caption} onChange={(e) => setCaption(e.target.value)} />
      </Field>
      <Feedback error={error} done={dirty ? null : done} />
      <div className="flex flex-wrap items-start gap-2">
        <Button type="button" disabled={!dirty || pending} onClick={() => run(() => updateSiteMediaInfoAction(m.id, { title, caption }), "Guardado.")}>
          {pending ? "Guardando…" : "Guardar texto"}
        </Button>
        <Button type="button" variant="secondary" className="px-4!" disabled={first || pending} onClick={() => run(() => moveSiteMediaAction(m.id, -1))} aria-label="Mover antes">
          ←
        </Button>
        <Button type="button" variant="secondary" className="px-4!" disabled={last || pending} onClick={() => run(() => moveSiteMediaAction(m.id, 1))} aria-label="Mover después">
          →
        </Button>
        <PhotoDelete url={`/api/panel/fotos?id=${encodeURIComponent(m.id)}`} label="Borrar" />
      </div>
    </li>
  );
}

function Thumb({ src, tag }: { src: string; tag?: string }) {
  return (
    <div className="relative aspect-[4/5] overflow-hidden rounded-[3px] bg-sand">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={tag ?? "Foto"} className="absolute inset-0 h-full w-full object-cover" />
      {tag && <span className="absolute left-1.5 top-1.5 rounded-[2px] bg-espresso/85 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-ivory">{tag}</span>}
    </div>
  );
}
