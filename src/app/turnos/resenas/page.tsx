import type { Metadata } from "next";
import { Container } from "@/components/editorial";
import { GoogleLink, Stars } from "@/components/Reviews";
import { PageTitle } from "@/components/ui";
import { averageRating, toPublicReview } from "@/lib/domain/reviews";
import { ensureGoogleReviewsImported, getReviewSettings, publicReviews } from "@/server/reviews";
import { ReviewForm } from "./ReviewForm";
import { ReviewsGrid } from "./ReviewsGrid";

export const metadata: Metadata = {
  title: "Reseñas",
  description: "Lo que dicen las clientas de Thalia Mareco sobre sus tratamientos faciales y maquillajes. Dejá tu reseña.",
  alternates: { canonical: "/turnos/resenas" },
};

export default async function ResenasPage() {
  await ensureGoogleReviewsImported();
  const [reviews, settings] = await Promise.all([publicReviews(500), getReviewSettings()]);
  const avg = reviews.length >= 3 ? averageRating(reviews) : null;
  return (
    <Container className="space-y-14 py-12 sm:py-16">
      <PageTitle
        eyebrow="Reseñas"
        title={
          <>
            Lo que dicen <em>las clientas</em>
          </>
        }
      >
        {avg !== null ? (
          <span className="flex flex-wrap items-center gap-3">
            <Stars value={Math.round(avg)} />
            <span>
              {avg.toLocaleString("es-AR")} de 5 · {reviews.length} reseñas
            </span>
          </span>
        ) : (
          "Opiniones reales de personas que se atendieron en el estudio."
        )}
      </PageTitle>

      <div className="space-y-4">
        <ReviewsGrid reviews={reviews.map(toPublicReview)} />
        {settings.googleUrl && (
          <div className="flex justify-center">
            <GoogleLink url={settings.googleUrl} />
          </div>
        )}
      </div>

      <section
        id="dejar-resena"
        aria-labelledby="dejar-resena-t"
        className="grid scroll-mt-6 gap-10 border-t border-line pt-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14"
      >
        <div className="space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-accent">Tu opinión</p>
          <h2 id="dejar-resena-t" className="font-display text-[44px] font-medium leading-none">
            ¿Querés dejar <em>tu reseña</em>?
          </h2>
          <p className="text-[15px] leading-relaxed text-muted">
            Si te atendiste con Thalia, contanos tu experiencia. Recomendar su trabajo ayuda a que más personas la conozcan. Las reseñas se publican
            después de que Thalia las lee.
          </p>
        </div>
        <div className="rounded-[4px] border border-line bg-paper p-6 sm:p-9">
          <ReviewForm />
        </div>
      </section>
    </Container>
  );
}
