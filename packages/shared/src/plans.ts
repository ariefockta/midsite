// Plan definitions — single source of truth for quota & feature gating
// Used by: landing page pricing, merchant admin (quota check), super admin

export interface PlanConfig {
  id: string;
  name: string;
  tagline: string;
  priceIdr: number;
  maxProducts: number; // -1 = unlimited
  maxStaff: number; // -1 = unlimited
  maxCategories: number; // -1 = unlimited
  maxDomains: number;
  features: {
    customDomain: boolean;
    analytics: boolean;
    advancedAnalytics: boolean;
    voucher: boolean;
    emailNotification: boolean;
    multiTemplate: boolean;
    exportCsv: boolean;
    chatSupport: boolean;
    prioritySupport: boolean;
    whatsappSupport: boolean;
    dedicatedManager: boolean;
    apiAccess: boolean;
    whiteLabel: boolean;
  };
}

export const PLANS = {
  starter: {
    id: "starter",
    name: "Starter",
    tagline: "Untuk mulai berjualan online",
    priceIdr: 0,
    maxProducts: 5,
    maxStaff: 1,
    maxCategories: 5,
    maxDomains: 0,
    features: {
      customDomain: false,
      analytics: false,
      advancedAnalytics: false,
      voucher: false,
      emailNotification: false,
      multiTemplate: false,
      exportCsv: false,
      chatSupport: false,
      prioritySupport: false,
      whatsappSupport: false,
      dedicatedManager: false,
      apiAccess: false,
      whiteLabel: false,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Untuk toko yang sedang berkembang",
    priceIdr: 99000,
    maxProducts: 100,
    maxStaff: 5,
    maxCategories: -1,
    maxDomains: 1,
    features: {
      customDomain: true,
      analytics: true,
      advancedAnalytics: false,
      voucher: true,
      emailNotification: true,
      multiTemplate: true,
      exportCsv: true,
      chatSupport: true,
      prioritySupport: false,
      whatsappSupport: false,
      dedicatedManager: false,
      apiAccess: false,
      whiteLabel: false,
    },
  },
  business: {
    id: "business",
    name: "Business",
    tagline: "Untuk bisnis dengan operasi lebih besar",
    priceIdr: 299000,
    maxProducts: -1,
    maxStaff: -1,
    maxCategories: -1,
    maxDomains: 5,
    features: {
      customDomain: true,
      analytics: true,
      advancedAnalytics: true,
      voucher: true,
      emailNotification: true,
      multiTemplate: true,
      exportCsv: true,
      chatSupport: true,
      prioritySupport: true,
      whatsappSupport: true,
      dedicatedManager: false,
      apiAccess: true,
      whiteLabel: true,
    },
  },
} satisfies Record<string, PlanConfig>;

export const PLAN_ORDER = ["starter", "pro", "business"] as const;

export function normalizePlanId(planId: string): keyof typeof PLANS {
  if (planId === "free" || planId === "starter") return "starter";
  if (planId === "basic") return "pro";
  if (planId === "business") return "business";
  if (planId === "pro") return "pro";
  return "starter";
}

export function getPlanById(planId: string): PlanConfig {
  const fallback = PLANS.starter;
  if (!fallback) throw new Error("Starter plan is not configured");
  return PLANS[normalizePlanId(planId)] ?? fallback;
}

export function getPlanFeatureLabels(planId: string): string[] {
  const plan = getPlanById(planId);
  if (plan.id === "starter") {
    return ["5 produk", "5 kategori", "1 admin", "Subdomain gratis", "Pesan via WhatsApp", "FAQ page", "Kelola pesanan manual", "1 template"];
  }
  if (plan.id === "pro") {
    return ["100 produk", "Unlimited kategori", "5 staff", "1 custom domain", "Checkout & pembayaran online", "Lacak pesanan", "Voucher & diskon", "Analitik", "Multi template", "Export CSV"];
  }
  return ["Unlimited produk", "Unlimited staff", "5 custom domain", "Semua fitur Pro", "Analitik lanjutan", "API access", "White-label", "Priority support"];
}

/** Check if adding one more product would exceed quota */
export function canAddProduct(planId: string, currentCount: number): boolean {
  const plan = getPlanById(planId);
  if (plan.maxProducts === -1) return true;
  return currentCount < plan.maxProducts;
}

/** Check if adding one more category would exceed quota */
export function canAddCategory(planId: string, currentCount: number): boolean {
  const plan = getPlanById(planId);
  if (plan.maxCategories === -1) return true;
  return currentCount < plan.maxCategories;
}

/** Check if adding one more staff would exceed quota */
export function canAddStaff(planId: string, currentCount: number): boolean {
  const plan = getPlanById(planId);
  if (plan.maxStaff === -1) return true;
  return currentCount < plan.maxStaff;
}

/** Check if a feature is available for the plan */
export function hasFeature(planId: string, feature: keyof PlanConfig["features"]): boolean {
  const plan = getPlanById(planId);
  return plan.features[feature];
}
