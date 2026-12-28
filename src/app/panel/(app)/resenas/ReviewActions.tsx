"use client";

import { useState } from "react";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import type { ReviewStatus } from "@/lib/domain/reviews";
import { Feedback, useAction } from "../../_components/actions";
import {
  addGoogleReviewAction,
  deleteReviewAction,
  importGoogleReviewsAction,
  setGoogleReviewsUrlAction,
  setReviewStatusAction,
} from "../../actions";

export function ReviewActions({ id, status }: { id: string; status: ReviewStatus }) {
  const { pending, error, run } = useAction();
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status !== "approved" && (
          <Button type="button" disabled={pending} onClick={() => run(() => setReviewStatusAction(id, "approved"))}>
            {status === "hidden" ? "Volver a publicar" : "Aprobar y publicar"}
          </Button>
        )}
        {status !== "hidden" && (
          <Button type="button" variant="secondary" disabled={pending} onClick={() => run(() => setReviewStatusAction(id, "hidden"))}>
            {status === "approved" ? "Ocultar" : "No publicar"}
          </Button>
        )}
        <Button
          type="button"
          variant="danger"
          disabled={pending}
          onClick={() => {
            if (confirm("¿Borrar esta reseña para siempre?")) run(() => deleteReviewAction(id));
          }}
        >
          Borrar
        </Button>
      </div>
      <Feedback error={error} />
    </div>
  );
}

/** Thalia pega una reseña de su perfil de Google para mostrarla en la web. */
export function GoogleReviewForm() {
  const { pending, error, done, run } = useAction();
  const empty = { name: "", line: "" as "" | "skincare" | "makeup", rating: 5, text: "" };
  const [f, setF] = useState(empty);
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () => addGoogleReviewAction(f),
          "Listo: la reseña ya se ve en la web.",
          () => setF(empty),
        );
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre (como figura en Google)" htmlFor="gr-name">
          <Input id="gr-name" required maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Servicio (opcional)" htmlFor="gr-line">
          <Select id="gr-line" value={f.line} onChange={(e) => setF({ ...f, line: e.target.value as typeof f.line })}>
            <option value="">Sin especificar</option>
            <option value="skincare">Tratamiento facial</option>
            <option value="makeup">Maquillaje</option>
          </Select>
        </Field>
      </div>
      <Field label="Estrellas" htmlFor="gr-rating">
        <Select id="gr-rating" value={String(f.rating)} onChange={(e) => setF({ ...f, rating: Number(e.target.value) })}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {"★".repeat(n)} ({n})
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Texto de la reseña" htmlFor="gr-text" hint="Copialo tal cual de Google, sin cambiarlo.">
        <Textarea id="gr-text" required rows={4} maxLength={1500} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
      </Field>
      <Button type="submit" disabled={pending || f.name.trim().length < 2 || f.text.trim().length < 10}>
        Publicar reseña de Google
      </Button>
      <Feedback error={error} done={done} />
    </form>
  );
}

export function GoogleUrlForm({ initial }: { initial: string }) {
  const { pending, error, done, run } = useAction();
  const [url, setUrl] = useState(initial);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setGoogleReviewsUrlAction(url), url.trim() ? "Guardado: el botón «Ver reseñas en Google» ya aparece." : "Quitado.");
      }}
    >
      <Field
        label="Link a tu perfil de Google Maps"
        htmlFor="gr-url"
        hint="En Google Maps, abrí tu perfil → Compartir → Copiar vínculo. Dejalo vacío para no mostrar el botón."
      >
        <Input
          id="gr-url"
          type="url"
          inputMode="url"
          placeholder="https://share.google/... o https://maps.app.goo.gl/..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        Guardar link
      </Button>
      <Feedback error={error} done={done} />
    </form>
  );
}

/** Publica de una vez las reseñas de Google ya transcriptas. */
export function GoogleImport({ count }: { count: number }) {
  const { pending, error, done, run } = useAction();
  return (
    <div className="space-y-3">
      <Button
        type="button"
        disabled={pending}
        onClick={() =>
          run(
            () => importGoogleReviewsAction(),
            (n) => `Listo: se publicaron ${n} reseñas de Google.`,
          )
        }
      >
        {pending ? "Importando…" : `Publicar las ${count} reseñas`}
      </Button>
      <Feedback error={error} done={done} />
    </div>
  );
}
