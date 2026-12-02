import type { Metadata } from "next";
import {
  IBM_Plex_Mono,
  IBM_Plex_Sans_Arabic,
  Noto_Kufi_Arabic,
  Silkscreen,
} from "next/font/google";
import { MotionGate } from "@/components/MotionGate";
import { PageMotion } from "@/components/PageMotion";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicSiteSettings } from "@/lib/cms/public";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";
import "./globals.css";

const silkscreen = Silkscreen({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-silkscreen",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-arabic",
  display: "swap",
});

const kufi = Noto_Kufi_Arabic({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-kufi",
  display: "swap",
});

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings().catch(() => null);
  const siteName = settings?.siteName ?? SITE_NAME;
  const description = settings?.description ?? SITE_DESCRIPTION;

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${siteName} — SOC analyst portfolio & blog`,
      template: `%s — ${siteName}`,
    },
    description,
    openGraph: {
      type: "website",
      siteName,
      title: `${siteName} — SOC analyst portfolio & blog`,
      description,
    },
    twitter: { card: "summary" },
  };
}

const fontVars = [
  silkscreen.variable,
  plexMono.variable,
  plexArabic.variable,
  kufi.variable,
].join(" ");

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" dir="ltr" className={fontVars}>
      <body id="top">
        <a className="skip" href="#main">
          skip to content
        </a>
        <SiteHeader />
        {children}
        <PageMotion />
        <MotionGate />
      </body>
    </html>
  );
}
