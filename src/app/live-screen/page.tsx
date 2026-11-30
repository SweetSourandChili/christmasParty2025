"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Maximize2, Minimize2 } from "lucide-react";
import Countdown2026 from "@/components/Countdown2026";
import LiveCasinoStage from "@/components/LiveCasinoStage";
import EventCalloutBanner from "@/components/EventCalloutBanner";
import FlashMissionBanner from "@/components/FlashMissionBanner";
import { formatEventCalloutState } from "@/lib/eventCallout";
import { FlashMissionData } from "@/lib/flashMission";

interface LiveScreenPayload {
  settings: {
    eventTitle: string;
    eventDate: string;
    venueTitle: string;
    partyNightMode: boolean;
    liveAnnouncement: string | null;
    gamesPrizeTitle: string;
    missionsLiveMode: boolean;
    calledEventId?: string | null;
    calledEventTitle?: string | null;
    calledEventIcon?: string | null;
    calledEventNote?: string | null;
    calledEventStartsAt?: string | null;
  };
  enrolledCount: number;
  realEnrolledCount: number;
  checkedInCount: number;
  events: {
    id: string;
    title: string;
    category: string;
    icon?: string;
    startTime: string | null;
    endTime: string | null;
  }[];
  nowPlaying: {
    id: string;
    title: string;
    artist: string;
    requestedBy: string;
  } | null;
  upNext: {
    id: string;
    title: string;
    artist: string;
    votes: number;
  }[];
  photos: {
    id: string;
    imageUrl: string | null;
    caption: string;
    authorName: string;
  }[];
  boardNotes: {
    id: string;
    content: string;
    color: string;
    sticker: string | null;
    authorName: string;
    createdAt?: string;
  }[];
  leaderboard: {
    id: string;
    name: string;
    kikiPoints: number;
  }[];
  markets: {
    id: string;
    question: string;
    totalPool: number;
    options: { id: string; label: string; pct: number; multiplier?: number }[];
  }[];
  flashMission?: FlashMissionData | null;
}

