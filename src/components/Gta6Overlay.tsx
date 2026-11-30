"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronUp, Radio, Sparkles, Star, X } from "lucide-react";
import { useTheme2026 } from "@/components/ThemeProvider";
import { useLanguage } from "@/components/LanguageProvider";
import {
  playGtaMissionPassed,
  playGtaRadioClick,
  playGtaStarTick,
} from "@/lib/soundFx";

export const GTA6_SCENE_EVENT = "kiki27:gta6-scene";
export const GTA6_MISSION_EVENT = "kiki27:gta6-mission-passed";

const GTA6_STATIONS = [
  {
    index: 0,
    station: "FLASH FM 86",
    titleTr: "Vice Gün Batımı Bulvarı",
    titleEn: "Vice Sunset Blvd",
  },
  {
    index: 1,
    station: "LEONIDA KEYS",
    titleTr: "Leonida Keys Köprüsü",
    titleEn: "Leonida Keys Causeway",
  },
  {
    index: 2,
    station: "VICE NIGHTS",
    titleTr: "Ocean Beach Gece Neonları",
    titleEn: "Ocean Beach Neon",
  },
];

export function dispatchGtaMissionPassed(subtitle?: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(GTA6_MISSION_EVENT, { detail: { subtitle } })
  );
}

export default function Gta6Overlay() {
  const pathname = usePathname();
  const { activeTheme } = useTheme2026();
  const { language } = useLanguage();
  const isTr = language === "tr";

  const [stars, setStars] = useState(2);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [minimized, setMinimized] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [radioBanner, setRadioBanner] = useState<(typeof GTA6_STATIONS)[number] | null>(
    null
  );
  const [missionBanner, setMissionBanner] = useState<string | null>(null);
  const [cheatToast, setCheatToast] = useState<string | null>(null);
  const [viceClock, setViceClock] = useState("22:45");

  const keyBufferRef = useRef("");
  const radioTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const missionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cheatTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const active =
    activeTheme.id === "gta6" &&
    Boolean(pathname) &&
    !pathname.startsWith("/2025") &&
    !pathname.startsWith("/live-screen") &&
    !pathname.startsWith("/verify");

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      setViceClock(`${hh}:${mm}`);
    };
    syncClock();
    const id = setInterval(syncClock, 20_000);
    return () => clearInterval(id);
  }, []);

  const showCheat = useCallback((msg: string) => {
    if (cheatTimerRef.current) clearTimeout(cheatTimerRef.current);
    setCheatToast(msg);
    cheatTimerRef.current = setTimeout(() => setCheatToast(null), 3200);
  }, []);

  const showMission = useCallback((subtitle?: string) => {
    if (missionTimerRef.current) clearTimeout(missionTimerRef.current);
    setMissionBanner(
      subtitle ||
        (isTr ? "SAYGI + · KIKI VICE ’27" : "RESPECT + · KIKI VICE ’27")
    );
    missionTimerRef.current = setTimeout(() => setMissionBanner(null), 2600);
  }, [isTr]);

  const switchScene = useCallback((nextIdx: number, silent = false) => {
    const normalized = ((nextIdx % GTA6_STATIONS.length) + GTA6_STATIONS.length) % GTA6_STATIONS.length;
    setSceneIdx(normalized);
    window.dispatchEvent(
      new CustomEvent(GTA6_SCENE_EVENT, { detail: { index: normalized } })
    );
    if (!silent) {
      playGtaRadioClick();
      if (radioTimerRef.current) clearTimeout(radioTimerRef.current);
      setRadioBanner(GTA6_STATIONS[normalized]);
      radioTimerRef.current = setTimeout(() => setRadioBanner(null), 1900);
    }
  }, []);

  useEffect(() => {
    if (!active) return;

    const handleSceneEvent = (e: Event) => {
      const idx = (e as CustomEvent<{ index?: number }>).detail?.index;
      if (typeof idx === "number") {
        setSceneIdx(idx);
      }
    };

    const handleMissionEvent = (e: Event) => {
      const subtitle = (e as CustomEvent<{ subtitle?: string }>).detail?.subtitle;
      showMission(subtitle);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey) return;
      keyBufferRef.current = (keyBufferRef.current + e.key.toLowerCase()).slice(-18);

      if (keyBufferRef.current.endsWith("hesoyam")) {
        keyBufferRef.current = "";
        playGtaMissionPassed();
        showMission(isTr ? "SAYGI + · HESOYAM AKTİF" : "RESPECT + · HESOYAM");
        showCheat(
          isTr
            ? "HİLE AKTİF: HESOYAM — +100% Parti Enerjisi & Zırh!"
            : "CHEAT ACTIVATED: HESOYAM — +100% Party Energy!"
        );
      } else if (keyBufferRef.current.endsWith("leavemealone")) {
        keyBufferRef.current = "";
        setStars(0);
        playGtaStarTick(0);
        showCheat(
          isTr
            ? "HİLE AKTİF: LEAVEMEALONE — Aranma seviyesi sıfırlandı!"
            : "CHEAT ACTIVATED: LEAVEMEALONE — Wanted level cleared!"
        );
      } else if (
        keyBufferRef.current.endsWith("vice") ||
        keyBufferRef.current.endsWith("leonida")
      ) {
        keyBufferRef.current = "";
        const next = (sceneIdx + 1) % GTA6_STATIONS.length;
        switchScene(next);
        showCheat(
          isTr
            ? `WELCOME TO LEONIDA — ${GTA6_STATIONS[next].station}`
            : `WELCOME TO LEONIDA — ${GTA6_STATIONS[next].station}`
        );
      }
    };

    window.addEventListener(GTA6_SCENE_EVENT, handleSceneEvent);
    window.addEventListener(GTA6_MISSION_EVENT, handleMissionEvent);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener(GTA6_SCENE_EVENT, handleSceneEvent);
      window.removeEventListener(GTA6_MISSION_EVENT, handleMissionEvent);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [active, isTr, sceneIdx, showCheat, showMission, switchScene]);

  if (!active) return null;

  const currentStation = GTA6_STATIONS[sceneIdx] || GTA6_STATIONS[0];

  const handleStarClick = (idx: number) => {
    const clickedLevel = idx + 1;
    const nextStars = stars === clickedLevel ? clickedLevel - 1 : clickedLevel;
    setStars(nextStars);
    playGtaStarTick(nextStars);
  };

  return (
    <>
      {/* DESKTOP COMPACT VICE HUD (top-right under Navbar) */}
      <div className="hidden md:flex fixed top-[4.25rem] right-4 z-20 flex-col items-end gap-1.5">
        {minimized ? (
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="px-2.5 py-1.5 bg-[#1b1026]/90 border border-[#ff4da6]/55 backdrop-blur-md text-xs font-mono-code text-[#fff4f8] flex items-center gap-1.5 hover:border-[#2ee6d6] transition cursor-pointer shadow-lg"
            title={isTr ? "Vice HUD'u aç" : "Expand Vice HUD"}
          >
            <span>🌴</span>
            <span lang="en" className="font-bold tracking-wider text-[#ff4da6]">
              VI
            </span>
            <span className="text-[#ffd166]">{stars}★</span>
            <ChevronDown className="w-3 h-3 text-[#c9a6c4]" />
          </button>
        ) : (
          <div
            className={`px-3 py-2 bg-[#160b21]/88 backdrop-blur-md border transition shadow-xl flex items-center gap-3 ${
              stars >= 3
                ? "gta-police-pulse border-[#ff4da6]"
                : "border-[#ff4da6]/45"
            }`}
          >
            {/* Interactive Wanted Level 1..5 */}
            <div
              className="flex items-center gap-0.5"
              title={isTr ? "Aranma Seviyesi (tıkla)" : "Wanted Level (click stars)"}
            >
              {[0, 1, 2, 3, 4].map((idx) => {
                const filled = idx < stars;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleStarClick(idx)}
                    aria-label={`${idx + 1} yıldız`}
                    className={`p-0.5 transition cursor-pointer hover:scale-125 ${
                      filled
                        ? stars >= 4
                          ? "text-[#ffd166] drop-shadow-[0_0_6px_rgba(255,209,102,0.85)]"
                          : "text-[#ff4da6] drop-shadow-[0_0_6px_rgba(255,77,166,0.7)]"
                        : "text-white/25 hover:text-white/60"
                    }`}
                  >
                    <Star
                      className="w-3.5 h-3.5"
                      fill={filled ? "currentColor" : "none"}
                    />
                  </button>
                );
              })}
            </div>

            <span className="h-3.5 w-[1px] bg-white/15" />

            {/* Interactive Vice Radio / Scene Cycler */}
            <button
              type="button"
              onClick={() => switchScene((sceneIdx + 1) % GTA6_STATIONS.length)}
              className="flex items-center gap-1.5 text-[11px] font-mono-code text-[#2ee6d6] hover:text-white transition cursor-pointer"
              title={
                isTr
                  ? "Vice Radyo / Sahneyi Değiştir (3 sahne)"
                  : "Switch Vice Radio / Scene (3 backdrops)"
              }
            >
              <Radio className="w-3.5 h-3.5 shrink-0" />
              <span lang="en" className="font-bold tracking-wider">
                {currentStation.station}
              </span>
            </button>

            <span className="h-3.5 w-[1px] bg-white/15" />

            {/* Vice Clock */}
            <span className="font-mono-code text-[11px] font-bold text-[#ffd166] tabular-nums">
              {viceClock}
            </span>

            <button
              type="button"
              onClick={() => setMinimized(true)}
              className="p-0.5 text-[#c9a6c4] hover:text-white cursor-pointer"
              aria-label={isTr ? "HUD'u küçült" : "Minimize HUD"}
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* MOBILE ZERO-CLUTTER MINI CHIP + DROPDOWN */}
      <div className="md:hidden fixed top-[calc(3.85rem+env(safe-area-inset-top))] right-2.5 z-20 flex flex-col items-end gap-1.5">
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className={`px-2 py-1 bg-[#160b21]/90 backdrop-blur-md border text-[10px] font-mono-code flex items-center gap-1 cursor-pointer shadow-lg ${
            stars >= 3 ? "gta-police-pulse border-[#ff4da6]" : "border-[#ff4da6]/50"
          }`}
          aria-label="GTA VI Vice HUD"
        >
          <span className="text-[#ffd166] font-bold">{stars}★</span>
          <span lang="en" className="text-[#2ee6d6] font-bold">
            VI
          </span>
          {mobileOpen ? (
            <X className="w-3 h-3 text-[#c9a6c4]" />
          ) : (
            <ChevronDown className="w-3 h-3 text-[#c9a6c4]" />
          )}
        </button>

        {mobileOpen && (
          <div className="w-60 p-3 bg-[#160b21]/95 backdrop-blur-md border border-[#ff4da6]/60 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono-code">
              <span className="text-[#c9a6c4]">
                {isTr ? "ARANMA SEVİYESİ" : "WANTED LEVEL"}
              </span>
              <span className="text-[#ffd166] font-bold">{viceClock} · VICE</span>
            </div>
            <div className="flex items-center justify-between bg-black/35 border border-white/10 px-2.5 py-1.5">
              {[0, 1, 2, 3, 4].map((idx) => {
                const filled = idx < stars;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleStarClick(idx)}
                    className={`p-1 cursor-pointer ${
                      filled ? "text-[#ffd166]" : "text-white/25"
                    }`}
                  >
                    <Star
                      className="w-4 h-4"
                      fill={filled ? "currentColor" : "none"}
                    />
                  </button>
                );
              })}
            </div>
            <div className="space-y-1">
              <div className="text-[10px] font-mono-code text-[#2ee6d6] flex items-center gap-1">
                <Radio className="w-3 h-3" />
                <span>{isTr ? "VICE RADYO / SAHNE" : "VICE RADIO / SCENE"}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {GTA6_STATIONS.map((st) => (
                  <button
                    key={st.index}
                    type="button"
                    onClick={() => switchScene(st.index)}
                    className={`px-1.5 py-1.5 text-[9px] font-mono-code border text-center cursor-pointer transition ${
                      sceneIdx === st.index
                        ? "border-[#2ee6d6] bg-[#2ee6d6]/20 text-white font-bold"
                        : "border-white/15 text-[#c9a6c4]"
                    }`}
                  >
                    {st.station.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RADIO STATION TUNED BANNER (top-center, non-blocking) */}
      {radioBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 w-full max-w-sm">
          <div className="bg-[#160b21]/92 border-2 border-[#2ee6d6]/70 px-4 py-2.5 text-center shadow-2xl egg-pop-in">
            <div className="font-mono-code text-[10px] tracking-[0.28em] text-[#2ee6d6] uppercase flex items-center justify-center gap-1.5">
              <Radio className="w-3.5 h-3.5" />
              <span lang="en">{radioBanner.station}</span>
            </div>
            <div className="font-display font-bold text-base text-[#fff4f8] mt-0.5">
              {isTr ? radioBanner.titleTr : radioBanner.titleEn}
            </div>
          </div>
        </div>
      )}

      {/* CHEAT ACTIVATED TOAST (top-left) */}
      {cheatToast && (
        <div className="fixed top-20 left-4 z-40 pointer-events-none max-w-xs">
          <div className="bg-[#110818]/95 border-l-4 border-[#ffd166] border border-[#ff4da6]/40 px-3.5 py-2 shadow-xl egg-pop-in">
            <div className="font-mono-code text-[10px] text-[#ffd166] uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>CHEAT // VICE ’27</span>
            </div>
            <div className="text-xs text-[#fff4f8] mt-0.5 font-medium">
              {cheatToast}
            </div>
          </div>
        </div>
      )}

      {/* MISSION PASSED / GÖREV TAMAMLANDI BANNER */}
      {missionBanner && (
        <div className="fixed inset-x-0 top-24 sm:top-28 z-50 pointer-events-none flex justify-center px-4">
          <div className="gta-mission-pop bg-gradient-to-r from-[#110818]/95 via-[#2a0f33]/95 to-[#110818]/95 border-y-2 border-[#ffd166] px-7 sm:px-12 py-4 text-center shadow-[0_0_40px_rgba(255,77,166,0.45)] max-w-lg w-full">
            <div
              className="font-serif-editorial italic font-extrabold uppercase text-2xl sm:text-4xl tracking-wider text-[#ffd166] drop-shadow-[0_2px_12px_rgba(255,209,102,0.5)]"
            >
              {isTr ? "GÖREV TAMAMLANDI" : "MISSION PASSED!"}
            </div>
            <div className="font-mono-code text-xs sm:text-sm tracking-[0.25em] uppercase text-[#2ee6d6] mt-1">
              {missionBanner}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
