import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

function readEnv(path) {
  if (!existsSync(path)) return {};
  return Object.fromEntries(
    readFileSync(path, "utf8")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        return [line.slice(0, index), line.slice(index + 1)];
      }),
  );
}

const env = { ...readEnv(resolve(".env")), ...readEnv(resolve("apps/superadmin/.env")) };
const username = env.SA_USERNAME || "admin";
const secret = env.SA_SESSION_SECRET || "local-development-superadmin-secret-change-me";
const baseUrl = "http://localhost:3002";

function token(exp, tokenUsername = username) {
  const payload = Buffer.from(JSON.stringify({ username: tokenUsername, exp })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

async function request(path, cookie) {
  return fetch(`${baseUrl}${path}`, {
    redirect: "manual",
    headers: cookie ? { Cookie: `sa_session=${cookie}` } : {},
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const now = Math.floor(Date.now() / 1000);
const noCookie = await request("/subscriptions");
const forged = await request("/subscriptions", "forged.payload");
const expired = await request("/subscriptions", token(now - 60));
const wrongUser = await request("/subscriptions", token(now + 3600, `${username}-wrong`));
const valid = await request("/subscriptions", token(now + 3600));
const validHtml = await valid.text();
const validChats = await request("/api/chats", token(now + 3600));
const noCookieChats = await request("/api/chats");
const forgedAdmin = await fetch("http://localhost:3001/billing", {
  redirect: "manual",
  headers: { Cookie: "midsite_admin_user=forged.payload" },
});

for (const [name, response] of [
  ["noCookie", noCookie],
  ["forged", forged],
  ["expired", expired],
  ["wrongUser", wrongUser],
]) {
  assert(
    [302, 303, 307, 308].includes(response.status)
      && response.headers.get("location")?.includes("/login"),
    `${name} harus redirect ke login, menerima ${response.status}`,
  );
}

assert(valid.status === 200, `Session valid gagal membuka subscriptions: ${valid.status}`);
assert(validHtml.includes("Langganan"), "Halaman subscriptions tidak termuat");
assert(validChats.status === 200, `Session valid gagal membuka API chat: ${validChats.status}`);
assert(
  [302, 303, 307, 308, 401].includes(noCookieChats.status),
  `API chat tanpa session harus ditolak: ${noCookieChats.status}`,
);
assert(
  [302, 303, 307, 308].includes(forgedAdmin.status)
    && forgedAdmin.headers.get("location")?.includes("/login"),
  `Admin cookie palsu harus redirect ke login: ${forgedAdmin.status}`,
);

console.log(JSON.stringify({
  ok: true,
  rejected: {
    noCookie: noCookie.status,
    forged: forged.status,
    expired: expired.status,
    wrongUsername: wrongUser.status,
  },
  authorized: {
    subscriptions: valid.status,
    chatsApi: validChats.status,
  },
  adminForgedCookieRejected: forgedAdmin.status,
}, null, 2));
