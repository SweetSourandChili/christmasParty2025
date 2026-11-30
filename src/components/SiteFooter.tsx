"use client";

import { usePathname } from "next/navigation";
import { FooterThemeRelic } from "@/components/ThemeEasterEgg";

export default function SiteFooter() {
  const pathname = usePathname();

  if (
    pathname?.startsWith("/live-screen") ||
    pathname?.startsWith("/verify") ||
    pathname?.startsWith("/2025")
  ) {
    return null;
  }

  return (
    <footer className="relative z-10 pt-8 pb-28 xl:pb-8 border-t border-[#ECE9E1]/10 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono-code tracking-wider text-[#9A968C]">
        <span>kiki ’27 · ankara · 31 aralık → 2027</span>
        <div className="flex items-center gap-3">
          <FooterThemeRelic />
          <span>arda meriç</span>
        </div>
      </div>
    </footer>
  );
}
