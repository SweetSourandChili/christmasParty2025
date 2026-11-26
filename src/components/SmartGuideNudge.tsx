"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { VolumeX, X } from "lucide-react";

interface TipDef {
  id: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
}

const STORAGE_KEY = "kiki26_guide_v1";
const COOLDOWN_MS = 75_000;

export default function SmartGuideNudge() {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const [tip, setTip] = useState<TipDef | null>(null);
  const [enrolled, setEnrolled] = useState<boolean | null>(null);

  useEffect(() => {
    if (!session?.user?.id) return;
    fetch("/api/2026/enrollment")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setEnrolled(Boolean(d.enrollment?.completed));
      })
      .catch(() => {});
  }, [session?.user?.id]);

  useEffect(() => {
    if (
      !pathname ||
      pathname.startsWith("/2025") ||
      pathname.startsWith("/live-screen") ||
      pathname.startsWith("/login") ||
      pathname.startsWith("/register") ||
      pathname.startsWith("/verify")
    ) {
      setTip(null);
      return;
    }

    if (typeof window === "undefined") return;
    let state: { muted?: boolean; dismissed?: string[]; lastShownAt?: number } = {};
    try {
      state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    } catch {
      state = {};
    }

    if (state.muted) return;
    const dismissed = new Set(state.dismissed || []);
    const lastShownAt = state.lastShownAt || 0;

    if (Date.now() - lastShownAt < COOLDOWN_MS) return;

    const timer = setTimeout(() => {
      const pool: TipDef[] = [];

      if (status === "unauthenticated" && pathname === "/") {
        pool.push({
          id: "welcome_guest",
          title: "İlk kez mi uğradın?",
          body: "31 Aralık için yerini ayırtmak 2 dakika sürüyor. Aşağıda panoya not bırakabilir, sonra listeye adını yazdırabilirsin.",
          ctaLabel: "Listeye adını yazdır",
          ctaHref: "/login?next=/enroll",
        });
      } else if (status === "authenticated") {
        if (enrolled === false && pathname !== "/enroll") {
          pool.push({
            id: "finish_enrollment",
            title: "Hesabın henüz çıkmadı",
            body: "Kalacağın opsiyonu ve katılacağın kısımları seçmeden giriş kartın oluşmuyor. Kaç lira tutacağını hemen görebilirsin.",
            ctaLabel: "Kaydı tamamla",
            ctaHref: "/enroll",
          });
        }
        if (pathname !== "/games") {
          pool.push({
            id: "explore_games",
            title: "İddia Borsası & Gizli Görevler açık",
            body: "Elindeki 1.000 KP ile yılbaşı tahminlerine oyna, parti öncesi görevlerden puan topla. Gece 03:00 liderine ödül var.",
            ctaLabel: "Oyunlara bak",
            ctaHref: "/games",
          });
        }
        if (pathname !== "/lineup") {
          pool.push({
            id: "dj_queue_nudge",
            title: "DJ kabini boş kalmasın",
            body: "Çalmasını istediğin parçayı şimdiden sıraya ekle — herkes oy verebiliyor.",
            ctaLabel: "Kabine şarkı bırak",
            ctaHref: "/lineup?tab=dj",
          });
        }
        if (pathname !== "/ticket") {
          pool.push({
            id: "pass_stamps_tip",
            title: "Kartındaki mühürler",
            body: "Katıldığın her etkinlik ve tamamladığın görevler giriş kartına ayrı damga basar.",
            ctaLabel: "Kartımı gör",
            ctaHref: "/ticket",
          });
        }
      }

      const candidate = pool.find((t) => !dismissed.has(t.id)) || null;

      if (candidate) {
        setTip(candidate);
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            ...state,
            lastShownAt: Date.now(),
          })
        );
      }
    }, 3200);

    return () => clearTimeout(timer);
  }, [pathname, status, enrolled]);

  const dismissTip = () => {
    if (!tip) return;
    try {
      const state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      const dismissed = Array.from(new Set([...(state.dismissed || []), tip.id]));
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...state, dismissed, lastShownAt: Date.now() })
      );
    } catch {
      // silent
    }
    setTip(null);
  };

  const muteAll = () => {
    try {
      const state = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...state, muted: true })
      );
    } catch {
      // silent
    }
    setTip(null);
  };

  if (!tip) return null;

  return (
    <div className="fixed bottom-[8.25rem] xl:bottom-20 right-3 sm:right-4 left-3 sm:left-auto sm:w-88 z-40 bg-[#F2EFE9] text-[#141412] border border-black/30 p-4 shadow-2xl">
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <span className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D] font-semibold">
          kiki rehber
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={muteAll}
            className="text-[10px] font-mono-code text-black/55 hover:text-black flex items-center gap-0.5 cursor-pointer"
            title="Rehberi tamamen kapat"
          >
            <VolumeX className="w-3 h-3" />
            Sustur
          </button>
          <button
            type="button"
            onClick={dismissTip}
            className="text-black/60 hover:text-black cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <h4 className="font-display font-bold text-sm text-[#141412]">
        {tip.title}
      </h4>
      <p className="text-xs text-black/75 mt-1 leading-relaxed">{tip.body}</p>

      <div className="mt-3 flex items-center justify-between">
        <Link
          href={tip.ctaHref}
          onClick={dismissTip}
          className="px-3 py-1.5 bg-[#141412] text-[#F2EFE9] text-xs font-semibold hover:bg-[#E52E2D] transition"
        >
          {tip.ctaLabel} →
        </Link>
        <button
          type="button"
          onClick={dismissTip}
          className="text-[11px] font-mono-code text-black/50 hover:text-black cursor-pointer"
        >
          tamam
        </button>
      </div>
    </div>
  );
}
