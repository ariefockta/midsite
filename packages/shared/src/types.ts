// Branded ID types untuk mencegah ID dari satu entitas dipakai untuk entitas lain.
export type Brand<T, B> = T & { readonly __brand: B };

export type TenantId = Brand<string, "TenantId">;
export type UserId = Brand<string, "UserId">;
export type CustomerId = Brand<string, "CustomerId">;
export type ProductId = Brand<string, "ProductId">;
export type VariantId = Brand<string, "VariantId">;
export type OrderId = Brand<string, "OrderId">;

// Convenience constructors. Validasi format ID dilakukan di Insforge SDK
// (UUID v4); helper ini hanya menambah brand pada compile-time.
export const asTenantId = (s: string): TenantId => s as TenantId;
export const asUserId = (s: string): UserId => s as UserId;
export const asCustomerId = (s: string): CustomerId => s as CustomerId;
export const asProductId = (s: string): ProductId => s as ProductId;
export const asVariantId = (s: string): VariantId => s as VariantId;
export const asOrderId = (s: string): OrderId => s as OrderId;

export type Role = "owner" | "admin" | "staff";
export type ActorKind = "customer" | "staff" | "anonymous" | "system";

export type Plan = "free" | "basic" | "pro" | "business";

export type Locale = "id" | "en";

// Order_Status dan event sesuai design.md (Requirement 13.1, Property 10).
export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "packed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type OrderEvent =
  | "payment_settlement"
  | "payment_failed_or_expired_or_user_cancel"
  | "merchant_pack"
  | "merchant_cancel"
  | "resi_created"
  | "shipping_webhook_delivered"
  | "refund_completed";

export type PaymentStatus =
  | "pending"
  | "settlement"
  | "expire"
  | "cancel"
  | "deny"
  | "failure"
  | "refund";
