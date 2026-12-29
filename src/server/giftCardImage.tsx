/* eslint-disable @next/next/no-img-element -- next/og dibuja <img>, no next/image */
import "server-only";
import { ImageResponse } from "next/og";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import {
  GIFT_CARD_SIZE,
  GIFT_GOLD,
  coverCrop,
  fmtGiftDate,
  isDarkColor,
  rgba,
  type GiftCardInput,
  type GiftTemplate,
} from "@/lib/domain/giftCards";
import { readAsset } from "./assets";
import { C, DISPLAY, SANS, fonts } from "./images";

// Dibujo de la gift card (1600×1000): foto de fondo a sangre con una capa de color,
// bloque de texto a un costado o abajo, marco interior, filetes y sello dorados.
//
// La foto se recorta y desenfoca con sharp antes de dibujar, así el encuadre (punto
// focal y zoom) es exacto y la tarjeta pesa poco.

const { width: W, height: H } = GIFT_CARD_SIZE;
const FRAME = 40; // distancia del marco interior al borde
const SEAL = 224;

export type GiftCardData = GiftCardInput & { code: string };

type Tone = { text: string; soft: string; gold: string; line: string };

function toneFor(color: string): Tone {
  return isDarkColor(color)
    ? { text: C.ivory, soft: "rgba(246, 239, 237, 0.78)", gold: "#d6bd8f", line: "rgba(214, 189, 143, 0.55)" }
    : { text: C.ink, soft: C.muted, gold: GIFT_GOLD, line: "rgba(184, 154, 106, 0.6)" };
}

async function photoDataUrl(t: GiftTemplate): Promise<string | null> {
  if (!t.photo) return null;
  const file = await readAsset(t.photo.fileId);
  if (!file) return null;
  const crop = coverCrop(t.photo, { width: W, height: H }, { x: t.photo.focusX, y: t.photo.focusY }, t.photo.zoom);
  let img = sharp(file.bytes).rotate().extract(crop).resize(W, H, { fit: "cover" });
  if (t.blur > 0) img = img.blur(0.3 + t.blur * 1.6);
  const jpg = await img.jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  return `data:image/jpeg;base64,${jpg.toString("base64")}`;
}

async function sealDataUrl(t: GiftTemplate): Promise<string | null> {
  if (!t.seal.custom) return null;
  const file = await readAsset(t.seal.custom.fileId);
  if (!file) return null;
  const png = await sharp(file.bytes).resize(SEAL * 2, SEAL * 2, { fit: "inside" }).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts.at(-1)![0] : (parts[0] ?? "T").slice(0, 2)).toUpperCase();
}

/**
 * Sello circular: anillos finos dorados, el nombre alrededor y el monograma al centro.
 * Se dibuja aparte a 4× (las letras giradas chiquitas se superponen al dibujarlas en su
 * tamaño) y se achica con sharp. Queda en memoria por nombre y color.
 */
const sealCache = new Map<string, Promise<string>>();
function defaultSeal(name: string, tone: Tone, fill: string): Promise<string> {
  const key = [name, tone.gold, fill].join("|");
  let p = sealCache.get(key);
  if (!p) {
    p = renderSeal(name, tone, fill);
    sealCache.set(key, p);
    p.catch(() => sealCache.delete(key));
  }
  return p;
}

async function renderSeal(name: string, tone: Tone, fill: string): Promise<string> {
  const k = 4;
  const S = SEAL * k;
  const chars = [...`${name.toUpperCase()} · SKINCARE & MAKEUP · `];
  const res = new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: S, height: S, borderRadius: S, background: fill, fontFamily: SANS }}>
        <div style={{ display: "flex", position: "absolute", left: 4 * k, top: 4 * k, width: S - 8 * k, height: S - 8 * k, borderRadius: S, border: `${1.5 * k}px solid ${tone.gold}` }} />
        <div style={{ display: "flex", position: "absolute", left: 46 * k, top: 46 * k, width: S - 92 * k, height: S - 92 * k, borderRadius: S, border: `${1 * k}px solid ${tone.gold}` }} />
        {chars.map((ch, i) => (
          // Cada letra en un contenedor del tamaño del sello, girado desde el centro.
          <div key={i} style={{ display: "flex", position: "absolute", left: 0, top: 0, width: S, height: S, justifyContent: "center", transform: `rotate(${(i / chars.length) * 360}deg)` }}>
            <div style={{ display: "flex", marginTop: 13 * k, fontSize: 14 * k, fontWeight: 600, color: tone.gold }}>{ch}</div>
          </div>
        ))}
        <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: S, height: S, alignItems: "center", justifyContent: "center", fontFamily: DISPLAY, fontSize: 58 * k, fontWeight: 500, color: tone.gold, letterSpacing: k }}>
          {initials(name)}
        </div>
      </div>
    ),
    { width: S, height: S, fonts: await fonts() },
  );
  const png = await sharp(Buffer.from(await res.arrayBuffer())).resize(SEAL, SEAL).png().toBuffer();
  return `data:image/png;base64,${png.toString("base64")}`;
}

