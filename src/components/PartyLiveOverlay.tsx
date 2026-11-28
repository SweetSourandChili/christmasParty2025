"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import EventCalloutBanner from "@/components/EventCalloutBanner";
import FlashMissionBanner from "@/components/FlashMissionBanner";
import { FlashMissionData } from "@/lib/flashMission";
import { useLanguage } from "@/components/LanguageProvider";

interface LiveState {
  partyNightMode: boolean;
  liveAnnouncement: string | null;
  fireworksTriggeredAt: string | null;
  calledEventId?: string | null;
  calledEventTitle?: string | null;
  calledEventIcon?: string | null;
  calledEventNote?: string | null;
  calledEventStartsAt?: string | null;
  flashMission?: FlashMissionData | null;
}

const MARKS = ["✦", "26", "*", "—"];

export default function PartyLiveOverlay() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const [live, setLive] = useState<LiveState | null>(null);
  const [dismissedMsg, setDismissedMsg] = useState<string | null>(null);
  const [showFireworks, setShowFireworks] = useState(false);
  const lastFireworksRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch("/api/2026/live", { cache: "no-store" });
        if (!res.ok) return;
        const data: LiveState = await res.json();
        if (!active) return;
        setLive(data);

        if (
          data.fireworksTriggeredAt &&
          lastFireworksRef.current !== null &&
          lastFireworksRef.current !== data.fireworksTriggeredAt
        ) {
          setShowFireworks(true);
          setTimeout(() => setShowFireworks(false), 4500);
        }

        if (
          data.fireworksTriggeredAt &&
          lastFireworksRef.current === null &&
          Date.now() - new Date(data.fireworksTriggeredAt).getTime() < 12000
        ) {
          setShowFireworks(true);
          setTimeout(() => setShowFireworks(false), 4500);
        }

        lastFireworksRef.current = data.fireworksTriggeredAt;
      } catch {
        // silent
      }
    };

    poll();
    const interval = setInterval(poll, 12000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  if (pathname?.startsWith("/2025") || pathname?.startsWith("/live-screen")) {
    return null;
  }

  const showBanner =
    live?.liveAnnouncement && live.liveAnnouncement !== dismissedMsg;

  return (
    <>
      {pathname !== "/" && (
        <EventCalloutBanner
          callout={live}
          variant="strip"
          language={language}
        />
      )}

      <FlashMissionBanner mission={live?.flashMission} variant="strip" />

      {live?.partyNightMode && (
        <div className="bg-[#E52E2D] text-[#ECE9E1] text-[11px] font-mono-code tracking-[0.2em] uppercase py-1 px-4 text-center relative z-30">
          31 ARALIK · GECE BAŞLADI · KAPI AÇIK
        </div>
      )}

      {showBanner && (
        <div className="bg-[#151513] border-b border-[#E52E2D]/60 text-[#ECE9E1] py-2 px-4 relative z-30">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3 text-xs sm:text-sm">
            <div className="flex items-center gap-2.5">
              <span className="font-mono-code text-[10px] uppercase tracking-widest px-1.5 py-0.5 bg-[#E52E2D] text-white shrink-0">
                DUYURU
              </span>
              <span>{live?.liveAnnouncement}</span>
            </div>
            <button
              onClick={() => setDismissedMsg(live?.liveAnnouncement || null)}
              className="text-[#9A968C] hover:text-[#ECE9E1] p-1"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {showFireworks && (
        <div className="fixed inset-0 pointer-events-none z-[9998] overflow-hidden">
          <div className="fixed top-20 left-1/2 -translate-x-1/2 px-6 py-3 bg-[#E52E2D] text-[#F2EFE9] font-serif-editorial italic text-2xl sm:text-3xl border border-[#ECE9E1]">
            iyi seneler — 2027’ye hoş geldik.
          </div>
          {Array.from({ length: 34 }).map((_, i) => (
            <span
              key={i}
              className="firework-particle font-mono-code text-sm sm:text-base text-[#ECE9E1]"
              style={{
                left: `${(i * 3.1 + (i % 4) * 2) % 97}%`,
                animationDelay: `${(i % 6) * 0.2}s`,
                color: i % 3 === 0 ? "#E52E2D" : "#ECE9E1",
              }}
            >
              {MARKS[i % MARKS.length]}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
