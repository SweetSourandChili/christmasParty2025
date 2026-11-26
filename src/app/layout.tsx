import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import {
  Instrument_Serif,
  Bricolage_Grotesque,
  IBM_Plex_Mono,
  Cinzel,
  Oxanium,
  Audiowide,
  Press_Start_2P,
  VT323,
  Pixelify_Sans,
  Chakra_Petch,
  Lora,
} from "next/font/google";
import "./globals.css";
import SessionProvider from "@/components/SessionProvider";
import Navbar from "@/components/Navbar";
import LanguageProvider from "@/components/LanguageProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import ClubAtmosphere from "@/components/ClubAtmosphere";
import ThemeTransitionOverlay from "@/components/ThemeTransitionOverlay";
import PartyLiveOverlay from "@/components/PartyLiveOverlay";
import NavigationProgress from "@/components/NavigationProgress";
import SmartGuideNudge from "@/components/SmartGuideNudge";
import KikiConcierge from "@/components/KikiConcierge";
import MobileBottomNav from "@/components/MobileBottomNav";
import InstallAppBanner from "@/components/InstallAppBanner";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif-display",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-sans-body",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  weight: ["400", "500", "600"],
  variable: "--font-mono-code",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const cinzel = Cinzel({
  weight: ["400", "600", "700"],
  variable: "--font-theme-epic",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const oxanium = Oxanium({
  weight: ["400", "600", "700"],
  variable: "--font-theme-scifi",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const audiowide = Audiowide({
  weight: "400",
  variable: "--font-theme-arcade",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const pressStart2p = Press_Start_2P({
  weight: "400",
  variable: "--font-theme-pixel",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const vt323 = VT323({
  weight: "400",
  variable: "--font-theme-pixel-body",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const pixelifySans = Pixelify_Sans({
  weight: ["400", "500", "600", "700"],
  variable: "--font-theme-pixel-sans",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const chakraPetch = Chakra_Petch({
  weight: ["400", "500", "600", "700"],
  variable: "--font-theme-tech",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const lora = Lora({
  weight: ["400", "500", "600", "700"],
  variable: "--font-theme-book",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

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
      <body
        className={`${instrumentSerif.variable} ${bricolage.variable} ${ibmPlexMono.variable} ${cinzel.variable} ${oxanium.variable} ${audiowide.variable} ${pressStart2p.variable} ${vt323.variable} ${pixelifySans.variable} ${chakraPetch.variable} ${lora.variable} antialiased`}
      >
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
              <MobileBottomNav />
              <footer className="relative z-10 pt-8 pb-24 xl:pb-8 border-t border-[#ECE9E1]/10 px-4 sm:px-6">
                <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono-code tracking-wider text-[#9A968C]">
                  <span>kiki ’27 · istanbul · 31 aralık → 2027</span>
                  <span>arda meriç</span>
                </div>
              </footer>
            </ThemeProvider>
          </LanguageProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
