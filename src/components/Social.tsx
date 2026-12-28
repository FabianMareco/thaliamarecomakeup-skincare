import { SOCIAL_LINKS } from "@/lib/domain/social";
import { cx } from "./ui";

const ICONS: Record<(typeof SOCIAL_LINKS)[number]["id"], React.ReactNode> = {
  instagram: (
    <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  ),
  tiktok: (
    <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 fill-current">
      <path d="M16.6 2h-3.3v13.2a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6 0 .9.1V9a6.3 6.3 0 1 0 5.3 6.2V8.6a8 8 0 0 0 4.7 1.5V6.8a4.7 4.7 0 0 1-4.7-4.8Z" />
    </svg>
  ),
};

/** Íconos de Instagram y TikTok. `labels` muestra el nombre de cada red al lado del ícono. */
export function SocialLinks({ labels = false, className }: { labels?: boolean; className?: string }) {
  return (
    <ul className={cx("flex flex-wrap items-center gap-2", className)} aria-label="Mis redes">
      {SOCIAL_LINKS.map((s) => (
        <li key={s.id}>
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={labels ? undefined : `${s.label} (${s.handle})`}
            className={cx(
              "inline-flex min-h-11 items-center gap-2.5 transition-colors hover:text-accent",
              labels ? "py-1.5 pr-3 text-[15px]" : "h-11 w-11 justify-center rounded-full border border-espresso/20 hover:border-accent",
            )}
          >
            {ICONS[s.id]}
            {labels && <span>{s.label}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