export default function LiveScreenPage() {
  const [data, setData] = useState<LiveScreenPayload | null>(null);
  const [error, setError] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [clock, setClock] = useState("");
  const [isFs, setIsFs] = useState(false);
  const [tvScale, setTvScale] = useState<0.9 | 1 | 1.1>(1);

  useEffect(() => {
    try {
      const saved = Number(localStorage.getItem("kiki27_tv_scale"));
      if (saved === 0.9 || saved === 1 || saved === 1.1) {
        setTvScale(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const cycleTvScale = () => {
    const next: 0.9 | 1 | 1.1 = tvScale === 1 ? 0.9 : tvScale === 0.9 ? 1.1 : 1;
    setTvScale(next);
    try {
      localStorage.setItem("kiki27_tv_scale", String(next));
    } catch {
      // ignore
    }
  };

  const load = async () => {
    try {
      const res = await fetch("/api/2026/live-screen", { cache: "no-store" });
      if (!res.ok) {
        setError(true);
        return;
      }
      setData(await res.json());
      setError(false);
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    load();
    const poll = setInterval(load, 10000);
    return () => clearInterval(poll);
  }, []);

  useEffect(() => {
    const tick = () =>
      setClock(
        new Date().toLocaleTimeString("tr-TR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!data?.photos?.length) return;
    const t = setInterval(
      () => setPhotoIdx((i) => (i + 1) % data.photos.length),
      7000
    );
    return () => clearInterval(t);
  }, [data?.photos?.length]);

  const toggleFullscreen = async () => {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen?.();
      setIsFs(true);
    } else {
      await document.exitFullscreen?.();
      setIsFs(false);
    }
  };

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        {error ? (
          <>
            <p className="text-sm text-[#9A968C]">
              Canlı ekran verisi şu an yüklenemedi.
            </p>
            <div className="flex items-center gap-3">
              <button type="button" onClick={load} className="btn-neon text-xs">
                Tekrar Dene
              </button>
              <Link href="/" className="btn-ghost text-xs">
                ← Ana Sayfa
              </Link>
            </div>
          </>
        ) : (
          <div className="spinner" />
        )}
      </div>
    );
  }

  const currentPhoto =
    data.photos.length > 0 ? data.photos[photoIdx % data.photos.length] : null;
  const activeCallout = formatEventCalloutState(data.settings);

  return (
    <div
      style={tvScale !== 1 ? { zoom: tvScale } : undefined}
      className="tv-screen-shell min-h-screen flex flex-col justify-between p-3.5 pt-[calc(0.875rem+env(safe-area-inset-top))] sm:p-5 sm:pt-[calc(1.25rem+env(safe-area-inset-top))] xl:p-6 pb-20 sm:pb-6 overflow-x-hidden"
    >
      {/* Top Broadcast Strip */}
      <header className="flex flex-wrap items-center justify-between gap-3 pb-3.5 xl:pb-4 border-b border-[#ECE9E1]/15">
        <div className="flex flex-wrap items-center gap-3 xl:gap-4 min-w-0">
          <Link
            href="/"
            className="text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            kiki ’27
          </Link>
          <span className="font-mono-code text-xs px-2 py-0.5 bg-[#E52E2D] text-white uppercase tracking-widest">
            CANLI PARTİ EKRANI
          </span>
          <span className="font-mono-code text-xs text-[#9A968C]">
            {data.checkedInCount > 0
              ? `${data.checkedInCount} / ${data.realEnrolledCount} kişi kapıdan geçti`
              : `${data.enrolledCount} kişi listede`}
          </span>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <button
            type="button"
            onClick={cycleTvScale}
            className="px-2 py-1 border border-[#ECE9E1]/20 font-mono-code text-[11px] text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
            title="TV Ekran Ölçeğini Ayarla"
          >
            TV {Math.round(tvScale * 100)}%
          </button>
          <span className="font-mono-code text-lg sm:text-2xl font-bold tabular-nums">
            {clock}
          </span>
          <button
            onClick={toggleFullscreen}
            className="p-2 border border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
            title="Tam Ekran"
          >
            {isFs ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <EventCalloutBanner callout={data.settings} variant="tv" />

      <FlashMissionBanner mission={data.flashMission} variant="tv" />

      {data.settings.liveAnnouncement && (
        <div className="my-3 py-2 px-4 bg-[#E52E2D] text-white font-mono-code text-sm text-center">
          DUYURU: {data.settings.liveAnnouncement}
        </div>
      )}

      {/* Main 12-Col TV-First Layout (12 cols across Smart TVs & Landscape, stacks only on narrow portrait phones) */}
      <div className="flex-1 tv-live-grid py-4 xl:py-5">
        {/* Left: Countdown + DJ Booth + Timetable */}
        <div className="tv-col-left flex flex-col justify-between gap-4 xl:gap-5">
          <div className="club-card p-3.5 xl:p-5 space-y-2.5 xl:space-y-3">
            <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
              00:00 GERİ SAYIM
            </div>
            <Countdown2026 targetDate={data.settings.eventDate} compact />
          </div>

          <div className="club-card-crimson p-3.5 xl:p-5 space-y-2.5 xl:space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
                DJ İSTEK PANOSU · EN ÇOK OY ALANLAR
              </div>
              <span className="font-mono-code text-[9px] uppercase text-[#9A968C]">
                REKORDBOX
              </span>
            </div>
            {data.upNext.length > 0 ? (
              <div className="space-y-1.5">
                {data.upNext.slice(0, 5).map((s, idx) => (
                  <div key={s.id} className="flex justify-between text-xs py-1 border-b border-[#ECE9E1]/10">
                    <span className="truncate pr-2">
                      {idx + 1}. {s.title} — {s.artist}
                    </span>
                    <span className="font-mono-code text-[#FACC15] shrink-0">
                      ▲ {s.votes}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-[#9A968C]">
                Henüz istek yok — Program & DJ sekmesinden şarkı bırakabilirsin.
              </div>
            )}
            <p className="font-mono-code text-[10px] text-[#9A968C]">
              İstekler DJ setine (Rekordbox) sunulur; canlı çalan parça buradan takip edilmez.
            </p>
          </div>

          <div className="club-card p-3.5 xl:p-5 space-y-2">
            <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
              GECE PROGRAMI (CANLI ÇAĞRILIR)
            </div>
            {data.events.map((ev) => {
              const isCalled =
                activeCallout.active &&
                (activeCallout.eventId === ev.id ||
                  activeCallout.title?.toLowerCase() === ev.title.toLowerCase());
              return (
                <div
                  key={ev.id}
                  className={`flex items-center justify-between text-xs py-1.5 border-b border-[#ECE9E1]/10 ${
                    isCalled ? "text-[#FACC15] font-semibold" : ""
                  }`}
                >
                  <span className="flex items-center gap-1.5 truncate pr-2">
                    <span>{ev.icon || "✦"}</span>
                    <span className={isCalled ? "text-[#FACC15]" : "text-[#ECE9E1]"}>
                      {ev.title}
                    </span>
                  </span>
                  <span className="font-mono-code text-[#9A968C] shrink-0">
                    {isCalled ? (
                      <span className="px-1.5 py-0.5 bg-[#E52E2D] text-white text-[9px] animate-pulse">
                        {activeCallout.status === "LIVE_NOW"
                          ? "ŞİMDİ"
                          : activeCallout.countdownLabel}
                      </span>
                    ) : (
                      ev.category
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Center: Live Photo Reel + Prominent Center Pano & Alerts */}
        <div className="tv-col-center flex flex-col gap-4 xl:gap-5">
          <div className="club-card p-3.5 xl:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C] mb-3">
              <span>DUVARDAN CANLI KARELER</span>
              <span>
                {data.photos.length > 0
                  ? `${(photoIdx % data.photos.length) + 1} / ${data.photos.length}`
                  : "0 FOTOĞRAF"}
              </span>
            </div>

            {currentPhoto?.imageUrl ? (
              <div className="flex flex-col justify-center">
                <div className="bg-[#F2EFE9] text-[#141412] p-2.5 xl:p-3 pb-3.5 xl:pb-4">
                  <img
                    src={currentPhoto.imageUrl}
                    alt={currentPhoto.caption}
                    className="w-full max-h-[34vh] xl:max-h-[320px] object-cover"
                  />
                  <div className="mt-2.5 flex items-center justify-between font-mono-code text-xs">
                    <span className="truncate pr-2">{currentPhoto.caption}</span>
                    <span className="opacity-65 shrink-0">— {currentPhoto.authorName}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 flex items-center justify-center text-sm text-[#9A968C] text-center px-6">
                Duvar’a fotoğraf yüklendikçe burada otomatik dönecek.
              </div>
            )}
          </div>

          <div className="club-card p-3.5 xl:p-5 space-y-3 flex-1">
            <div className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
              <span>PANO NOTLARI &amp; UYARILAR</span>
              <span className="text-[#9A968C]">{data.boardNotes.length} İZ</span>
            </div>
            {data.boardNotes.length === 0 ? (
              <div className="text-xs text-[#9A968C] py-4 text-center">
                Henüz panoya not bırakılmadı — ana sayfadaki mantar panodan yazabilirsin.
              </div>
            ) : (
              <div className="tv-pano-grid max-h-[28vh] xl:max-h-[260px] overflow-y-auto pr-1">
                {data.boardNotes.slice(0, 10).map((n, idx) => {
                  const isFresh = idx < 2;
                  return (
                    <div
                      key={n.id}
                      style={{ opacity: Math.max(0.6, 1 - idx * 0.045) }}
                      className={`bg-[#F2EFE9] text-[#141412] transition-opacity ${
                        isFresh
                          ? "p-3 text-xs font-medium border-l-4 border-[#E52E2D] shadow-md"
                          : "p-2.5 text-[11px] border-l-2 border-black/25"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="break-words">{n.content}</span>
                        {isFresh && (
                          <span className="shrink-0 font-mono-code text-[8px] px-1 py-0.5 bg-[#E52E2D] text-white font-bold">
                            YENİ
                          </span>
                        )}
                      </div>
                      <div className="font-mono-code text-[9px] opacity-65 mt-1">
                        — {n.authorName}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Leaderboard + Live Prediction Odds (Bottom-Right kept open for Canli Masa widget) */}
        <div className="tv-col-right flex flex-col gap-4 xl:gap-5">
          <div className="club-card p-3.5 xl:p-5 space-y-2.5">
            <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
              OYUN LİDERLERİ · KP
            </div>
            {data.leaderboard.map((u, idx) => (
              <div
                key={u.id}
                className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[#ECE9E1]/10"
              >
                <span className="text-[#ECE9E1] truncate">
                  {idx + 1}. {u.name}
                </span>
                <span className="font-mono-code font-bold text-[#ECE9E1] shrink-0">
                  {u.kikiPoints} KP
                </span>
              </div>
            ))}
          </div>

          {data.markets[0] && (
            <div className="club-card p-3.5 xl:p-5 space-y-3">
              <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
                CANLI İDDİA BORSASI
              </div>
              <div className="font-semibold text-sm text-[#ECE9E1]">
                {data.markets[0].question}
              </div>
              <div className="space-y-1.5">
                {data.markets[0].options.map((o) => (
                  <div key={o.id} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="truncate pr-2 text-[#ECE9E1]">{o.label}</span>
                      <span className="font-mono-code text-[#9A968C]">
                        {o.multiplier ? `${o.multiplier}x · ` : ""}
                        {o.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-[#0E0E0D]">
                      <div
                        className="h-full bg-[#E52E2D]"
                        style={{ width: `${o.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <LiveCasinoStage onRoundSettled={load} />
    </div>
  );
}
