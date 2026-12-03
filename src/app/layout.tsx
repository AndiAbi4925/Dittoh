import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource/space-grotesk/400.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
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
  themeColor: "#000000",
};

export const metadata: Metadata = {
  metadataBase: new URL(getPublicEnv().NEXT_PUBLIC_APP_URL),
  title: {
    default: "Dittoh | Local-First Creative Studio",
    template: "%s | Dittoh",
  },
  description:
    "All-in-one local-first creative studio for PDFs, images, ASCII art, video, and text banners. Zero uploads. Works offline.",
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
      <body className="min-h-screen bg-[#ffffff] text-[#000000] font-sans antialiased flex flex-col">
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
