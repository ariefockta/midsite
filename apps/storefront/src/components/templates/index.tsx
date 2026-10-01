// Template resolver - pilih layout berdasarkan template_id dari theme_settings
import { TempleteLentera } from "./lentera";
import { TemplateNusantara } from "./nusantara";
import { TemplateKopi } from "./kopi";
import { TemplateTekno } from "./tekno";
import { TemplateAlam } from "./alam";
import { TemplateLandingPage } from "./landingpage";
import type { PublicProduct, PublicVoucher } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  templateId: string;
  tenantName: string;
  products: PublicProduct[];
  vouchers?: PublicVoucher[];
  content?: ContentSettings;
  planId?: string;
  whatsappNumber?: string;
  primaryColor?: string;
  landingPage?: Record<string, unknown>;
}

export function StorefrontTemplate({ templateId, tenantName, products, vouchers = [], content, planId, whatsappNumber, primaryColor, landingPage }: Props) {
  switch (templateId) {
    case "landingpage":
      return <TemplateLandingPage tenantName={tenantName} content={content} whatsappNumber={whatsappNumber} primaryColor={primaryColor} landingPage={landingPage} />;
    case "nusantara":
      return <TemplateNusantara tenantName={tenantName} products={products} vouchers={vouchers} content={content} planId={planId} />;
    case "kopi":
      return <TemplateKopi tenantName={tenantName} products={products} content={content} planId={planId} />;
    case "tekno":
      return <TemplateTekno tenantName={tenantName} products={products} content={content} planId={planId} />;
    case "alam":
      return <TemplateAlam tenantName={tenantName} products={products} content={content} planId={planId} />;
    case "lentera":
    default:
      return <TempleteLentera tenantName={tenantName} products={products} content={content} planId={planId} />;
  }
}
