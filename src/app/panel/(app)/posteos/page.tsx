import { requireAdmin } from "@/server/auth";
import { PostEditor } from "./PostEditor";

export const metadata = { title: "Posteos" };

export default async function PosteosPage() {
  await requireAdmin();
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Posteos</h1>
        <p className="text-sm leading-relaxed text-muted">
          Plantillas con la estética de tu web para publicar en Instagram o TikTok. Cambiá los textos, borrá lo que no quieras y, si querés, poné una
          foto tuya de fondo. Para publicar tus turnos libres, usá la imagen de <strong>Horarios</strong>.
        </p>
      </header>
      <PostEditor />
    </div>
  );
}
