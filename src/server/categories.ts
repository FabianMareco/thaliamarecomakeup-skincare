import "server-only";
import { CATEGORY_KEYS, DEFAULT_CATEGORY_LOOK, categoryLook, categoryLookSchema, type CategoryKey, type CategoryLook } from "@/lib/domain/categories";
import { assertAssets, claimAssets, deleteAssets } from "./assets";
import { tenantRef } from "./db";
import { UserError } from "./errors";

// Imágenes de las categorías de /turnos: tenants/{id}.categories.{skincare|makeup}.

export async function loadCategoryLooks(): Promise<Record<CategoryKey, CategoryLook>> {
  const stored = (await tenantRef().get()).get("categories");
  return { skincare: categoryLook(stored, "skincare"), makeup: categoryLook(stored, "makeup") };
}

export async function saveCategoryLook(key: CategoryKey, raw: unknown): Promise<CategoryLook> {
  if (!CATEGORY_KEYS.includes(key)) throw new UserError("Categoría inválida");
  const p = categoryLookSchema.safeParse(raw);
  if (!p.success) throw new UserError(p.error.issues[0]?.message ?? "Revisá los datos de la categoría.");
  const look = p.data;
  const before = (await loadCategoryLooks())[key];
  const ids = look.image ? [look.image.fileId] : [];
  await assertAssets(ids, "public");
  await claimAssets(ids);
  await tenantRef().set({ categories: { [key]: look } }, { mergeFields: [`categories.${key}`] });
  // La foto anterior solo la usaba esta categoría.
  const other = (await loadCategoryLooks())[key === "skincare" ? "makeup" : "skincare"];
  const old = before.image?.fileId;
  if (old && old !== look.image?.fileId && old !== other.image?.fileId) await deleteAssets([old]);
  return look;
}

export async function resetCategoryLook(key: CategoryKey): Promise<CategoryLook> {
  return saveCategoryLook(key, DEFAULT_CATEGORY_LOOK[key]);
}
