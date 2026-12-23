import type { NextConfig } from "next";

const config: NextConfig = {
  // PGlite is the local, no-setup database. Its files are left out of the production bundle.
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingExcludes: { "/*": ["node_modules/@electric-sql/**"] },
};

export default config;
