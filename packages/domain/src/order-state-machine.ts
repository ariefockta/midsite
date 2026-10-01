import type { OrderEvent, OrderStatus } from "@midsite/shared";

// State machine pure untuk Order_Status sesuai Requirement 13.1 dan
// design.md "Order State Machine". Property 10 (determinism) memvalidasi
// fungsi ini terhadap properti universal.
//
// Kontrak:
//  - transition(currentStatus, event) deterministik dan pure
//  - Hanya mengembalikan status baru bila transisi valid; jika tidak,
//    mengembalikan { kind: "invalid", reason } tanpa side effect.
//  - State Order tidak boleh berubah ketika hasil "invalid".

export type TransitionResult =
  | { kind: "ok"; nextStatus: OrderStatus }
  | { kind: "invalid"; reason: string };

const TRANSITIONS: Readonly<Record<OrderStatus, Partial<Record<OrderEvent, OrderStatus>>>> = {
  pending_payment: {
    payment_settlement: "paid",
    payment_failed_or_expired_or_user_cancel: "cancelled",
  },
  paid: {
    merchant_pack: "packed",
    merchant_cancel: "cancelled",
    refund_completed: "refunded",
  },
  packed: {
    resi_created: "shipped",
    refund_completed: "refunded",
  },
  shipped: {
    shipping_webhook_delivered: "delivered",
    refund_completed: "refunded",
  },
  delivered: {
    refund_completed: "refunded",
  },
  cancelled: {
    // status terminal, tidak ada transisi keluar
  },
  refunded: {
    // status terminal
  },
};

export function transition(currentStatus: OrderStatus, event: OrderEvent): TransitionResult {
  const next = TRANSITIONS[currentStatus]?.[event];
  if (next === undefined) {
    return {
      kind: "invalid",
      reason: `Tidak ada transisi valid dari "${currentStatus}" untuk event "${event}"`,
    };
  }
  return { kind: "ok", nextStatus: next };
}

/**
 * Daftar event yang memicu pengiriman email transaksional sesuai Req 17.1-17.3.
 * Property 24 memvalidasi pengiriman email idempoten per transisi.
 */
export function isEmailTriggeringTransition(
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
): boolean {
  if (fromStatus === toStatus) return false;
  return toStatus === "paid" || toStatus === "shipped" || toStatus === "cancelled" || toStatus === "refunded";
}

export const ALL_ORDER_STATUSES: readonly OrderStatus[] = [
  "pending_payment",
  "paid",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
] as const;

export const ALL_ORDER_EVENTS: readonly OrderEvent[] = [
  "payment_settlement",
  "payment_failed_or_expired_or_user_cancel",
  "merchant_pack",
  "merchant_cancel",
  "resi_created",
  "shipping_webhook_delivered",
  "refund_completed",
] as const;
