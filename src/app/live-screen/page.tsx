"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Maximize2,
  MessageSquare,
  Minimize2,
  Repeat,
} from "lucide-react";
import Countdown2026 from "@/components/Countdown2026";
import LiveCasinoStage from "@/components/LiveCasinoStage";
import EventCalloutBanner from "@/components/EventCalloutBanner";
import FlashMissionBanner from "@/components/FlashMissionBanner";
import { formatEventCalloutState } from "@/lib/eventCallout";
import { FlashMissionData } from "@/lib/flashMission";
import { mergeLiveMessages, WallMessageInput } from "@/lib/liveScreenFeed";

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
    createdAt?: string;
  }[];
  wallMessages?: WallMessageInput[];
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
  const [photoMode, setPhotoMode] = useState<"latest" | "cycle">("latest");
  const [freshPhotoId, setFreshPhotoId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [clock, setClock] = useState("");
  const [isFs, setIsFs] = useState(false);
  const [tvScale, setTvScale] = useState<0.9 | 1 | 1.1>(1);
  const lastNewestPhotoIdRef = useRef<string | null>(null);
  const freshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      const json: LiveScreenPayload = await res.json();
      setData(json);
      setNowMs(Date.now());
      setError(false);

      const newestId = json.photos?.[0]?.id || null;
      if (newestId) {
        if (
          lastNewestPhotoIdRef.current !== null &&
          newestId !== lastNewestPhotoIdRef.current
        ) {
          setPhotoIdx(0);
          setFreshPhotoId(newestId);
          if (freshTimerRef.current) clearTimeout(freshTimerRef.current);
          freshTimerRef.current = setTimeout(() => setFreshPhotoId(null), 8500);
        }
        lastNewestPhotoIdRef.current = newestId;
      }
    } catch {
      setError(true);
    }
  };

  useEffect(() => {
    load();
    const poll = setInterval(load, 10000);
    return () => {
      clearInterval(poll);
      if (freshTimerRef.current) clearTimeout(freshTimerRef.current);
    };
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
    if (photoMode !== "cycle" || !data?.photos?.length || data.photos.length <= 1) {
      return;
    }
    const t = setInterval(
      () => setPhotoIdx((i) => (i + 1) % data.photos.length),
      7000
    );
    return () => clearInterval(t);
  }, [photoMode, data?.photos?.length]);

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

  const photos = data.photos || [];
  const safePhotoIdx = photos.length > 0 ? photoIdx % photos.length : 0;
  const currentPhoto = photos.length > 0 ? photos[safePhotoIdx] : null;
  const recentStack = photos
    .map((photo, idx) => ({ photo, idx }))
    .filter((item) => item.idx !== safePhotoIdx)
    .slice(0, 4);

  const mergedMessages = mergeLiveMessages(
    data.wallMessages || [],
    data.boardNotes || [],
    nowMs
  );
  const spotlightAlert =
    mergedMessages[0] &&
    mergedMessages[0].source === "wall" &&
    (mergedMessages[0].isUrgent || mergedMessages[0].isRecent)
      ? mergedMessages[0]
      : null;
  const gridMessages = spotlightAlert
    ? mergedMessages.slice(1, 9)
    : mergedMessages.slice(0, 10);

  const formatMsgClock = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  };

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

        {/* Center: Live Zero-Crop Photo Spotlight + Cascading Stack & Wall Messages/Alerts */}
        <div className="tv-col-center flex flex-col gap-4 xl:gap-5">
          <div className="club-card p-3.5 xl:p-5 flex flex-col justify-between">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C] mb-3">
              <span>DUVARDAN CANLI KARELER</span>
              <div className="flex items-center gap-2">
                {photos.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = photoMode === "latest" ? "cycle" : "latest";
                      setPhotoMode(next);
                      if (next === "latest") setPhotoIdx(0);
                    }}
                    className={`px-2 py-0.5 border flex items-center gap-1 cursor-pointer transition ${
                      photoMode === "latest"
                        ? "border-[#E52E2D]/60 text-[#ECE9E1] bg-[#E52E2D]/15"
                        : "border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1]"
                    }`}
                    title="En yeni kare önde sabit kalsın veya sırayla dönsün"
                  >
                    <Repeat className="w-2.5 h-2.5" />
                    <span>{photoMode === "latest" ? "EN YENİ ÖNDE" : "OTO DÖNGÜ"}</span>
                  </button>
                )}
                <span>
                  {photos.length > 0
                    ? `${safePhotoIdx + 1} / ${photos.length}`
                    : "0 FOTOĞRAF"}
                </span>
              </div>
            </div>

            {currentPhoto?.imageUrl ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-stretch">
                {/* Main Hero Spotlight (Zero-Crop Portrait-Safe Contain + Ambient Blur Fill) */}
                <div
                  className={`${
                    recentStack.length > 0 ? "sm:col-span-8" : "sm:col-span-12"
                  } bg-[#F2EFE9] text-[#141412] p-2 xl:p-2.5 pb-3 flex flex-col justify-between relative shadow-xl`}
                >
                  <div className="relative w-full h-[30vh] xl:h-[320px] bg-[#0B0B0A] overflow-hidden flex items-center justify-center">
                    <img
                      src={currentPhoto.imageUrl}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 w-full h-full object-cover scale-110 blur-2xl opacity-40"
                    />
                    <img
                      src={currentPhoto.imageUrl}
                      alt={currentPhoto.caption}
                      className="relative z-10 max-w-full max-h-full w-auto h-auto object-contain shadow-2xl"
                    />
                    {(currentPhoto.id === freshPhotoId || safePhotoIdx === 0) && (
                      <span
                        className={`absolute top-2 left-2 z-20 px-1.5 py-0.5 font-mono-code text-[9px] font-bold uppercase tracking-wider ${
                          currentPhoto.id === freshPhotoId
                            ? "bg-[#E52E2D] text-white animate-pulse"
                            : "bg-black/75 text-[#F2EFE9] border border-white/25"
                        }`}
                      >
                        {currentPhoto.id === freshPhotoId ? "YENİ KARE" : "SON KARE"}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-between font-mono-code text-xs gap-2">
                    <span className="truncate font-medium">{currentPhoto.caption}</span>
                    <span className="opacity-70 shrink-0">— {currentPhoto.authorName}</span>
                  </div>
                </div>

                {/* Cascading Stack of Recent Previous Photos (Zero-Crop Thumbnails) */}
                {recentStack.length > 0 && (
                  <div className="sm:col-span-4 grid grid-cols-2 sm:flex sm:flex-col gap-2">
                    {recentStack.map(({ photo, idx }, stackPos) => (
                      <button
                        key={photo.id}
                        type="button"
                        onClick={() => {
                          setPhotoIdx(idx);
                          setPhotoMode("latest");
                        }}
                        style={{ opacity: Math.max(0.65, 0.96 - stackPos * 0.1) }}
                        className="bg-[#F2EFE9]/95 text-[#141412] p-1.5 text-left hover:opacity-100 hover:ring-2 hover:ring-[#E52E2D] transition cursor-pointer flex flex-col justify-between"
                      >
                        <div className="relative w-full h-[58px] xl:h-[64px] bg-[#0B0B0A] overflow-hidden flex items-center justify-center">
                          {photo.imageUrl && (
                            <>
                              <img
                                src={photo.imageUrl}
                                alt=""
                                aria-hidden="true"
                                className="absolute inset-0 w-full h-full object-cover scale-110 blur-lg opacity-35"
                              />
                              <img
                                src={photo.imageUrl}
                                alt={photo.caption}
                                className="relative z-10 max-w-full max-h-full w-auto h-auto object-contain"
                              />
                            </>
                          )}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-1 font-mono-code text-[9px] text-black/75">
                          <span className="truncate">{photo.authorName.split(" ")[0]}</span>
                          <span className="shrink-0 opacity-60">#{idx + 1}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-12 flex items-center justify-center text-sm text-[#9A968C] text-center px-6">
                Duvar’a fotoğraf yüklendikçe en yeni kare tam boy burada öne çıkacak.
              </div>
            )}
          </div>

          <div className="club-card p-3.5 xl:p-5 space-y-3 flex-1">
            <div className="flex items-center justify-between font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
              <span>DUVAR MESAJLARI &amp; CANLI UYARILAR</span>
              <span className="text-[#9A968C]">{mergedMessages.length} MESAJ</span>
            </div>

            {spotlightAlert && (
              <div
                className={`p-3 xl:p-3.5 border-2 flex items-start justify-between gap-3 ${
                  spotlightAlert.isUrgent
                    ? "border-[#FACC15] bg-[#241B07] text-[#FEF9C3]"
                    : "border-[#E52E2D]/80 bg-[#221012] text-[#ECE9E1]"
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  {spotlightAlert.isUrgent ? (
                    <AlertTriangle className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5 animate-pulse" />
                  ) : (
                    <MessageSquare className="w-4 h-4 text-[#E52E2D] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span
                        className={`font-mono-code text-[9px] px-1.5 py-0.5 font-bold uppercase ${
                          spotlightAlert.isUrgent
                            ? "bg-[#FACC15] text-[#0E0E0D]"
                            : "bg-[#E52E2D] text-white"
                        }`}
                      >
                        {spotlightAlert.isUrgent ? "CANLI UYARI" : "DUVARDAN YENİ"}
                      </span>
                      <span className="font-mono-code text-[10px] opacity-80">
                        {spotlightAlert.authorName} · {formatMsgClock(spotlightAlert.createdAt)}
                      </span>
                    </div>
                    <div className="text-sm xl:text-base font-semibold leading-snug break-words">
                      {spotlightAlert.content}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {mergedMessages.length === 0 ? (
              <div className="text-xs text-[#9A968C] py-4 text-center">
                Henüz mesaj yok — Duvar’a veya ana sayfa panosuna yazılan mesajlar burada canlı çıkar.
              </div>
            ) : (
              <div className="tv-pano-grid max-h-[25vh] xl:max-h-[245px] overflow-y-auto pr-1">
                {gridMessages.map((m, idx) => {
                  const isFresh = m.isRecent || idx === 0;
                  return (
                    <div
                      key={m.id}
                      style={{ opacity: Math.max(0.68, 1 - idx * 0.04) }}
                      className={`bg-[#F2EFE9] text-[#141412] transition-opacity ${
                        m.isUrgent
                          ? "p-2.5 text-xs font-semibold border-l-4 border-[#F59E0B] shadow-md"
                          : isFresh
                          ? "p-2.5 text-xs font-medium border-l-4 border-[#E52E2D] shadow-md"
                          : "p-2.5 text-[11px] border-l-2 border-black/25"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="break-words">{m.content}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`font-mono-code text-[8px] px-1 py-0.5 uppercase font-bold ${
                              m.source === "wall"
                                ? "bg-black/15 text-[#141412]"
                                : "border border-black/25 text-black/65"
                            }`}
                          >
                            {m.source === "wall" ? "DUVAR" : "PANO"}
                          </span>
                          {m.isUrgent && (
                            <span className="font-mono-code text-[8px] px-1 py-0.5 bg-[#F59E0B] text-black font-bold">
                              UYARI
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="font-mono-code text-[9px] opacity-65 mt-1 flex items-center justify-between gap-1">
                        <span>— {m.authorName}</span>
                        <span>{formatMsgClock(m.createdAt)}</span>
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
