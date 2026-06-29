import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const envPath = resolve(process.argv[2] || ".env.production");

if (!existsSync(envPath)) {
  console.error(`ERROR: Environment file tidak ditemukan: ${envPath}`);
  process.exit(1);
}

const values = {};
for (const rawLine of readFileSync(envPath, "utf8").split(/\r?\n/)) {
  const line = rawLine.trim();
  if (!line || line.startsWith("#")) continue;
  const separator = line.indexOf("=");
  if (separator < 1) continue;
  const key = line.slice(0, separator).trim();
  let value = line.slice(separator + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"'))
    || (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  values[key] = value;
}

const errors = [];
const warnings = [];
const required = [
  "DOMAIN",
  "APP_RELEASE",
  "POSTGRES_USER",
  "POSTGRES_PASSWORD",
  "POSTGRES_DB",
  "JWT_SECRET",
  "ENCRYPTION_KEY",
  "INSFORGE_SERVICE_KEY",
  "ADMIN_EMAIL",
  "ADMIN_PASSWORD",
  "MIDTRANS_SERVER_KEY",
  "MIDTRANS_CLIENT_KEY",
  "BITESHIP_API_KEY",
  "SMTP_HOST",
  "SMTP_PORT",
  "SMTP_USER",
  "SMTP_PASS",
  "SMTP_FROM",
  "SA_USERNAME",
  "SA_PASSWORD",
  "SA_SESSION_SECRET",
  "ADMIN_SESSION_SECRET",
  "CUSTOMER_SESSION_SECRET",
  "ORDER_ACCESS_SECRET",
  "BILLING_CRON_SECRET",
  "BACKUP_PASSPHRASE",
  "BACKUP_S3_BUCKET",
];

const placeholderPattern =
  /(change[_-]?me|yourdomain|your[_-]|example\.com|generate[_-]?with|xxxxxxxx|replace[_-]?me)/i;

for (const key of required) {
  const value = values[key] ?? "";
  if (!value) errors.push(`${key} belum diisi`);
  else if (placeholderPattern.test(value)) errors.push(`${key} masih menggunakan placeholder`);
}

for (const key of [
  "POSTGRES_PASSWORD",
  "JWT_SECRET",
  "ENCRYPTION_KEY",
  "ADMIN_PASSWORD",
  "SA_PASSWORD",
  "SA_SESSION_SECRET",
  "ADMIN_SESSION_SECRET",
  "CUSTOMER_SESSION_SECRET",
  "ORDER_ACCESS_SECRET",
  "BILLING_CRON_SECRET",
  "BACKUP_PASSPHRASE",
]) {
  if ((values[key] ?? "").length < 32) errors.push(`${key} minimal 32 karakter`);
}

if (values.MIDTRANS_IS_PRODUCTION !== "true") {
  errors.push("MIDTRANS_IS_PRODUCTION harus true");
}
if (values.MIDTRANS_SERVER_KEY && !values.MIDTRANS_SERVER_KEY.startsWith("Mid-server-")) {
  errors.push("MIDTRANS_SERVER_KEY bukan format production");
}
if (values.MIDTRANS_CLIENT_KEY && !values.MIDTRANS_CLIENT_KEY.startsWith("Mid-client-")) {
  errors.push("MIDTRANS_CLIENT_KEY bukan format production");
}
if (values.DOMAIN?.includes(":") || values.DOMAIN?.startsWith("http")) {
  errors.push("DOMAIN harus hostname tanpa protocol atau port");
}
if (values.ADMIN_EMAIL && !values.ADMIN_EMAIL.includes("@")) {
  errors.push("ADMIN_EMAIL tidak valid");
}
if (values.SMTP_FROM && !values.SMTP_FROM.includes("@")) {
  errors.push("SMTP_FROM tidak valid");
}
if (!values.GOOGLE_CLIENT_ID || !values.GOOGLE_CLIENT_SECRET) {
  warnings.push("Google OAuth belum dikonfigurasi");
}
if (values.ALLOW_FLAT_RATE_SHIPPING_FALLBACK === "true") {
  errors.push("ALLOW_FLAT_RATE_SHIPPING_FALLBACK tidak boleh true pada production");
}
if (!values.BACKUP_S3_ENDPOINT) {
  warnings.push("BACKUP_S3_ENDPOINT kosong; gunakan ini untuk Cloudflare R2 atau S3-compatible storage");
}

const secretKeys = [
  "POSTGRES_PASSWORD",
  "JWT_SECRET",
  "ENCRYPTION_KEY",
  "ADMIN_PASSWORD",
  "SA_PASSWORD",
  "SA_SESSION_SECRET",
  "ADMIN_SESSION_SECRET",
  "CUSTOMER_SESSION_SECRET",
  "ORDER_ACCESS_SECRET",
  "BILLING_CRON_SECRET",
  "BACKUP_PASSPHRASE",
];
const reused = new Map();
for (const key of secretKeys) {
  const value = values[key];
  if (!value) continue;
  const keys = reused.get(value) ?? [];
  keys.push(key);
  reused.set(value, keys);
}
for (const keys of reused.values()) {
  if (keys.length > 1) errors.push(`Secret tidak boleh sama: ${keys.join(", ")}`);
}

for (const warning of warnings) console.warn(`WARNING: ${warning}`);
if (errors.length) {
  for (const error of errors) console.error(`ERROR: ${error}`);
  console.error(`\nPreflight gagal dengan ${errors.length} error.`);
  process.exit(1);
}

console.log(`Preflight production lulus untuk ${values.DOMAIN}.`);
