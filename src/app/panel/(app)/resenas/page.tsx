import Link from "next/link";
import { Stars } from "@/components/Reviews";
import { Card, cx } from "@/components/ui";
import { REVIEW_LINE_LABEL, type ReviewStatus } from "@/lib/domain/reviews";
import { fmtDateTimeLong } from "@/lib/domain/time";
import { requireAdmin } from "@/server/auth";
import { getReviewSettings, listReviews } from "@/server/reviews";
import { GOOGLE_REVIEWS_IMPORT } from "@/lib/domain/googleReviewsImport";
import { GoogleImport, GoogleReviewForm, GoogleUrlForm, ReviewActions } from "./ReviewActions";

export const metadata = { title: "Reseñas" };

const TABS: { status: ReviewStatus; label: string; empty: string }[] = [
  { status: "pending", label: "Para revisar", empty: "No hay reseñas nuevas para revisar." },
  { status: "approved", label: "Publicadas", empty: "Todavía no publicaste ninguna reseña." },
  { status: "hidden", label: "No publicadas", empty: "No hay reseñas ocultas." },
];

export default async function ResenasPanelPage({ searchParams }: PageProps<"/panel/resenas">) {
  await requireAdmin();
  const sp = await searchParams;
  const current = TABS.find((t) => t.status === sp.ver) ?? TABS[0];
  const [all, settings] = await Promise.all([listReviews(), getReviewSettings()]);
  const list = all.filter((r) => r.status === current.status);
  const count = (s: ReviewStatus) => all.filter((r) => r.status === s).length;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Reseñas</h1>
      <p className="text-sm leading-relaxed text-muted">
        Las clientas dejan su reseña desde la web (<strong>Reseñas</strong>, en el pie de página). Ninguna se publica hasta que la aprobás. Podés
        ocultar una publicada cuando quieras.
      </p>
      {!settings.googleImportedAt && (
        <Card className="space-y-3 border-rosewood bg-paper">
          <h2 className="font-display text-2xl font-medium">Tus reseñas de Google, listas</h2>
          <p className="text-sm leading-relaxed text-muted">
            Ya están transcriptas {GOOGLE_REVIEWS_IMPORT.length} reseñas de tu perfil de Google, tal cual las escribieron tus clientas. Al publicarlas
            aparecen en la web con la marca «Google». Después podés ocultar o borrar las que quieras.
          </p>
          <GoogleImport count={GOOGLE_REVIEWS_IMPORT.length} />
        </Card>
      )}
      <nav className="flex gap-1 overflow-x-auto border-b border-line" aria-label="Estado">
        {TABS.map((t) => (
          <Link
            key={t.status}
            href={t.status === "pending" ? "/panel/resenas" : `/panel/resenas?ver=${t.status}`}
            aria-current={t.status === current.status ? "page" : undefined}
            className={cx(
              "inline-flex min-h-11 items-center whitespace-nowrap border-b-2 px-3 text-[12px] font-semibold uppercase tracking-[0.12em] transition-colors",
              t.status === current.status ? "border-accent text-ink" : "border-transparent text-muted hover:text-accent",
            )}
          >
            {t.label} ({count(t.status)})
          </Link>
        ))}
      </nav>
      {list.length === 0 ? (
        <p className="rounded-[3px] border border-dashed border-champagne bg-paper p-4 text-center text-sm text-muted">{current.empty}</p>
      ) : (
        <ul className="space-y-3">
          {list.map((r) => (
            <li key={r.id}>
              <Card className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Stars value={r.rating} />
                  <span className="text-xs text-muted first-letter:uppercase">{fmtDateTimeLong(r.createdAt)}</span>
                </div>
                <p className="whitespace-pre-line text-[15px] leading-relaxed">{r.text}</p>
                <p className="text-sm">
                  <strong>{r.name}</strong>
                  {r.line && <span className="text-muted"> · {REVIEW_LINE_LABEL[r.line]}</span>}
                  {r.source === "google" && <span className="text-muted"> · copiada de Google</span>}
                </p>
                <ReviewActions id={r.id} status={r.status} />
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Card className="space-y-5">
        <div className="space-y-1">
          <h2 className="font-display text-2xl font-medium">Reseñas de Google</h2>
          <p className="text-sm leading-relaxed text-muted">
            Podés copiar acá las reseñas que ya tenés en Google Maps. Se publican al momento, con la marca «Google». Copiá el texto tal cual, sin
            cambiarlo.
          </p>
        </div>
        {settings.googleImportedAt && (
          <p className="rounded-[3px] border border-green-700/25 bg-green-50 px-3 py-2 text-sm text-green-900">
            ✓ Tus reseñas de Google ya están publicadas en la web (desde el {fmtDateTimeLong(settings.googleImportedAt)}). Las ves en «Publicadas»:
            podés ocultar o borrar las que quieras.
          </p>
        )}
        <GoogleUrlForm initial={settings.googleUrl} />
        <div className="border-t border-line pt-5">
          <GoogleReviewForm />
        </div>
      </Card>
    </div>
  );
}