function Label({ children, tone, mb = 0 }: { children: string; tone: Tone; mb?: number }) {
  return <div style={{ display: "flex", fontSize: 15, fontWeight: 600, letterSpacing: 4.5, color: tone.gold, marginBottom: mb }}>{children.toUpperCase()}</div>;
}

/** Dibuja la tarjeta y devuelve el PNG (sin optimizar). */
async function renderPng(t: GiftTemplate, d: GiftCardData, tenantName: string): Promise<Buffer> {
  const tone = toneFor(t.overlayColor);
  const [photo, customSeal] = await Promise.all([photoDataUrl(t), sealDataUrl(t)]);
  const seal = customSeal ?? (await defaultSeal(tenantName, tone, photo ? rgba(t.overlayColor, 0.82) : "rgba(0, 0, 0, 0)"));
  const dark = isDarkColor(t.overlayColor);
  const bottom = t.layout === "bottom";
  const blockColor = (a: number) => rgba(t.overlayColor, a);

  // Fondo sin foto: degradé suave de la paleta, según la capa elegida.
  const plain = dark
    ? `linear-gradient(135deg, ${t.overlayColor} 0%, ${C.accent} 100%)`
    : `linear-gradient(135deg, ${C.paper} 0%, ${t.overlayColor} 55%, ${C.blush} 100%)`;

  // El bloque de texto se funde con la foto: sólido del lado del texto y transparente hacia la foto.
  const blockBg = photo
    ? bottom
      ? `linear-gradient(to top, ${blockColor(0.94)} 0%, ${blockColor(0.9)} 62%, ${blockColor(0)} 100%)`
      : `linear-gradient(to ${t.layout === "left" ? "right" : "left"}, ${blockColor(0.95)} 0%, ${blockColor(0.9)} 68%, ${blockColor(0)} 100%)`
    : "transparent";

  // Si el sello cae del lado del texto, el bloque le deja lugar.
  const sealSide = { top: t.seal.corner[0] === "t", left: t.seal.corner[1] === "l" };
  const sealOnBlock = bottom ? !sealSide.top : sealSide.left === (t.layout === "left");
  const pad = 96;
  const reserve = SEAL + 30;

  const msg = d.message.trim();
  const names = (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
        <Label tone={tone} mb={15}>Para</Label>
        <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 62, fontWeight: 500, lineHeight: 1.05 }}>{d.to}</div>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
        <Label tone={tone} mb={10}>De</Label>
        <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: 40, fontWeight: 500, lineHeight: 1.05 }}>{d.from}</div>
      </div>
    </div>
  );
  const message = msg ? (
    <div style={{ display: "flex", fontFamily: DISPLAY, fontStyle: "italic", fontSize: 31, lineHeight: 1.28, color: tone.soft, maxWidth: bottom ? 640 : 600 }}>
      «{msg}»
    </div>
  ) : null;
  const details = (
    <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <Label tone={tone}>Regalo</Label>
        <div style={{ display: "flex", fontSize: 27, fontWeight: 600, lineHeight: 1.25, maxWidth: bottom ? 520 : 600 }}>{d.item}</div>
      </div>
      <div style={{ display: "flex", gap: 54 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Label tone={tone}>Código</Label>
          <div style={{ display: "flex", fontSize: 25, fontWeight: 600, letterSpacing: 3 }}>{d.code}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Label tone={tone}>Válida hasta</Label>
          <div style={{ display: "flex", fontSize: 25, fontWeight: 600 }}>{fmtGiftDate(d.expiresOn)}</div>
        </div>
      </div>
    </div>
  );
  const footer =
    t.closing || t.terms ? (
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {t.closing ? <div style={{ display: "flex", fontFamily: DISPLAY, fontStyle: "italic", fontSize: 28, color: tone.text }}>{t.closing}</div> : null}
        {t.terms ? <div style={{ display: "flex", fontSize: 17, color: tone.soft, letterSpacing: 0.3 }}>{t.terms}</div> : null}
      </div>
    ) : null;
  const title = <div style={{ display: "flex", fontFamily: DISPLAY, fontSize: bottom ? 104 : 116, fontWeight: 500, lineHeight: 0.92, letterSpacing: -1.5 }}>{t.title}</div>;
  const rule = (w: number | string) => <div style={{ display: "flex", width: w, height: 1.5, background: tone.line }} />;

  const block = bottom ? (
    <div
      style={{
        display: "flex",
        position: "absolute",
        left: 0,
        bottom: 0,
        width: W,
        height: photo ? 620 : H,
        background: blockBg,
        alignItems: "flex-end",
        padding: `0 ${pad + (sealOnBlock && !sealSide.left ? reserve : 0)}px ${pad - 6}px ${pad + (sealOnBlock && sealSide.left ? reserve : 0)}px`,
      }}
    >
      <div style={{ display: "flex", width: "100%", gap: 64, alignItems: "flex-end" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 22, flex: 1 }}>
          {title}
          {rule(90)}
          {names}
          {message}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 26, width: 520 }}>
          {details}
          {rule("100%")}
          {footer}
        </div>
      </div>
    </div>
  ) : (
    <div
      style={{
        display: "flex",
        position: "absolute",
        top: 0,
        [t.layout]: 0,
        width: photo ? 960 : W,
        height: H,
        background: blockBg,
        justifyContent: t.layout === "left" ? "flex-start" : "flex-end",
        padding: `${pad - 8 + (sealOnBlock && sealSide.top ? reserve - 40 : 0)}px ${pad + 10}px ${pad - 14 + (sealOnBlock && !sealSide.top ? reserve - 40 : 0)}px`,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 660, height: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {title}
          {rule(90)}
          {names}
          {message}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {rule("100%")}
          {details}
          {footer}
        </div>
      </div>
    </div>
  );

  const sealPos = {
    [sealSide.top ? "top" : "bottom"]: FRAME + 34,
    [sealSide.left ? "left" : "right"]: FRAME + 34,
  };

  const res = new ImageResponse(
    (
      <div style={{ display: "flex", position: "relative", width: W, height: H, background: plain, color: tone.text, fontFamily: SANS }}>
        {photo ? <img src={photo} width={W} height={H} alt="" style={{ position: "absolute", left: 0, top: 0, width: W, height: H }} /> : null}
        {photo ? <div style={{ display: "flex", position: "absolute", left: 0, top: 0, width: W, height: H, background: blockColor(t.overlayOpacity / 100) }} /> : null}
        {block}
        <div style={{ display: "flex", position: "absolute", left: FRAME, top: FRAME, width: W - FRAME * 2, height: H - FRAME * 2, border: `1.5px solid ${tone.line}` }} />
        <div style={{ display: "flex", position: "absolute", ...sealPos, opacity: t.seal.opacity / 100 }}>
          <img src={seal} width={SEAL} height={SEAL} alt="" style={{ width: SEAL, height: SEAL, objectFit: "contain" }} />
        </div>
      </div>
    ),
    { width: W, height: H, fonts: await fonts() },
  );
  return Buffer.from(await res.arrayBuffer());
}

const MAX_BYTES = 1000 * 1024;

/** PNG final, optimizado para quedar por debajo de 1 MB. */
export async function giftCardPng(t: GiftTemplate, d: GiftCardData, tenantName: string): Promise<Buffer> {
  const raw = await renderPng(t, d, tenantName);
  const lossless = await sharp(raw).png({ compressionLevel: 9, effort: 8 }).toBuffer();
  if (lossless.length <= MAX_BYTES) return lossless;
  for (const quality of [90, 75, 60]) {
    const out = await sharp(raw).png({ palette: true, quality, effort: 8, dither: 1, compressionLevel: 9 }).toBuffer();
    if (out.length <= MAX_BYTES) return out;
  }
  return sharp(raw).png({ palette: true, colors: 128, dither: 1, compressionLevel: 9 }).toBuffer();
}

/** Vista previa liviana (JPEG de 800 px de ancho). */
export async function giftCardPreview(t: GiftTemplate, d: GiftCardData, tenantName: string): Promise<Buffer> {
  return sharp(await renderPng(t, d, tenantName)).resize(800).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
}

/** PDF de una página (20 × 12,5 cm) con la tarjeta a sangre. */
export async function giftCardPdf(t: GiftTemplate, d: GiftCardData, tenantName: string): Promise<Buffer> {
  const jpg = await sharp(await renderPng(t, d, tenantName)).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Gift Card ${d.code} · ${tenantName}`);
  pdf.setAuthor(tenantName);
  pdf.setCreator(tenantName);
  pdf.setProducer(tenantName);
  const img = await pdf.embedJpg(jpg);
  const pw = 566.93; // 20 cm
  const ph = (pw * H) / W;
  const page = pdf.addPage([pw, ph]);
  page.drawImage(img, { x: 0, y: 0, width: pw, height: ph });
  return Buffer.from(await pdf.save());
}
