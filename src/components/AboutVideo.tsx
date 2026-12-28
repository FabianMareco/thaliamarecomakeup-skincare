import type { ReactNode } from "react";
import { ABOUT_VIDEO } from "@/lib/domain/about";
import { cx } from "./ui";

/** Video de presentación: no descarga nada hasta que la persona toca play. */
export function AboutVideo({ className }: { className?: string }) {
  return (
    <div className={cx("relative overflow-hidden rounded-[4px] border border-line bg-espresso", className)}>
      <video
        controls
        playsInline
        preload="none"
        poster={ABOUT_VIDEO.poster}
        className="block aspect-[9/16] h-full w-full object-cover"
        aria-label="Video de presentación de Thalia: maquillaje, peinados y tratamientos faciales"
      >
        <source src={ABOUT_VIDEO.src} type="video/mp4" />
      </video>
    </div>
  );
}

/** «Quién soy» con la foto redonda de Thalia al lado (si la habilitó desde el panel). */
export function AboutEyebrow({ avatar, children }: { avatar?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4">
      {avatar && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatar}
          alt="Thalia Mareco"
          width={64}
          height={64}
          className="h-16 w-16 shrink-0 rounded-full border-2 border-paper object-cover shadow-[0_0_0_1px_#e3d1cb]"
        />
      )}
      <div>{children}</div>
    </div>
  );
}
