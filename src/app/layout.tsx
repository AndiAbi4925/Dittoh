import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource/fraunces/300.css";
import "@fontsource/fraunces/300-italic.css";
import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/400-italic.css";
import "@fontsource/inter-tight/400.css";
import "@fontsource/inter-tight/500.css";
import "@fontsource/inter-tight/600.css";
import "@fontsource/inter-tight/700.css";
import "@fontsource/dotgothic16/400.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/jetbrains-mono/700.css";
import { CommandPaletteProvider } from "@/components/CommandPalette";
import { ExtensionBridgeListener } from "@/components/ExtensionBridgeListener";
import { MotionProvider } from "@/components/MotionProvider";
import { OfflineProvider } from "@/components/OfflineProvider";
import { PageScrollChrome } from "@/components/PageScrollChrome";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicEnv } from "@/lib/env";
import { getContactEmail } from "@/lib/site-config";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f2ea" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1815" },
  ],
  width: "device-width",
  initialScale: 1,
};

const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  applicationName: "Dittoh",
  title: {
    default: "Dittoh | Local-First Creative Instrument",
    template: "%s | Dittoh",
  },
  description:
    "Edit video captions, PDFs, Markdown, die-cut stickers, social mockups, chat stories, motion charts, and ASCII art directly in your browser. Zero uploads, 4K unlocked.",
  keywords: [
    "local-first creative tools",
    "browser video captions whisper",
    "offline pdf tools",
    "file to markdown converter",
    "sticker cutter online",
    "motion charts svg",
    "ascii art studio",
    "dittoh",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Dittoh",
    url: "/",
    title: "Dittoh | Edit video, PDFs, and docs locally.",
    description:
      "Local-first browser studios for Whisper captions, U-2-Net cutouts, die-cut stickers, motion charts, chat stories, PDFs, and 4K exports. Zero uploads.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Dittoh local-first creative instrument preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dittoh | Edit video, PDFs, and docs locally.",
    description:
      "Free 4K browser studios for Whisper captions, PDFs, Markdown, stickers, mockups, chat stories, and motion charts. Zero uploads.",
    images: ["/twitter-image"],
  },
  robots: {
    index: true,
    follow: true,
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Dittoh",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/pwa-icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const contactEmail = getContactEmail();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className="dittoh-grain min-h-[100svh] bg-[var(--paper)] text-[var(--ink)] font-sans antialiased flex flex-col">
        <Script src="/theme-init.js" strategy="beforeInteractive" />
        <MotionProvider>
          <OfflineProvider>
            <ExtensionBridgeListener />
            <CommandPaletteProvider>
              <PageScrollChrome />
              <SiteHeader />
              <main id="main-content" className="flex-1">
                {children}
              </main>
              <SiteFooter contactEmail={contactEmail} />
            </CommandPaletteProvider>
          </OfflineProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
