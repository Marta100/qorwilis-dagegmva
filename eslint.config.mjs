import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // House rule: raw HTML controls live only in src/components/ui; everywhere else uses the shadcn component.
  {
    files: ["src/**/*.tsx"],
    ignores: ["src/components/ui/**"],
    rules: {
      "no-restricted-syntax": ["error", {
        selector: "JSXOpeningElement[name.name=/^(button|input|select|option|optgroup|textarea|label|table|thead|tbody|tfoot|tr|th|td|dialog|details|summary|progress|hr|fieldset|legend)$/]",
        message: "Use the shadcn component from @/components/ui instead of a raw HTML element.",
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
