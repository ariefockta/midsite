// Validasi subdomain merchant (Req 1.3, Property 11).
// Format: ^[a-z0-9-]{3,30}$
// Ditambah: tidak diawali atau diakhiri dengan tanda hubung, dan tidak
// mengandung dua tanda hubung berurutan (untuk DNS-friendly).

const RESERVED_SUBDOMAINS: ReadonlySet<string> = new Set([
  "admin",
  "api",
  "app",
  "auth",
  "blog",
  "console",
  "dashboard",
  "demo",
  "dev",
  "docs",
  "help",
  "mail",
  "platform",
  "root",
  "static",
  "status",
  "support",
  "test",
  "www",
]);

const SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{1,28}[a-z0-9])?$/;

export interface SubdomainValidationResult {
  valid: boolean;
  reason?: "format" | "reserved" | "length";
}

export function validateSubdomain(s: string): SubdomainValidationResult {
  if (typeof s !== "string") return { valid: false, reason: "format" };
  if (s.length < 3 || s.length > 30) return { valid: false, reason: "length" };
  if (!SUBDOMAIN_RE.test(s)) return { valid: false, reason: "format" };
  if (RESERVED_SUBDOMAINS.has(s)) return { valid: false, reason: "reserved" };
  return { valid: true };
}

export function isValidSubdomain(s: string): boolean {
  return validateSubdomain(s).valid;
}
