import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve("apps/superadmin/src");
const allowed = new Set([
  path.normalize("apps/superadmin/src/lib/postgrest.ts"),
]);

const forbidden = [
  {
    name: "local admin origin",
    pattern: /localhost:3001|admin\.localhost/i,
  },
  {
    name: "local admin tenant handoff",
    pattern: /(localhost:3001|admin\.localhost)[^"'`\s>]*\?tenant=/i,
  },
  {
    name: "open merchant admin copy",
    pattern: /Buka Admin Merchant|>\s*Admin\s*</i,
  },
  {
    name: "admin public origin usage",
    pattern: /ADMIN_PUBLIC_ORIGIN/i,
  },
];

async function collectFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collectFiles(full));
      continue;
    }
    if (/\.(tsx?|jsx?)$/.test(entry.name)) files.push(full);
  }
  return files;
}

const failures = [];
for (const file of await collectFiles(root)) {
  const relative = path.normalize(path.relative(process.cwd(), file));
  if (allowed.has(relative)) continue;
  const source = await readFile(file, "utf8");
  for (const rule of forbidden) {
    if (rule.pattern.test(source)) {
      failures.push({ file: relative, rule: rule.name });
    }
  }
}

if (failures.length) {
  console.error("Superadmin admin-bypass guard failed:");
  for (const failure of failures) {
    console.error(`- ${failure.file}: ${failure.rule}`);
  }
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  scannedRoot: path.relative(process.cwd(), root),
  scannedFiles: (await collectFiles(root)).length,
  guarded: forbidden.map((rule) => rule.name),
}, null, 2));
