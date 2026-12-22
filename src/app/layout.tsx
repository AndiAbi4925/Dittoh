import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/sriracha/400.css";
import "@fontsource/suez-one/400.css";
import "@fontsource/tac-one/400.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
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
    { media: "(prefers-color-scheme: light)", color: "#ecebe6" },
    { media: "(prefers-color-scheme: dark)", color: "#121214" },
  ],
  width: "device-width",
  initialScale: 1,
};

const appUrl = getPublicEnv().NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  applicationName: "Dittoh",
  title: {
    default: "Dittoh | Your All-in-One Creative Tool",
    template: "%s | Dittoh",
  },
  description:
    "Modify PDFs, convert 13 document formats to Markdown, build animated chat stories and motion charts, auto-caption video, cut stickers, and trace SVGs directly in your browser. Zero uploads, free.",
  keywords: [
    "local-first creative tools",
    "browser video captions whisper",
    "local pdf tools",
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
    title: "Dittoh | Your All-in-One Creative Tool",
    description:
      "34 local creative studios for PDFs, LaTeX formulas, 13-format Markdown, Whisper captions, die-cut stickers, chat stories, motion charts, SVG tracing, and 4K exports. Zero uploads.",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Dittoh all-in-one local creative tool preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Dittoh | Your All-in-One Creative Tool",
    description:
      "34 free local creative studios for PDFs, LaTeX formulas, Markdown, Whisper captions, stickers, chat stories, and motion charts. Zero uploads.",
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
