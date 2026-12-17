import type { Metadata } from "next";
import { Noto_Sans_Georgian, Noto_Serif_Georgian, Inter, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/config";
import { DICTS } from "@/lib/i18n";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { ToastProvider } from "@/components/toast";
import { THEME_SCRIPT } from "@/components/theme-toggle";

const geoSans = Noto_Sans_Georgian({ variable: "--font-geo-sans", subsets: ["georgian", "latin"] });
const geoSerif = Noto_Serif_Georgian({ variable: "--font-geo-serif", subsets: ["georgian", "latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: `${BRAND.name} — ${DICTS.ka.meta.title}`, template: `%s · ${BRAND.name}` },
  description: DICTS.ka.meta.description,
};

// Header and footer live in the (site) route group; the public invitation has its own clean layout.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geoSans.variable} ${geoSerif.variable} ${inter.variable} ${cormorant.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          <ToastProvider>{children}</ToastProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
