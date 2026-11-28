import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import SessionProvider from "@/components/SessionProvider";
import Navbar from "@/components/Navbar";
import LanguageProvider from "@/components/LanguageProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import ClubAtmosphere from "@/components/ClubAtmosphere";
import ThemeTransitionOverlay from "@/components/ThemeTransitionOverlay";
import PartyLiveOverlay from "@/components/PartyLiveOverlay";
import FirstVisitWelcomeModal from "@/components/FirstVisitWelcomeModal";
import PushPermissionPrompt from "@/components/PushPermissionPrompt";
import NavigationProgress from "@/components/NavigationProgress";
import SmartGuideNudge from "@/components/SmartGuideNudge";
import KikiConcierge from "@/components/KikiConcierge";
import ThemeEasterEgg, { FooterThemeRelic } from "@/components/ThemeEasterEgg";
import MobileBottomNav from "@/components/MobileBottomNav";
import InstallAppBanner from "@/components/InstallAppBanner";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0E0E0D",
};

export const metadata: Metadata = {
  title: "kiki ’27 — Yeni Yıl Evi",
  description: "31 Aralık 2026 → 2027. Aynı ekip, yeni ev, sabaha kadar.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "kiki ’27",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Audiowide&family=Bricolage+Grotesque:wght@200..800&family=Chakra+Petch:wght@400;500;600;700&family=Cinzel:wght@400..700&family=IBM+Plex+Mono:wght@400;500;600&family=Instrument+Serif:ital@0;1&family=Lora:wght@400..700&family=Oxanium:wght@400..700&family=Pixelify+Sans:wght@400..700&family=Press+Start+2P&family=VT323&display=swap"
        />
      </head>
      <body className="antialiased">
        <SessionProvider>
          <LanguageProvider>
            <ThemeProvider>
              <Suspense fallback={null}>
                <NavigationProgress />
              </Suspense>
              <ClubAtmosphere />
              <ThemeTransitionOverlay />
              <Navbar />
              <InstallAppBanner />
              <PushPermissionPrompt />
              <FirstVisitWelcomeModal />
              <PartyLiveOverlay />
              <main className="relative z-10 min-h-[calc(100vh-3.5rem)]">
                {children}
              </main>
              <Suspense fallback={null}>
                <SmartGuideNudge />
              </Suspense>
              <Suspense fallback={null}>
                <KikiConcierge />
              </Suspense>
              <Suspense fallback={null}>
                <ThemeEasterEgg />
              </Suspense>
              <MobileBottomNav />
              <footer className="relative z-10 pt-8 pb-28 xl:pb-8 border-t border-[#ECE9E1]/10 px-4 sm:px-6">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono-code tracking-wider text-[#9A968C]">
                  <span>kiki ’27 · ankara · 31 aralık → 2027</span>
                  <div className="flex items-center gap-3">
                    <FooterThemeRelic />
                    <span>arda meriç</span>
                  </div>
                </div>
              </footer>
            </ThemeProvider>
          </LanguageProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
