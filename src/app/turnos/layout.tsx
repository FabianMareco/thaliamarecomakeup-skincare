import { connection } from "next/server";
import { SiteFooter, SiteHeader } from "@/components/editorial";
import { WhatsAppLink } from "@/components/site";
import { WA_MESSAGES } from "@/lib/domain/whatsappMessages";
import { getTenant } from "@/server/repo/tenant";

export default async function TurnosLayout({ children }: LayoutProps<"/turnos">) {
  await connection();
  const tenant = await getTenant();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-espresso focus:px-4 focus:py-2 focus:text-ivory">
        Ir al contenido
      </a>
      <SiteHeader name={tenant.name} />
      <main id="contenido" className="w-full flex-1">
        {children}
      </main>
      <SiteFooter name={tenant.name} zone={tenant.publicZone} whatsapp={<WhatsAppLink number={tenant.whatsappNumber} text={WA_MESSAGES.general} />} />
    </div>
  );
}
