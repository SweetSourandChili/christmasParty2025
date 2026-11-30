"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Camera,
  ClipboardList,
  Gamepad2,
  History,
  Home,
  LogIn,
  Monitor,
  Music2,
  Ticket,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { language } = useLanguage();

  if (
    !pathname ||
    pathname.startsWith("/2025") ||
    pathname.startsWith("/live-screen") ||
    pathname.startsWith("/verify")
  ) {
    return null;
  }

  const tabs = session
    ? [
        {
          href: "/dashboard",
          matchPath: "/dashboard",
          label: language === "tr" ? "Durumum" : "My Plan",
          Icon: Home,
        },
        {
          href: "/games",
          matchPath: "/games",
          label: language === "tr" ? "Oyunlar" : "Games",
          Icon: Gamepad2,
        },
        {
          href: "/lineup",
          matchPath: "/lineup",
          label: language === "tr" ? "Program" : "Program",
          Icon: Music2,
        },
        {
          href: "/social",
          matchPath: "/social",
          label: language === "tr" ? "Duvar" : "Wall",
          Icon: Camera,
        },
        {
          href: "/ticket",
          matchPath: "/ticket",
          label: language === "tr" ? "Katılımım" : "My Card",
          Icon: Ticket,
        },
      ]
    : [
        {
          href: "/",
          matchPath: "/",
          label: "2027",
          Icon: Home,
        },
        {
          href: "/register?next=/enroll",
          matchPath: "/register",
          label: language === "tr" ? "Katıl" : "Join",
          Icon: ClipboardList,
        },
        {
          href: "/live-screen",
          matchPath: "/live-screen",
          label: language === "tr" ? "Canlı" : "Live",
          Icon: Monitor,
        },
        {
          href: "/2025",
          matchPath: "/2025",
          label: "’26 Arşivi",
          Icon: History,
        },
        {
          href: "/login",
          matchPath: "/login",
          label: language === "tr" ? "Giriş" : "Sign in",
          Icon: LogIn,
        },
      ];

  return (
    <nav
      aria-label="Mobil alt menü"
      className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-[var(--bg-ink)]/95 backdrop-blur-md border-t border-[#ECE9E1]/15 pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 h-14">
        {tabs.map(({ href, matchPath, label, Icon }) => {
          const active = pathname === matchPath;
          return (
            <Link
              key={href}
              href={href}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-mono-code transition ${
                active
                  ? "text-[var(--ink-vermilion)] font-semibold"
                  : "text-[#9A968C] hover:text-[#ECE9E1]"
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-[2px] bg-[var(--ink-vermilion)]" />
              )}
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-full px-1">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
