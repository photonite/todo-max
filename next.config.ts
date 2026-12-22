import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/openmoji/*": ["./node_modules/openmoji/color/svg/**/*.svg"] },
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // In development every page is checked for instant navigation. The page reads the signed-in user's data at request time,
    // inside its Suspense boundaries, which that check reports for each route though nothing is wrong. Only pages that ask are checked.
    instantInsights: { validationLevel: "manual-warning" },
  },
  turbopack: {
    // Pin the project root: a stray lockfile in a parent folder otherwise makes Next watch that whole folder, which slows dev and e2e runs.
    root: path.resolve(__dirname),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
