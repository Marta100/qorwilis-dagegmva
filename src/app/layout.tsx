import type { Metadata } from "next";
import { Noto_Sans_Georgian, Noto_Serif_Georgian, Inter, Cormorant_Garamond, Great_Vibes } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/config";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { Toaster } from "@/components/ui/sonner";

const geoSans = Noto_Sans_Georgian({ variable: "--font-geo-sans", subsets: ["georgian", "latin"] });
// wdth axis lets the display face use a condensed cut (no Georgian script font exists on Google Fonts).
const geoSerif = Noto_Serif_Georgian({ variable: "--font-geo-serif", subsets: ["georgian", "latin"], axes: ["wdth"] });
// Latin-only script; Georgian letters fall through to the condensed serif.
const script = Great_Vibes({ variable: "--font-script", subsets: ["latin"], weight: "400", adjustFontFallback: false });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  style: ["normal", "italic"],
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: { default: `${BRAND.name} — ${t.meta.title}`, template: `%s · ${BRAND.name}` },
    description: t.meta.description,
  };
}

// Header and footer live in the (site) route group; the public invitation has its own clean layout.
export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${geoSans.variable} ${geoSerif.variable} ${inter.variable} ${cormorant.variable} ${script.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <I18nProvider locale={locale}>
          {children}
          <Toaster position="bottom-center" className="print:hidden" />
        </I18nProvider>
      </body>
    </html>
  );
}
