// Template resolver — pilih layout berdasarkan template_id dari theme_settings
import { TempleteLentera } from "./lentera";
import { TemplateNusantara } from "./nusantara";
import { TemplateKopi } from "./kopi";
import type { PublicProduct } from "@/lib/insforge";

interface Props {
  templateId: string;
  tenantName: string;
  products: PublicProduct[];
}

export function StorefrontTemplate({ templateId, tenantName, products }: Props) {
  switch (templateId) {
    case "nusantara":
      return <TemplateNusantara tenantName={tenantName} products={products} />;
    case "kopi":
      return <TemplateKopi tenantName={tenantName} products={products} />;
    case "lentera":
    default:
      return <TempleteLentera tenantName={tenantName} products={products} />;
  }
}
