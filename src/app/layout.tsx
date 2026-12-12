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
import { MotionProvider } from "@/components/MotionProvider";
import { OfflineProvider } from "@/components/OfflineProvider";
import { PageScrollChrome } from "@/components/PageScrollChrome";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { getPublicEnv } from "@/lib/env";
import { getContactEmail } from "@/lib/site-config";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#f7f2ea",
};

export const metadata: Metadata = {
  metadataBase: new URL(getPublicEnv().NEXT_PUBLIC_APP_URL),
  title: {
    default: "Dittoh | Local-First Creative Instrument",
    template: "%s | Dittoh",
  },
  description:
    "Make it locally. Own every export. Free 4K browser studios for Whisper captions, PDFs, Markdown, images, ASCII art, and audio. Zero uploads.",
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
      <body className="dittoh-grain min-h-screen bg-[var(--paper)] text-[var(--ink)] font-sans antialiased flex flex-col">
        <Script src="/theme-init.js" strategy="beforeInteractive" />
        <MotionProvider>
          <OfflineProvider>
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
