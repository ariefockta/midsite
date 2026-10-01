// Security tests for the storefront order-access token (anti-IDOR gate).
//
// The token signs a list of order ids into an HMAC-SHA256 payload stored in a
// cookie. These tests verify the SECURITY PROPERTIES of the pure token core
// (encode/decode/sign) without touching Next.js cookies:
//   - a valid token round-trips and yields its ids
//   - a token with a tampered SIGNATURE is rejected
//   - a token with a tampered PAYLOAD (different ids, stale signature) is rejected
//   - empty / garbage / missing input yields []
//   - the id list is capped at MAX_ORDER_IDS (oldest dropped)
//   - length-mismatched signatures do not throw (timingSafeEqual guard)

import { createHmac } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { decode, encode, MAX_ORDER_IDS, sign } from "@/lib/order-access-token";

const TEST_SECRET = "test-secret-order-access-deterministic";

beforeAll(() => {
  // Set a stable secret so signing is deterministic. Do NOT rely on the dev
  // fallback implicitly.
  process.env.ORDER_ACCESS_SECRET = TEST_SECRET;
});

describe("order-access token: accept valid", () => {
  it("round-trips a single id", () => {
    const token = encode(["order-1"]);
    expect(decode(token)).toEqual(["order-1"]);
  });

  it("round-trips multiple ids preserving order", () => {
    const ids = ["a", "b", "c"];
    expect(decode(encode(ids))).toEqual(ids);
  });

  it("sign() is deterministic for the configured secret", () => {
    expect(sign("payload")).toBe(sign("payload"));
    // Independent recomputation with the same secret must match.
    const expected = createHmac("sha256", TEST_SECRET).update("payload").digest("base64url");
    expect(sign("payload")).toBe(expected);
  });
});

describe("order-access token: reject tampered signature", () => {
  it("rejects a token whose signature was altered", () => {
    const token = encode(["order-1"]);
    const [payload, supplied] = token.split(".");
    // Flip the last character of the signature.
    const flipped = supplied.slice(0, -1) + (supplied.endsWith("A") ? "B" : "A");
    expect(decode(`${payload}.${flipped}`)).toEqual([]);
  });

  it("rejects a token signed with a different secret", () => {
    const payload = Buffer.from(JSON.stringify(["order-1"])).toString("base64url");
    const forged = createHmac("sha256", "attacker-secret").update(payload).digest("base64url");
    expect(decode(`${payload}.${forged}`)).toEqual([]);
  });
});

describe("order-access token: reject tampered payload", () => {
  it("rejects a swapped payload carrying an old (now-invalid) signature", () => {
    const original = encode(["order-1"]);
    const [, supplied] = original.split(".");
    // Attacker keeps the valid signature but swaps in a different id list.
    const tamperedPayload = Buffer.from(JSON.stringify(["order-999"])).toString("base64url");
    expect(decode(`${tamperedPayload}.${supplied}`)).toEqual([]);
  });
});

describe("order-access token: garbage / empty input", () => {
  it("returns [] for undefined", () => {
    expect(decode(undefined)).toEqual([]);
  });

  it("returns [] for empty string", () => {
    expect(decode("")).toEqual([]);
  });

  it("returns [] for a string with no dot separator", () => {
    expect(decode("garbage")).toEqual([]);
  });

  it("returns [] when payload or signature segment is empty", () => {
    expect(decode(".sig")).toEqual([]);
    expect(decode("payload.")).toEqual([]);
  });

  it("returns [] for a validly-signed but non-array JSON payload", () => {
    // A correctly-signed payload whose decoded JSON is not an array must yield [].
    const payload = Buffer.from(JSON.stringify({ not: "an array" })).toString("base64url");
    const token = `${payload}.${sign(payload)}`;
    expect(decode(token)).toEqual([]);
  });

  it("filters out non-string entries from a signed array payload", () => {
    const payload = Buffer.from(JSON.stringify(["ok", 42, null, "also-ok"])).toString("base64url");
    const token = `${payload}.${sign(payload)}`;
    expect(decode(token)).toEqual(["ok", "also-ok"]);
  });
});

describe("order-access token: length-mismatch does not throw", () => {
  it("returns [] (does not throw) when signature length differs", () => {
    const payload = Buffer.from(JSON.stringify(["order-1"])).toString("base64url");
    // A short signature has a different byte length than the real HMAC output;
    // decode must guard timingSafeEqual and return [] rather than throwing.
    expect(() => decode(`${payload}.short`)).not.toThrow();
    expect(decode(`${payload}.short`)).toEqual([]);
  });
});

describe("order-access token: id list cap", () => {
  it(`caps stored ids at MAX_ORDER_IDS (${MAX_ORDER_IDS}), dropping the oldest`, () => {
    const ids = Array.from({ length: MAX_ORDER_IDS + 5 }, (_, i) => `order-${i}`);
    const decoded = decode(encode(ids));
    expect(decoded).toHaveLength(MAX_ORDER_IDS);
    // The most recent MAX_ORDER_IDS ids are retained; the first 5 are dropped.
    expect(decoded).toEqual(ids.slice(-MAX_ORDER_IDS));
    expect(decoded).not.toContain("order-0");
    expect(decoded[0]).toBe("order-5");
  });
});
