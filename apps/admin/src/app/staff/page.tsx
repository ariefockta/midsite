import Link from "next/link";
import { adminListTenants } from "@/lib/insforge";
import { getTenantQuota } from "@/lib/quota";
import { inviteStaffAction, removeStaffAction } from "./actions";

const POSTGREST_URL = process.env.POSTGREST_URL ?? "http://localhost:5430";
const INSFORGE_SERVICE_KEY = process.env.INSFORGE_SERVICE_KEY ?? "";

function authHeaders(): HeadersInit {
  const h: Record<string, string> = { "Content-Type": "application/json" };
  if (INSFORGE_SERVICE_KEY) h.Authorization = `Bearer ${INSFORGE_SERVICE_KEY}`;
  return h;
}

interface StaffMember {
  id: string;
  tenant_id: string;
  user_id: string | null;
  email: string;
  role: string;
  created_at: string;
}

const ROLE_STYLES: Record<string, string> = {
  admin: "bg-primary-container/20 text-primary",
  staff: "bg-tertiary-container/20 text-tertiary",
  viewer: "bg-surface-container-high text-on-surface-variant",
};

async function getStaffMembers(tenantId: string): Promise<StaffMember[]> {
  const res = await fetch(
    `${POSTGREST_URL}/user_membership?tenant_id=eq.${tenantId}&select=*`,
    { headers: authHeaders(), cache: "no-store" },
  );
  if (!res.ok) return [];
  return (await res.json()) as StaffMember[];
}

export default async function StaffPage() {
  const tenants = await adminListTenants();
  const activeTenant = tenants[0] ?? null;

  if (!activeTenant) {
    return (
      <div>
        <h1 className="text-headline-md text-on-surface">Staff</h1>
        <p className="mt-4 text-body-md text-on-surface-variant">Belum ada tenant.</p>
      </div>
    );
  }

  const [staff, quota] = await Promise.all([
    getStaffMembers(activeTenant.id),
    getTenantQuota(activeTenant.id),
  ]);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-headline-md text-on-surface">Staff</h1>
          <p className="text-body-md text-on-surface-variant mt-1">
            {activeTenant.name} — {staff.length} anggota
          </p>
        </div>
      </div>

      {/* Quota Warning */}
      {!quota.canAddStaff && (
        <div className="bg-secondary-container/10 border border-secondary-container rounded-2xl p-5 flex items-start gap-3">
          <span className="material-symbols-outlined text-secondary text-[22px] mt-0.5">warning</span>
          <div>
            <p className="text-body-md font-semibold text-secondary">Batas staff tercapai</p>
            <p className="text-body-md text-on-surface-variant mt-1">
              Plan <span className="font-semibold">{quota.plan.name}</span> mendukung maksimal {quota.plan.maxStaff} anggota.
            </p>
            <Link
              href="/billing"
              className="inline-flex items-center gap-1 mt-3 text-body-md text-primary font-semibold hover:underline"
            >
              <span className="material-symbols-outlined text-[16px]">upgrade</span>
              Upgrade Plan
            </Link>
          </div>
        </div>
      )}

      {/* Staff Table */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 shadow-card overflow-hidden">
        {staff.length === 0 ? (
          <div className="p-12 text-center">
            <span className="material-symbols-outlined text-[48px] text-outline-variant/50">group</span>
            <p className="mt-4 text-body-lg text-on-surface-variant">Belum ada anggota staff.</p>
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="border-b border-outline-variant/30 bg-surface-container-low">
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Email</th>
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Role</th>
                <th className="text-left px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider hidden md:table-cell">Bergabung</th>
                <th className="text-right px-6 py-4 text-label-sm font-label text-on-surface-variant uppercase tracking-wider">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {staff.map((member) => (
                <tr key={member.id} className="hover:bg-surface-container-low/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-body-md text-on-surface font-medium">{member.email}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-3 py-1 rounded-full text-label-sm font-label font-medium ${
                      ROLE_STYLES[member.role] ?? ROLE_STYLES.viewer
                    }`}>
                      {member.role}
                    </span>
                  </td>
                  <td className="px-6 py-4 hidden md:table-cell">
                    <span className="text-body-md text-on-surface-variant">
                      {new Date(member.created_at).toLocaleDateString("id-ID", { dateStyle: "medium" })}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <form action={removeStaffAction} className="inline">
                      <input type="hidden" name="id" value={member.id} />
                      <button
                        type="submit"
                        className="text-error hover:text-on-error-container transition-colors p-1 rounded-lg hover:bg-error-container/20"
                        title="Hapus anggota"
                      >
                        <span className="material-symbols-outlined text-[18px]">person_remove</span>
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Invite Staff Form */}
      {quota.canAddStaff && (
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-6 shadow-card">
          <h2 className="text-title-lg text-on-surface mb-4 flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">person_add</span>
            Invite Staff
          </h2>
          <form action={inviteStaffAction} className="flex flex-col sm:flex-row gap-4">
            <input type="hidden" name="tenant_id" value={activeTenant.id} />
            <input
              name="email"
              type="email"
              placeholder="Email"
              required
              className="flex-1 px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface placeholder:text-outline focus:outline-none focus:border-primary transition-colors"
            />
            <select
              name="role"
              defaultValue="staff"
              className="px-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-lowest text-body-md text-on-surface focus:outline-none focus:border-primary transition-colors"
            >
              <option value="admin">Admin</option>
              <option value="staff">Staff</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              type="submit"
              className="px-6 py-2.5 bg-primary text-on-primary rounded-full text-body-md font-medium hover:bg-tertiary transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]">send</span>
              Invite
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
