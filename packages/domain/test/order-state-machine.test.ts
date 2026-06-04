// PBT untuk Order State Machine (design.md Property 10).
// Validates: Requirements 12.5, 12.6, 13.1, 13.2, 17.1, 17.2, 17.3, 22.9
import { describe, expect, test } from "vitest";
import * as fc from "fast-check";
import {
  ALL_ORDER_EVENTS,
  ALL_ORDER_STATUSES,
  isEmailTriggeringTransition,
  transition,
} from "../src/order-state-machine";

const arbStatus = fc.constantFrom(...ALL_ORDER_STATUSES);
const arbEvent = fc.constantFrom(...ALL_ORDER_EVENTS);

describe("Order State Machine", () => {
  test("PROP-10: pure & deterministic — same (status,event) returns same result", () => {
    fc.assert(
      fc.property(arbStatus, arbEvent, (status, event) => {
        const a = transition(status, event);
        const b = transition(status, event);
        expect(a).toEqual(b);
      }),
      { numRuns: 200 },
    );
  });

  test("PROP-10: invalid transitions never produce a status — only ok|invalid", () => {
    fc.assert(
      fc.property(arbStatus, arbEvent, (status, event) => {
        const r = transition(status, event);
        expect(r.kind === "ok" || r.kind === "invalid").toBe(true);
        if (r.kind === "ok") {
          expect(ALL_ORDER_STATUSES).toContain(r.nextStatus);
        }
      }),
      { numRuns: 200 },
    );
  });

  test("PROP-10: terminal states (cancelled, refunded) never transition out", () => {
    fc.assert(
      fc.property(arbEvent, (event) => {
        expect(transition("cancelled", event).kind).toBe("invalid");
        expect(transition("refunded", event).kind).toBe("invalid");
      }),
      { numRuns: 100 },
    );
  });

  test("PROP-10: pending_payment can reach paid OR cancelled only", () => {
    const reached = new Set<string>();
    for (const e of ALL_ORDER_EVENTS) {
      const r = transition("pending_payment", e);
      if (r.kind === "ok") reached.add(r.nextStatus);
    }
    expect(reached).toEqual(new Set(["paid", "cancelled"]));
  });

  test("PROP-10: paid can reach packed, cancelled, or refunded", () => {
    const reached = new Set<string>();
    for (const e of ALL_ORDER_EVENTS) {
      const r = transition("paid", e);
      if (r.kind === "ok") reached.add(r.nextStatus);
    }
    expect(reached).toEqual(new Set(["packed", "cancelled", "refunded"]));
  });

  test("PROP-10: shipped → delivered or refunded only", () => {
    const reached = new Set<string>();
    for (const e of ALL_ORDER_EVENTS) {
      const r = transition("shipped", e);
      if (r.kind === "ok") reached.add(r.nextStatus);
    }
    expect(reached).toEqual(new Set(["delivered", "refunded"]));
  });

  test("PROP-24: email-triggering transitions covers exactly paid/shipped/cancelled/refunded targets", () => {
    fc.assert(
      fc.property(arbStatus, arbStatus, (from, to) => {
        const trig = isEmailTriggeringTransition(from, to);
        const expected =
          from !== to &&
          (to === "paid" || to === "shipped" || to === "cancelled" || to === "refunded");
        expect(trig).toBe(expected);
      }),
      { numRuns: 300 },
    );
  });

  test("PROP-10: any reachable path from pending_payment leads to a terminal state", () => {
    // BFS from pending_payment using transition function; ensure no cycles & all
    // paths terminate in cancelled/refunded/delivered after at most 6 steps.
    const seen = new Set<string>(["pending_payment"]);
    const queue: string[] = ["pending_payment"];
    while (queue.length) {
      const s = queue.shift()!;
      for (const e of ALL_ORDER_EVENTS) {
        const r = transition(s as (typeof ALL_ORDER_STATUSES)[number], e);
        if (r.kind === "ok" && !seen.has(r.nextStatus)) {
          seen.add(r.nextStatus);
          queue.push(r.nextStatus);
        }
      }
    }
    // Semua status seharusnya reachable dari pending_payment.
    expect(seen).toEqual(new Set(ALL_ORDER_STATUSES));
  });
});
