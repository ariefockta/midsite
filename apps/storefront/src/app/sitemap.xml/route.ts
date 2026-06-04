// Dynamic sitemap.xml per tenant (Req 16.2)
// Generates sitemap with published products + static pages

import { NextRequest, NextResponse } from "next/server";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

export async function GET(req: NextRequest) {
  const host = req.headers.get("host") ?? "localhost:3000";
  const subdomain = host.split(".")[0];
  if (!subdomain || subdomain === "localhost:3000") {
    return new NextResponse("<!-- no tenant -->", { headers: { "Content-Type": "application/xml" } });
  }

  // Get tenant
  const tenantRes = await fetch(
    `${POSTGREST_URL}/tenant?subdomain=eq.${encodeURIComponent(subdomain)}&select=id&limit=1`,
    { cache: "no-store" },
  );
  if (!tenantRes.ok) return new NextResponse("<urlset/>", { headers: { "Content-Type": "application/xml" } });
  const tenants = await tenantRes.json();
  const tenant = tenants[0];
  if (!tenant) return new NextResponse("<urlset/>", { headers: { "Content-Type": "application/xml" } });

  // Get published products
  const prodRes = await fetch(
    `${POSTGREST_URL}/product?tenant_id=eq.${tenant.id}&status=eq.published&select=slug,updated_at&order=updated_at.desc`,
    { next: { revalidate: 3600 } },
  );
  const products = prodRes.ok ? await prodRes.json() : [];

  const baseUrl = `http://${host}`;
  const staticPages = [
    { loc: "/", priority: "1.0" },
    { loc: "/shop", priority: "0.9" },
    { loc: "/faq", priority: "0.5" },
    { loc: "/account", priority: "0.3" },
  ];

  const urls = [
    ...staticPages.map((p) => `
    <url>
      <loc>${baseUrl}${p.loc}</loc>
      <priority>${p.priority}</priority>
      <changefreq>daily</changefreq>
    </url>`),
    ...products.map((p: { slug: string; updated_at: string }) => `
    <url>
      <loc>${baseUrl}/p/${p.slug}</loc>
      <lastmod>${p.updated_at?.slice(0, 10) ?? new Date().toISOString().slice(0, 10)}</lastmod>
      <priority>0.8</priority>
      <changefreq>weekly</changefreq>
    </url>`),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  ${urls.join("")}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
