"use server";

import { adminCreateCategory, adminDeleteCategory, adminListCategories } from "@/lib/insforge";
import { slugify } from "@midsite/domain";
import { revalidatePath } from "next/cache";
import { getTenantQuota } from "@/lib/quota";
import { canAddCategory } from "@midsite/shared/plans";

export async function createCategoryAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();

  if (!tenantId || !name) return;

  // Enforce category limit per plan
  const quota = await getTenantQuota(tenantId);
  const categories = await adminListCategories(tenantId);
  if (!canAddCategory(quota.planId, categories.length)) {
    console.error(`Category limit reached for plan ${quota.planId} (max ${quota.plan.maxCategories})`);
    return;
  }

  const slug = slugify(name) || `kategori-${Date.now()}`;

  try {
    await adminCreateCategory({ tenantId, name, slug });
  } catch (error) {
    console.error("Failed to create category:", error);
    return;
  }

  revalidatePath("/products/categories");
  revalidatePath("/products");
  revalidatePath("/products/new");
}

export async function deleteCategoryAction(formData: FormData): Promise<void> {
  const categoryId = String(formData.get("category_id") ?? "");
  if (!categoryId) return;

  try {
    await adminDeleteCategory(categoryId);
  } catch (error) {
    console.error("Failed to delete category:", error);
    return;
  }

  revalidatePath("/products/categories");
  revalidatePath("/products");
  revalidatePath("/products/new");
}
