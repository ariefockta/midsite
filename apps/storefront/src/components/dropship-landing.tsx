// Dropship full-page renderer: composes an ordered set of product_section rows
// into a single landing page. Gated upstream on tenant.store_type === 'dropship'.
// Styling mirrors src/components/templates/landingpage.tsx (self-contained,
// section-per-block, primary-color CTA buttons).

import type {
  ProductSection,
  FeaturesConfig,
  FaqConfig,
} from "@/lib/insforge";

interface Props {
  productTitle: string;
  sections: ProductSection[];
  primaryColor?: string;
}

/** Narrow config_json into a typed features payload (defensive: DB is jsonb). */
function asFeatures(config: Record<string, unknown>): FeaturesConfig["items"] {
  const items = (config as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  return items
    .filter((it): it is Record<string, unknown> => typeof it === "object" && it !== null)
    .map((it) => ({
      title: String(it.title ?? ""),
      description: it.description != null ? String(it.description) : undefined,
      icon: it.icon != null ? String(it.icon) : undefined,
    }))
    .filter((it) => it.title.length > 0);
}

/** Narrow config_json into a typed FAQ payload. */
function asFaq(config: Record<string, unknown>): FaqConfig["items"] {
  const items = (config as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  return items
    .filter((it): it is Record<string, unknown> => typeof it === "object" && it !== null)
    .map((it) => ({
      question: String(it.question ?? ""),
      answer: String(it.answer ?? ""),
    }))
    .filter((it) => it.question.length > 0);
}

function CtaButton({ label, url, color }: { label: string; url: string; color: string }) {
  if (!label || !url) return null;
  const external = url.startsWith("http://") || url.startsWith("https://");
  return (
    <a
      href={url}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="inline-flex items-center gap-3 px-8 py-4 rounded-full text-white font-bold text-lg shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
      style={{ backgroundColor: color }}
    >
      {label}
    </a>
  );
}

function SectionBlock({ section, primaryColor }: { section: ProductSection; primaryColor: string }) {
  const { section_type, heading, body, media_url, cta_label, cta_url, config_json } = section;

  switch (section_type) {
    case "hero":
      return (
        <section className="relative px-4 py-16 md:py-24 text-center overflow-hidden">
          {media_url && (
            <>
              <img
                src={media_url}
                alt={heading || "hero"}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/50" />
            </>
          )}
          <div className={`relative max-w-3xl mx-auto ${media_url ? "text-white" : "text-gray-900"}`}>
            {heading && (
              <h1 className="text-3xl md:text-5xl font-extrabold leading-tight tracking-tight">
                {heading}
              </h1>
            )}
            {body && (
              <p className={`mt-4 text-base md:text-lg leading-relaxed max-w-2xl mx-auto ${media_url ? "text-white/90" : "text-gray-600"}`}>
                {body}
              </p>
            )}
            {cta_label && cta_url && (
              <div className="mt-8">
                <CtaButton label={cta_label} url={cta_url} color={primaryColor} />
              </div>
            )}
          </div>
        </section>
      );

    case "text":
      return (
        <section className="px-4 py-12 md:py-16">
          <div className="max-w-3xl mx-auto text-center">
            {heading && (
              <h2 className="text-xl md:text-3xl font-bold mb-6" style={{ color: primaryColor }}>
                {heading}
              </h2>
            )}
            {body && (
              <p className="text-base md:text-lg text-gray-600 leading-relaxed whitespace-pre-line max-w-2xl mx-auto">
                {body}
              </p>
            )}
          </div>
        </section>
      );

    case "image":
      if (!media_url) return null;
      return (
        <section className="px-4 py-12 md:py-16">
          <div className="max-w-3xl mx-auto">
            {heading && (
              <h2 className="text-xl md:text-3xl font-bold text-center mb-8" style={{ color: primaryColor }}>
                {heading}
              </h2>
            )}
            <div className="rounded-2xl overflow-hidden shadow-lg mx-auto max-w-2xl">
              <img src={media_url} alt={heading || ""} className="w-full h-auto" />
            </div>
          </div>
        </section>
      );

    case "features": {
      const items = asFeatures(config_json);
      if (items.length === 0) return null;
      return (
        <section className="px-4 py-12 md:py-16 bg-gray-50">
          <div className="max-w-2xl mx-auto">
            {heading && (
              <h2 className="text-xl md:text-3xl font-bold text-center mb-8">{heading}</h2>
            )}
            <div className="space-y-4">
              {items.map((item, i) => (
                <div key={i} className="flex items-start gap-4 p-4 bg-white rounded-xl shadow-sm border border-gray-100">
                  <span
                    className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {item.icon || "✓"}
                  </span>
                  <div className="pt-0.5">
                    <p className="text-base font-semibold text-gray-800 leading-snug">{item.title}</p>
                    {item.description && (
                      <p className="text-sm text-gray-600 leading-relaxed mt-1">{item.description}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "cta":
      return (
        <section className="px-4 py-12 md:py-16 text-center">
          <div className="max-w-2xl mx-auto">
            {heading && <h2 className="text-xl md:text-3xl font-bold mb-4">{heading}</h2>}
            {body && <p className="text-base text-gray-600 leading-relaxed mb-8">{body}</p>}
            <CtaButton label={cta_label} url={cta_url} color={primaryColor} />
          </div>
        </section>
      );

    case "faq": {
      const items = asFaq(config_json);
      if (items.length === 0) return null;
      return (
        <section className="px-4 py-12 md:py-16">
          <div className="max-w-2xl mx-auto">
            {heading && (
              <h2 className="text-xl md:text-3xl font-bold text-center mb-8">{heading}</h2>
            )}
            <div className="space-y-3">
              {items.map((item, i) => (
                <details key={i} className="group rounded-xl border border-gray-200 bg-white p-4">
                  <summary className="cursor-pointer list-none font-semibold text-gray-800 flex items-center justify-between">
                    {item.question}
                    <span className="ml-4 text-gray-400 transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      );
    }

    case "video": {
      if (!media_url) return null;
      return (
        <section className="px-4 py-12 md:py-16">
          <div className="max-w-3xl mx-auto text-center">
            {heading && <h2 className="text-xl md:text-3xl font-bold mb-8">{heading}</h2>}
            <div className="relative w-full overflow-hidden rounded-2xl shadow-lg" style={{ paddingTop: "56.25%" }}>
              <iframe
                src={media_url}
                title={heading || "video"}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </section>
      );
    }

    default:
      return null;
  }
}

export function DropshipLanding({ productTitle, sections, primaryColor = "#00535b" }: Props) {
  if (sections.length === 0) {
    return (
      <section className="px-4 py-20 text-center">
        <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{productTitle}</h1>
        <p className="mt-4 text-gray-500">Halaman produk ini belum memiliki konten.</p>
      </section>
    );
  }
  return (
    <div className="min-h-screen bg-white text-gray-900">
      {sections.map((section) => (
        <SectionBlock key={section.id} section={section} primaryColor={primaryColor} />
      ))}
    </div>
  );
}
