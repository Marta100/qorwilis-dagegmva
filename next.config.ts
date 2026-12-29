import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Not bundled: its unzipper asks for an optional AWS package we do not have.
  // shortcut: package.json pins a safe unzipper that breaks exceljs' streaming reader (WorkbookReader); we only write files. Use workbook.xlsx.load() to read one.
  serverExternalPackages: ["exceljs"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
