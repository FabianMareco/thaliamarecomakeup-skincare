import { ImageResponse } from "next/og";
import { titleRuns, type PostSpec } from "@/lib/domain/posts";
import { SOCIAL_LINKS } from "@/lib/domain/social";
import type { Tenant } from "@/lib/domain/types";
import { env } from "./env";
import { C, DISPLAY, Eyebrow, fonts, Logo, SANS, SIZES } from "./images";

// Posteos para redes que Thalía arma en el panel (Panel → Posteos), con la estética de la
// web. Satori solo entiende flexbox: el título se arma palabra por palabra para que la
// cursiva pueda ir en medio de una línea y todo corte bien.

/** Título en Cormorant: lo que va entre *asteriscos* sale en cursiva rosa. */
function Title({ title, size, center }: { title: string; size: number; center: boolean }) {
  const words = titleRuns(title).flatMap((r) =>
    r.text
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => ({ w, italic: r.italic })),
  );
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent: center ? "center" : "flex-start",
        fontFamily: DISPLAY,
        fontSize: size,
        fontWeight: 500,
        lineHeight: 1.02,
        letterSpacing: -1,
      }}
    >
      {words.map((x, i) => (
        <span key={i} style={{ fontStyle: x.italic ? "italic" : "normal", color: x.italic ? C.accent : C.ink, marginRight: size * 0.22 }}>
          {x.w}
        </span>
      ))}
    </div>
  );
}

export async function postImage(tenant: Tenant, spec: PostSpec, photo?: { dataUrl: string }) {
  const story = spec.format === "story";
  const size = SIZES[spec.format];
  const center = spec.template === "portada";
  const site = `${env.baseUrl.replace(/^https?:\/\//, "")}/turnos`;
  const handle = SOCIAL_LINKS[0].handle;
  const pad = story ? 120 : 96;
  const titleSize = story ? (spec.title.length > 30 ? 118 : 136) : spec.title.length > 30 ? 92 : 108;
  const align = center ? "center" : "flex-start";

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", background: C.ivory, color: C.ink, fontFamily: SANS }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo.dataUrl} alt="" width={size.width} height={size.height} style={{ position: "absolute", top: 0, left: 0, width: size.width, height: size.height, objectFit: "cover" }} />
        ) : null}
        {photo ? (
          <div style={{ display: "flex", position: "absolute", top: 0, left: 0, width: size.width, height: size.height, background: `rgba(246,239,237,${spec.veil / 100})` }} />
        ) : null}
        {/* Filete champagne, como el marco de las fotos de la web. */}
        <div style={{ display: "flex", position: "absolute", top: 36, left: 36, right: 36, bottom: 36, border: `2px solid ${C.champagne}` }} />

        <div style={{ display: "flex", flexDirection: "column", alignItems: align, width: "100%", height: "100%", padding: `${pad}px ${pad}px ${pad - 20}px`, textAlign: center ? "center" : "left" }}>
          <Logo name={tenant.name} size={story ? 54 : 46} />

          <div style={{ display: "flex", flexDirection: "column", alignItems: align, justifyContent: "center", flexGrow: 1, width: "100%", paddingTop: 40, paddingBottom: 40 }}>
            {spec.eyebrow ? <Eyebrow size={story ? 26 : 23}>{spec.eyebrow}</Eyebrow> : null}
            {spec.title ? (
              <div style={{ display: "flex", width: "100%", marginTop: spec.eyebrow ? 30 : 0 }}>
                <div style={{ display: "flex", width: "100%", justifyContent: align }}>
                  <Title title={spec.title} size={titleSize} center={center} />
                </div>
              </div>
            ) : null}
            {spec.list.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", width: "100%", marginTop: 44, borderTop: `2px solid ${C.line}` }}>
                {spec.list.map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "baseline", gap: 26, padding: story ? "22px 0" : "16px 0", borderBottom: `2px solid ${C.line}` }}>
                    <div style={{ display: "flex", fontSize: 22, fontWeight: 600, letterSpacing: 4, color: C.accent }}>{String(i + 1).padStart(2, "0")}</div>
                    <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: story ? 52 : 44, fontWeight: 500 }}>{item}</div>
                  </div>
                ))}
              </div>
            ) : null}
            {spec.text ? (
              <div style={{ display: "flex", fontSize: story ? 38 : 33, lineHeight: 1.45, color: C.muted, marginTop: 40, maxWidth: center ? 780 : 820 }}>{spec.text}</div>
            ) : null}
            {spec.note ? (
              <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 36 }}>
                <div style={{ display: "flex", fontSize: story ? 24 : 21, fontWeight: 600, letterSpacing: 5, color: C.accent }}>{spec.note.toUpperCase()}</div>
              </div>
            ) : null}
          </div>

          {spec.cta ? (
            <div style={{ display: "flex", flexDirection: center ? "column" : "row", justifyContent: "space-between", alignItems: center ? "center" : "center", gap: center ? 10 : 20, width: "100%", background: C.ink, color: C.ivory, borderRadius: 4, padding: story ? "32px 40px" : "26px 34px" }}>
              <div style={{ display: "flex", fontSize: story ? 24 : 21, fontWeight: 600, letterSpacing: 6, color: C.champagne }}>{spec.cta.toUpperCase()}</div>
              {spec.showSite ? <div style={{ display: "flex", fontSize: story ? 30 : 26, fontWeight: 600 }}>{site}</div> : null}
            </div>
          ) : null}
          {spec.showSite ? (
            <div style={{ display: "flex", justifyContent: center ? "center" : "space-between", gap: 30, width: "100%", marginTop: 22, fontSize: story ? 24 : 21, color: C.muted }}>
              {spec.cta ? null : <div style={{ display: "flex" }}>{site}</div>}
              <div style={{ display: "flex", fontFamily: DISPLAY, fontStyle: "italic", fontSize: story ? 32 : 28, color: C.accent }}>{handle}</div>
            </div>
          ) : null}
        </div>
      </div>
    ),
    { ...size, fonts: await fonts(), headers: { "Cache-Control": "private, no-store" } },
  );
}
