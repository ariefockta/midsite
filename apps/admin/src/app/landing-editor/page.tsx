import { redirect } from "next/navigation";
import { getCurrentTenantContext, hasMinRole } from "@/lib/rbac";
import { serviceHeaders } from "@/lib/postgrest-service";
import { LandingEditorForm } from "./form";
import { saveLandingPageAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";

async function getLandingPageData(tenantId: string) {
  const res = await fetch(
    `${POSTGREST_URL}/theme_settings?tenant_id=eq.${encodeURIComponent(tenantId)}&select=content_json&limit=1`,
    { headers: serviceHeaders(), cache: "no-store" },
  );
  if (!res.ok) return {};
  const rows = await res.json();
  return rows[0]?.content_json?.landingPage ?? {};
}

export default async function LandingEditorPage() {
  const ctx = await getCurrentTenantContext();
  if (!ctx.tenant || !hasMinRole(ctx.role, "admin")) redirect("/");

  const data = await getLandingPageData(ctx.tenant.id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-headline-md text-on-surface">Landing Page Editor</h1>
        <p className="text-body-md text-on-surface-variant mt-1">Atur konten 7 section landing page Anda.</p>
      </div>
      <LandingEditorForm initialData={data} action={saveLandingPageAction} />
    </div>
  );
}
