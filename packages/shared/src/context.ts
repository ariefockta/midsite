import type { ActorKind, CustomerId, Role, TenantId, UserId } from "./types";

// RequestContext immutable, dibuat satu kali di middleware Next.js dan
// diteruskan ke setiap pemanggilan ke Insforge. Lihat design.md bagian
// "Components and Interfaces / 1. Tenant Resolver & Auth Middleware".
export type Actor =
  | { kind: "customer"; customerId: CustomerId }
  | { kind: "staff"; userId: UserId; role: Role }
  | { kind: "anonymous" }
  | { kind: "system"; reason: string };

export interface RequestContext {
  readonly tenantId: TenantId;
  readonly actor: Actor;
  readonly correlationId: string;
  readonly ipAddress: string;
  /** JWT Insforge yang akan diteruskan ke SDK. */
  readonly insforgeJwt: string | null;
}

export const actorKind = (a: Actor): ActorKind => a.kind;

export const isStaff = (a: Actor, allowedRoles?: Role[]): boolean => {
  if (a.kind !== "staff") return false;
  if (!allowedRoles) return true;
  return allowedRoles.includes(a.role);
};

export const isCustomer = (a: Actor): boolean => a.kind === "customer";
