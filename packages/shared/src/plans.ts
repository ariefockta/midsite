// Plan definitions — single source of truth for quota & feature gating
// Used by: landing page pricing, merchant admin (quota check), super admin

export interface PlanConfig {
  id: string;
  name: string;
  priceIdr: number;
  maxProducts: number; // -1 = unlimited
  maxStaff: number; // -1 = unlimited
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

export const PLANS: Record<string, PlanConfig> = {
  starter: {
    id: "starter",
    name: "Starter",
    priceIdr: 0,
    maxProducts: 5,
    maxStaff: 1,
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
  basic: {
    id: "basic",
    name: "Basic",
    priceIdr: 49000,
    maxProducts: 100,
    maxStaff: 3,
    maxDomains: 1,
    features: {
      customDomain: true,
      analytics: true,
      advancedAnalytics: false,
      voucher: true,
      emailNotification: true,
      multiTemplate: false,
      exportCsv: false,
      chatSupport: true,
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
    priceIdr: 199000,
    maxProducts: 1000,
    maxStaff: 10,
    maxDomains: 3,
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
      apiAccess: false,
      whiteLabel: false,
    },
  },
  business: {
    id: "business",
    name: "Business",
    priceIdr: 499000,
    maxProducts: -1,
    maxStaff: -1,
    maxDomains: 10,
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
      dedicatedManager: true,
      apiAccess: true,
      whiteLabel: true,
    },
  },
};

export function getPlanById(planId: string): PlanConfig {
  return PLANS[planId] ?? PLANS.starter;
}

/** Check if adding one more product would exceed quota */
export function canAddProduct(planId: string, currentCount: number): boolean {
  const plan = getPlanById(planId);
  if (plan.maxProducts === -1) return true;
  return currentCount < plan.maxProducts;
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
