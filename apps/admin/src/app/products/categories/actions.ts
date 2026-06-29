"use server";

import { adminCreateCategory, adminDeleteCategory } from "@/lib/insforge";
import { slugify } from "@midsite/domain";
import { revalidatePath } from "next/cache";

export async function createCategoryAction(formData: FormData): Promise<void> {
  const tenantId = String(formData.get("tenant_id") ?? "");
  const name = String(formData.get("name") ?? "").trim();

  if (!tenantId || !name) return;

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
