import { readFile } from "node:fs/promises";
import path from "node:path";

const checks = [
  {
    area: "storefront fixed header",
    file: "apps/storefront/src/components/storefront-header.tsx",
    tokens: [
      "fixed inset-x-0 top-0",
      "<div className=\"h-16 md:h-20\"",
      "showTrack && !session",
      "accountHref={session ? \"/account/orders\" : \"/auth\"}",
    ],
  },
  {
    area: "storefront bottom nav",
    file: "apps/storefront/src/components/mobile-nav.tsx",
    tokens: [
      "md:hidden fixed bottom-0 inset-x-0",
      "env(safe-area-inset-bottom)",
      "flex-1 flex flex-col items-center",
    ],
  },
  {
    area: "storefront body safe area",
    file: "apps/storefront/src/app/globals.css",
    tokens: [
      "padding-bottom: calc(68px + env(safe-area-inset-bottom))",
      "overflow-x: hidden",
      "@media (min-width: 768px)",
      "body { padding-bottom: 0; }",
    ],
  },
  {
    area: "storefront auth hides chat",
    file: "apps/storefront/src/components/chat-widget-visibility.tsx",
    tokens: [
      "const HIDDEN_PATHS = [\"/auth\"]",
      "pathname === path || pathname.startsWith(`${path}/`)",
    ],
  },
  {
    area: "storefront image zoom",
    file: "apps/storefront/src/components/image-zoom.tsx",
    tokens: [
      "createPortal",
      "z-[9999]",
      "touch-none",
      "scale",
      "onWheel",
      "onDoubleClick",
      "max-h-[calc(100dvh-7rem)]",
      "max-w-[96vw]",
    ],
  },
  {
    area: "product detail image containment",
    file: "apps/storefront/src/components/product-detail-client.tsx",
    tokens: [
      "aspect-[4/3]",
      "overflow-hidden",
      "object-contain",
      "overflow-x-auto overscroll-x-contain",
    ],
  },
  {
    area: "admin mobile shell",
    file: "apps/admin/src/components/main-content.tsx",
    tokens: [
      "pb-24 lg:pb-8",
      "overflow-x-hidden",
      "lg:ml-[72px]",
      "lg:ml-[240px]",
    ],
  },
  {
    area: "admin bottom nav",
    file: "apps/admin/src/components/mobile-nav.tsx",
    tokens: [
      "lg:hidden fixed bottom-0",
      "env(safe-area-inset-bottom)",
      "MobileBottomNav",
      "overflow-y-auto",
    ],
  },
  {
    area: "superadmin mobile shell",
    file: "apps/superadmin/src/app/(dashboard)/layout.tsx",
    tokens: [
      "overflow-x-hidden",
      "pt-20",
      "lg:ml-[260px]",
      "lg:pt-24",
    ],
  },
  {
    area: "superadmin mobile menu",
    file: "apps/superadmin/src/components/mobile-nav.tsx",
    tokens: [
      "lg:hidden fixed top-3",
      "document.body.style.overflow = \"hidden\"",
      "overflow-y-auto",
      "pb-24",
    ],
  },
];

const failures = [];
for (const check of checks) {
  const source = await readFile(path.resolve(check.file), "utf8");
  for (const token of check.tokens) {
    if (!source.includes(token)) {
      failures.push({ area: check.area, file: check.file, missing: token });
    }
  }
}

if (failures.length > 0) {
  console.error("Responsive guard check failed:");
  for (const failure of failures) {
    console.error(`- ${failure.area} (${failure.file}): missing ${failure.missing}`);
  }
  process.exit(1);
}

console.log(JSON.stringify({
  ok: true,
  checkedAreas: checks.map((check) => check.area),
}, null, 2));
