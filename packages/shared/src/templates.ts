export const STOREFRONT_TEMPLATES = [
  { id: "lentera", name: "Starter", description: "Bersih dan minimalis" },
  { id: "nusantara", name: "Katalog", description: "Grid produk menonjol" },
  { id: "kopi", name: "Boutique", description: "Elegan dan hangat" },
  { id: "tekno", name: "Modern", description: "Tajam dan profesional" },
  { id: "alam", name: "Organic", description: "Natural dan lembut" },
] as const;

export function templatesForPlan(planId: string) {
  return planId === "starter" ? STOREFRONT_TEMPLATES.slice(0, 1) : STOREFRONT_TEMPLATES;
}
