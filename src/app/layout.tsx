import type { Metadata } from "next";
import { Noto_Sans_Georgian, Noto_Serif_Georgian, Inter, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { BRAND } from "@/lib/config";
import { getI18n } from "@/lib/i18n/server";
import { I18nProvider } from "@/lib/i18n/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const geoSans = Noto_Sans_Georgian({ variable: "--font-geo-sans", subsets: ["georgian", "latin"] });
const geoSerif = Noto_Serif_Georgian({ variable: "--font-geo-serif", subsets: ["georgian", "latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin", "cyrillic"] });
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: { default: `${BRAND.name} — ქორწილის დაგეგმვა`, template: `%s · ${BRAND.name}` },
  description: "ქორწილის დაგეგმვა: კომპანიები, ხელნაკეთი ნივთები, მოსაწვევები, RSVP და სუფრისთვის კულაბა.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const { locale } = await getI18n();
  return (
    <html
      lang={locale}
      className={`${geoSans.variable} ${geoSerif.variable} ${inter.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>
          <SiteHeader />
          <main className="flex-1">{children}</main>
          <SiteFooter />
        </I18nProvider>
      </body>
    </html>
  );
}
