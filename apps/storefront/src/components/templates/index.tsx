// Template resolver â€” pilih layout berdasarkan template_id dari theme_settings
import { TempleteLentera } from "./lentera";
import { TemplateNusantara } from "./nusantara";
import { TemplateKopi } from "./kopi";
import { TemplateTekno } from "./tekno";
import { TemplateAlam } from "./alam";
import type { PublicProduct, PublicVoucher } from "@/lib/insforge";
import type { ContentSettings } from "@/lib/theme";

interface Props {
  templateId: string;
  tenantName: string;
  products: PublicProduct[];
  vouchers?: PublicVoucher[];
  content?: ContentSettings;
}

export function StorefrontTemplate({ templateId, tenantName, products, vouchers = [], content }: Props) {
  switch (templateId) {
    case "nusantara":
      return <TemplateNusantara tenantName={tenantName} products={products} vouchers={vouchers} content={content} />;
    case "kopi":
      return <TemplateKopi tenantName={tenantName} products={products} content={content} />;
    case "tekno":
      return <TemplateTekno tenantName={tenantName} products={products} content={content} />;
    case "alam":
      return <TemplateAlam tenantName={tenantName} products={products} content={content} />;
    case "lentera":
    default:
      return <TempleteLentera tenantName={tenantName} products={products} content={content} />;
  }
}

