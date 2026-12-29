import { defaultExpiry, giftCardDisplayStatus } from "@/lib/domain/giftCards";
import { formatARS } from "@/lib/domain/money";
import { arDateStr } from "@/lib/domain/time";
import { requireAdmin } from "@/server/auth";
import { listGiftCards } from "@/server/giftCards";
import { listServices } from "@/server/repo/services";
import { GiftCardsManager } from "./GiftCardsManager";

export const metadata = { title: "Gift cards" };

export default async function GiftCardsPage() {
  await requireAdmin();
  const today = arDateStr(new Date());
  const [cards, services] = await Promise.all([listGiftCards(), listServices({ activeOnly: true })]);
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Gift cards</h1>
        <p className="text-sm text-muted">Cuando cierres una venta por WhatsApp, cargá la gift card acá y mandale el PNG o el PDF a quien la regala.</p>
      </div>
      <GiftCardsManager
        today={today}
        defaultExpiresOn={defaultExpiry(today)}
        suggestions={services.sort((a, b) => a.order - b.order).map((s) => `${s.name} (${formatARS(s.price)})`)}
        cards={cards.map((c) => ({
          id: c.id,
          code: c.code,
          to: c.to,
          from: c.from,
          message: c.message,
          item: c.item,
          expiresOn: c.expiresOn,
          createdAt: arDateStr(c.createdAt),
          status: giftCardDisplayStatus(c, today),
        }))}
      />
    </div>
  );
}
