import "server-only";
import { transaction } from "@midsite/database";

export interface CreateTenantWorkspaceInput {
  subdomain: string;
  name: string;
  storeType: "ecommerce" | "affiliate" | "dropship";
  userId: string;
  ownerName: string;
  email: string;
  phone: string;
  planCode: string;
  subscriptionStatus: "active" | "pending_payment";
  templateId: string;
  primaryColor: string;
  secondaryColor: string;
  contentJson: Record<string, unknown>;
}

export async function createTenantWorkspace(
  input: CreateTenantWorkspaceInput,
  runTransaction: typeof transaction = transaction,
): Promise<{
  tenantId: string;
  subdomain: string;
  subscriptionId: string;
}> {
  return runTransaction(async (client) => {
    const tenantResult = await client.query<{ id: string; subdomain: string }>(
      `INSERT INTO tenant (subdomain, name, store_type)
       VALUES ($1, $2, $3)
       RETURNING id, subdomain`,
      [input.subdomain, input.name, input.storeType],
    );
    const tenant = tenantResult.rows[0];
    if (!tenant) throw new Error("Tenant insert returned no row");

    const membershipResult = await client.query<{ id: string }>(
      `INSERT INTO user_membership
         (tenant_id, user_id, role, status, display_name, email, phone)
       VALUES ($1, $2, 'owner', 'active', $3, $4, $5)
       RETURNING id`,
      [tenant.id, input.userId, input.ownerName, input.email, input.phone],
    );
    if (!membershipResult.rows[0]) throw new Error("Owner membership insert returned no row");

    const subscriptionResult = await client.query<{ id: string }>(
      `INSERT INTO subscription (tenant_id, plan_code, status)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [tenant.id, input.planCode, input.subscriptionStatus],
    );
    const subscription = subscriptionResult.rows[0];
    if (!subscription) throw new Error("Subscription insert returned no row");

    const themeResult = await client.query<{ id: string }>(
      `INSERT INTO theme_settings
         (tenant_id, template_id, primary_color, secondary_color, published_at, content_json)
       VALUES ($1, $2, $3, $4, now(), $5::jsonb)
       RETURNING id`,
      [
        tenant.id,
        input.templateId,
        input.primaryColor,
        input.secondaryColor,
        JSON.stringify(input.contentJson),
      ],
    );
    if (!themeResult.rows[0]) throw new Error("Theme settings insert returned no row");

    return { tenantId: tenant.id, subdomain: tenant.subdomain, subscriptionId: subscription.id };
  });
}
