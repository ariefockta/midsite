import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const domainSrc = fileURLToPath(new URL("../../packages/domain/src", import.meta.url));
const sharedSrc = fileURLToPath(new URL("../../packages/shared/src", import.meta.url));

export default defineConfig({
  resolve: {
    // Ordered array form: the first matching `find` wins, so the more specific
    // subpath patterns are listed before the bare-package patterns. Mirrors the
    // storefront tsconfig "paths" (vitest does not read tsconfig, and the
    // domain/shared packages expose no subpath "exports" map).
    alias: [
      // "@/..." -> "./src/..."
      { find: /^@\//, replacement: fileURLToPath(new URL("./src/", import.meta.url)) },
      // "@midsite/domain/x" -> packages/domain/src/x
      { find: /^@midsite\/domain\/(.*)$/, replacement: `${domainSrc}/$1` },
      // "@midsite/domain"     -> packages/domain/src/index.ts
      { find: /^@midsite\/domain$/, replacement: `${domainSrc}/index.ts` },
      // "@midsite/shared/x"   -> packages/shared/src/x
      { find: /^@midsite\/shared\/(.*)$/, replacement: `${sharedSrc}/$1` },
      // "@midsite/shared"     -> packages/shared/src/index.ts
      { find: /^@midsite\/shared$/, replacement: `${sharedSrc}/index.ts` },
      // "server-only" throws outside a React Server Component; stub to a no-op.
      {
        find: /^server-only$/,
        replacement: fileURLToPath(new URL("./test/stubs/server-only.ts", import.meta.url)),
      },
    ],
  },
  test: {
    include: ["test/**/*.test.ts"],
    environment: "node",
  },
});
