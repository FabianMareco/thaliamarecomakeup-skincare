"use client";

import { useState, useTransition } from "react";
import { Alert, Button, cx, Field, Input, Textarea } from "@/components/ui";
import { REVIEW_NAME_MAX, REVIEW_TEXT_MAX, REVIEW_TEXT_MIN, type ReviewLine } from "@/lib/domain/reviews";
import { submitReview } from "../actions";

export function ReviewForm() {
  const [f, setF] = useState({ name: "", line: "" as "" | ReviewLine, rating: 0, text: "", website: "" });
  const [consent, setConsent] = useState(false);
  const [hover, setHover] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const valid = f.name.trim().length >= 2 && f.line !== "" && f.rating > 0 && f.text.trim().length >= REVIEW_TEXT_MIN && consent;

  if (done) {
    return (
      <div role="status" className="animate-reveal space-y-4 py-6 text-center">
        <span
          aria-hidden
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-champagne font-display text-2xl text-accent"
        >
          ✓
        </span>
        <p className="font-display text-[32px] font-medium leading-tight">
          ¡Gracias por tu <em>reseña</em>!
        </p>
        <p className="mx-auto max-w-sm text-[15px] leading-relaxed text-muted">
          La voy a leer con mucho cariño y, apenas la apruebe, aparece publicada en la web.
        </p>
      </div>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        setError(null);
        start(async () => {
          const r = await submitReview({ ...f, line: f.line as ReviewLine, consent: consent as true });
          if (r.ok) setDone(true);
          else setError(r.error);
        });
      }}
    >
      <fieldset className="space-y-2">
        <legend className="mb-1.5 text-[13px] font-semibold tracking-[0.02em]">¿Qué te hiciste?</legend>
        <div className="grid grid-cols-2 overflow-hidden rounded-[3px] border border-line">
          {(["skincare", "makeup"] as const).map((v) => (
            <label
              key={v}
              className={cx(
                "flex min-h-12 cursor-pointer items-center justify-center px-3 text-center text-[14px] font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-accent",
                f.line === v ? "bg-espresso text-ivory" : "bg-paper text-ink hover:bg-sand",
              )}
            >
              <input type="radio" name="line" className="sr-only" checked={f.line === v} onChange={() => setF({ ...f, line: v })} />
              {v === "skincare" ? "Tratamiento facial" : "Maquillaje"}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[13px] font-semibold tracking-[0.02em]">Tu puntuación</legend>
        <div className="flex gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <label
              key={i}
              className="cursor-pointer rounded-[3px] p-1 has-focus-visible:outline-2 has-focus-visible:outline-accent"
              onMouseEnter={() => setHover(i)}
            >
              <input type="radio" name="rating" className="sr-only" checked={f.rating === i} onChange={() => setF({ ...f, rating: i })} />
              <span className="sr-only">
                {i} {i === 1 ? "estrella" : "estrellas"}
              </span>
              <svg
                aria-hidden
                viewBox="0 0 20 20"
                className={cx("h-9 w-9 transition-colors", i <= (hover || f.rating) ? "fill-rosewood-dark" : "fill-champagne")}
              >
                <path d="M10 1.6l2.47 5.3 5.8.68-4.29 3.97 1.14 5.73L10 14.4l-5.12 2.88 1.14-5.73L1.73 7.58l5.8-.68L10 1.6z" />
              </svg>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Tu reseña" htmlFor="r-text" hint={`${f.text.length}/${REVIEW_TEXT_MAX}. Contá cómo te sentiste, qué te hiciste y qué te gustó.`}>
        <Textarea id="r-text" rows={5} maxLength={REVIEW_TEXT_MAX} required value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
      </Field>

      <Field label="Tu nombre" htmlFor="r-name" hint="Así va a aparecer publicada. Puede ser solo tu nombre, o nombre e inicial (ej.: Lucía P.).">
        <Input
          id="r-name"
          autoComplete="given-name"
          maxLength={REVIEW_NAME_MAX}
          required
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
        />
      </Field>

      {/* Honeypot: invisible para personas. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Sitio web
          <input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} />
        </label>
      </div>

      <label className="flex cursor-pointer items-start gap-3 text-[15px]">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0 accent-[#302724]"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
        />
        <span>Acepto que publiques mi reseña en tu web con el nombre que escribí.</span>
      </label>

      {error && <Alert tone="danger">{error}</Alert>}
      <Button type="submit" className="w-full" disabled={!valid || pending} aria-busy={pending}>
        {pending && <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" />}
        {pending ? "Enviando…" : "Enviar reseña"}
      </Button>
    </form>
  );
}
