import base from "@canac/oxc-config/oxlint";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [base],
  plugins: ["node", "react", "vitest"],
  ignorePatterns: ["src/routeTree.gen.ts"],
  rules: {
    "typescript/only-throw-error": [
      "error",
      {
        allow: [
          { from: "package", package: "@tanstack/router-core", name: "Redirect" },
          { from: "package", package: "@tanstack/router-core", name: "NotFoundError" },
        ],
      },
    ],
  },
});
