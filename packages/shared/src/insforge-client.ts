// Wrapper SDK Insforge untuk Next.js. Sumber kebenaran utama isolasi tenant
// adalah RLS di PostgreSQL (lihat design.md bagian "Tenant Isolation Strategy"),
// tetapi wrapper ini menambahkan filter `tenant_id` eksplisit pada setiap call
// PostgREST sebagai defense-in-depth dan untuk traceability.
//
// Catatan: kami sengaja tidak memakai `@insforge/sdk` resmi di tahap MVP ini
// agar paket tetap minimal dan mudah di-stub untuk testing. SDK resmi dapat
// dipasang belakangan dengan signature yang sama.

import { TenantMismatchError } from "./errors";
import type { RequestContext } from "./context";

export interface InsforgeClientConfig {
  /** Base URL Insforge backend, mis. http://localhost:7130 */
  baseUrl: string;
  /** Anon key untuk akses publik (anon role). */
  anonKey?: string;
  /** Service key untuk operasi server-side (jangan dibawa ke browser). */
  serviceKey?: string;
}

/**
 * Hasil query PostgREST yang sudah diparse + status HTTP.
 */
export interface QueryResult<T> {
  data: T;
  status: number;
}

export interface PostgrestFilter {
  /** Field tenant_id yang akan disuntik secara wajib oleh wrapper. */
  tenantField?: "tenant_id" | string;
  /** Filter tambahan, mis. { status: "eq.published" }. */
  where?: Record<string, string>;
  select?: string;
  order?: string;
  limit?: number;
  offset?: number;
}

/**
 * Client Insforge yang sudah di-bind ke RequestContext. Setiap method secara
 * otomatis menyertakan filter `tenant_id` dari context sebagai sabuk pengaman
 * di atas RLS.
 */
export interface TenantClient {
  ctx: RequestContext;
  from<T>(table: string): TenantTableClient<T>;
}

export interface TenantTableClient<T> {
  list(filter?: PostgrestFilter): Promise<QueryResult<T[]>>;
  findById(id: string): Promise<T>;
  insert(row: Omit<T, "id" | "tenant_id" | "created_at" | "updated_at">): Promise<T>;
  update(id: string, patch: Partial<T>): Promise<T>;
  delete(id: string): Promise<void>;
}

/**
 * Buat client root tanpa tenant binding. Dipakai oleh middleware untuk
 * resolusi tenant awal (lookup `tenant.subdomain` atau `custom_domain.host`).
 */
export function createInsforgeClient(_config: InsforgeClientConfig) {
  // Implementasi REST ke `/api/database/...` Insforge akan ditambahkan saat
  // service Insforge sudah tersedia. Stub ini menjamin kontrak antarmuka
  // stabil sehingga storefront/admin dapat dikompilasi sejak dini.
  return {
    /** Resolve tenant_id dari host (subdomain atau custom domain). */
    async resolveTenantByHost(_host: string): Promise<{ tenantId: string } | null> {
      return null;
    },
  };
}

/**
 * Bind client ke context dan kembalikan TenantClient yang menyuntik
 * `tenant_id=eq.{ctx.tenantId}` di setiap query.
 */
export function tenantClient(_config: InsforgeClientConfig, ctx: RequestContext): TenantClient {
  return {
    ctx,
    from<T>(table: string): TenantTableClient<T> {
      // Stub minimal — implementasi konkret memakai fetch ke
      // `${baseUrl}/api/database/records/${table}?tenant_id=eq.${ctx.tenantId}&...`
      // dengan header `Authorization: Bearer ${ctx.insforgeJwt}`.
      // Saat ini melempar error agar pemanggilan terdeteksi dini.
      const notImplemented = (op: string): never => {
        throw new Error(
          `tenantClient.from(${table}).${op}() belum diimplementasi (stub MVP). Implementasikan saat Insforge backend siap.`,
        );
      };
      return {
        list: () => notImplemented("list"),
        findById: () => notImplemented("findById"),
        insert: () => notImplemented("insert"),
        update: () => notImplemented("update"),
        delete: () => notImplemented("delete"),
      };
    },
  };
}

/**
 * Guard utility: lempar TenantMismatchError jika tenant_id row tidak cocok
 * dengan context. Dipanggil setelah single-row fetch sebagai defense-in-depth.
 */
export function assertSameTenant(rowTenantId: string, ctx: RequestContext): void {
  if (rowTenantId !== ctx.tenantId) {
    throw new TenantMismatchError(rowTenantId, ctx.tenantId);
  }
}
