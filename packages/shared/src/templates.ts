export const STOREFRONT_TEMPLATES = [
  { id: "lentera", name: "Starter", description: "Bersih dan minimalis" },
  { id: "landingpage", name: "Landing Page", description: "Satu produk, high-converting" },
  { id: "nusantara", name: "Katalog", description: "Grid produk menonjol" },
  { id: "kopi", name: "Boutique", description: "Elegan dan hangat" },
  { id: "tekno", name: "Modern", description: "Tajam dan profesional" },
  { id: "alam", name: "Organic", description: "Natural dan lembut" },
] as const;

export function templatesForPlan(planId: string) {
  // Starter gets Lentera + Landing Page
  if (planId === "starter") return STOREFRONT_TEMPLATES.slice(0, 2);
  return [...STOREFRONT_TEMPLATES];
}
