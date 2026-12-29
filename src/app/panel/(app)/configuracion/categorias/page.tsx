import Link from "next/link";
import { requireAdmin } from "@/server/auth";
import { loadCategoryLooks } from "@/server/categories";
import { CategoriesEditor } from "./CategoriesEditor";

export const metadata = { title: "Imágenes de categorías" };

export default async function CategoriasPage() {
  await requireAdmin();
  const looks = await loadCategoryLooks();
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Link href="/panel/configuracion" className="text-sm text-accent underline-offset-4 hover:underline">
          ← Configuración
        </Link>
        <h1 className="font-display text-[2.1rem] font-medium leading-[1.05] tracking-[-0.01em]">Imágenes de categorías</h1>
        <p className="text-sm text-muted">
          Las fotos de las tarjetas «Tratamientos faciales» y «Maquillaje &amp; peinado» de la{" "}
          <Link href="/turnos" target="_blank" className="text-accent underline underline-offset-4">
            página de turnos
          </Link>
          . Usá fotos tuyas o con permiso de quien aparece.
        </p>
      </div>
      <CategoriesEditor initial={looks} />
    </div>
  );
}
