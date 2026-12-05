"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { ArrowRight, ArrowUpRight, CheckCircle2, MapPin, Monitor, Music2, Sparkles, Trophy, Users } from "lucide-react";
import Countdown2026 from "@/components/Countdown2026";
import BulletinBoard from "@/components/BulletinBoard";
import EventCalloutBanner from "@/components/EventCalloutBanner";
import Avatar from "@/components/Avatar";
import { useLanguage } from "@/components/LanguageProvider";
import { EventCalloutInput, formatEventCalloutState } from "@/lib/eventCallout";

interface OverviewData {
  settings: {
    eventTitle: string;
    eventDate: string;
    venueTitle: string;
    venueTeaser: string | null;
    baseExpensePrice: number;
    baseExpensePricingMode: string;
    housePricingMode: string;
    houseFixedPrice: number;
    partyNightMode?: boolean;
    calledEventId?: string | null;
    calledEventTitle?: string | null;
    calledEventIcon?: string | null;
    calledEventNote?: string | null;
    calledEventStartsAt?: string | null;
    stayTiers: {
      id: string;
      name: string;
      nameTr: string;
      description: string;
      descriptionTr: string;
      pricingMode: string;
      price: number;
    }[];
  };
  events: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    icon: string;
    startTime: string | null;
    endTime: string | null;
    pricingMode: string;
    price: number;
    isMandatory: boolean;
    joiningCount: number;
  }[];
  enrolledCount: number;
  totalUsers: number;
  attendeePreviews?: {
    id: string;
    name: string;
    avatarUrl: string | null;
  }[];
  recentPhotos: {
    id: string;
    content: string;
    imageUrl: string | null;
    polaroidCaption: string | null;
    author: { id: string; name: string };
  }[];
}

export default function LandingPage() {
  const { data: session } = useSession();
  const { language, t26 } = useLanguage();
  const [data, setData] = useState<OverviewData | null>(null);
  const [liveCallout, setLiveCallout] = useState<EventCalloutInput | null>(null);

  useEffect(() => {
    fetch("/api/2026/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: OverviewData | null) => {
        if (d) {
          setData(d);
          setLiveCallout({
            calledEventId: d.settings.calledEventId,
            calledEventTitle: d.settings.calledEventTitle,
            calledEventIcon: d.settings.calledEventIcon,
            calledEventNote: d.settings.calledEventNote,
            calledEventStartsAt: d.settings.calledEventStartsAt,
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const pollCallout = () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      fetch("/api/2026/live", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setLiveCallout({
              calledEventId: d.calledEventId,
              calledEventTitle: d.calledEventTitle,
              calledEventIcon: d.calledEventIcon,
              calledEventNote: d.calledEventNote,
              calledEventStartsAt: d.calledEventStartsAt,
            });
          }
        })
        .catch(() => {});
    };
    const onVis = () => {
      if (document.visibilityState === "visible") pollCallout();
    };
    const t = setInterval(pollCallout, 15000);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const settings = data?.settings;
  const events = data?.events || [];
  const calloutState = formatEventCalloutState(liveCallout);
  const attendeePreviews = data?.attendeePreviews || [];

  return (
    <div className="relative">
      {/* ISSUE METADATA BAR */}
      <div className="border-b border-[#ECE9E1]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-code tracking-wider text-[#9A968C]">
          <span>{t26("heroBadge")}</span>
          <div className="flex items-center gap-4">
            {data && (
              <span className="text-[#ECE9E1]">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#E52E2D] mr-1.5 align-middle" />
                {data.enrolledCount} {t26("guestsIn")}
              </span>
            )}
            <Link
              href="/live-screen"
              className="hover:text-[#ECE9E1] flex items-center gap-1"
            >
              <Monitor className="w-3 h-3 text-[#E52E2D]" />
              {language === "tr" ? "parti ekranı" : "live screen"}
            </Link>
            <Link
              href="/2025"
              className="hover:text-[#ECE9E1] underline underline-offset-4"
            >
              {language === "tr" ? "geçen sene (2026)" : "2026 archive"}
            </Link>
          </div>
        </div>
      </div>

      {/* ADMIN LIVE EVENT CALLOUT WITH COUNTDOWN */}
      <EventCalloutBanner
        callout={liveCallout}
        variant="hero"
        language={language}
      />

      {/* PARTY NIGHT MODE QUICK LAUNCH BANNER */}
      {settings?.partyNightMode && (
        <div className="border-b border-[#E52E2D] bg-[#181212] px-4 py-3">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-code text-xs text-[#ECE9E1]">
              GECE BAŞLADI — Salondaki TV veya projektör için canlı parti takip ekranı açık.
            </span>
            <Link href="/live-screen" className="btn-neon text-xs py-1.5 px-4">
              <Monitor className="w-3.5 h-3.5" />
              Canlı Parti Ekranını Aç
            </Link>
          </div>
        </div>
      )}

      {/* ASYMMETRIC EDITORIAL POSTER HERO */}
      <section className="border-b border-[#ECE9E1]/15">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-12">
            <div className="lg:col-span-8 py-12 sm:py-16 lg:pr-10">
              <div className="font-mono-code text-xs text-[#E52E2D] tracking-widest uppercase mb-5">
                {language === "tr" ? "2. yıl · kiki yılbaşı gecesi" : "edition 02 · new year’s eve"}
              </div>

              <h1 className="leading-[0.96] tracking-tight mb-7">
                {language === "tr" ? (
                  <>
                    <span className="block font-display font-bold text-5xl sm:text-7xl text-[#ECE9E1]">
                      Bu yılbaşı
                    </span>
                    <span className="block font-serif-editorial italic text-6xl sm:text-8xl text-[#ECE9E1] mt-1">
                      yine hep beraber.
                    </span>
                  </>
                ) : (
                  <>
                    <span className="block font-display font-bold text-5xl sm:text-7xl text-[#ECE9E1]">
                      One last night
                    </span>
                    <span className="block font-serif-editorial italic text-6xl sm:text-8xl text-[#ECE9E1] mt-1">
                      before twenty-seven.
                    </span>
                  </>
                )}
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-[#9A968C] leading-relaxed mb-9">
                {t26("heroSubhead")}
              </p>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                <Link
                  href={session ? "/enroll" : "/login?next=/enroll"}
                  className="btn-chrome px-7 py-3.5 text-sm w-full sm:w-auto justify-center"
                >
                  <span>{t26("completeEnrollmentCta")}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href={session ? "/games" : "/login?next=/games"}
                  className="btn-neon px-6 py-3.5 text-sm w-full sm:w-auto justify-center"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{language === "tr" ? "Oyunlar & İddia Borsası" : "Games & Odds"}</span>
                </Link>

                <Link
                  href={session ? "/fortune" : "/login?next=/fortune"}
                  className="px-5 py-3.5 text-sm border border-[#FACC15]/55 bg-[#FACC15]/12 hover:bg-[#FACC15]/20 text-[#FEF08A] font-semibold flex items-center justify-center gap-2 transition w-full sm:w-auto"
                >
                  <Sparkles className="w-4 h-4 text-[#FACC15]" />
                  <span>
                    {language === "tr"
                      ? "2027 Yeni Yıl Mesajımı Gör"
                      : "See My 2027 Message"}
                  </span>
                </Link>

                <Link
                  href="/2025"
                  className="btn-ghost px-5 py-3.5 text-sm w-full sm:w-auto justify-center"
                >
                  <span>’26 Arşivi</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>

              {attendeePreviews.length > 0 && (
                <Link
                  href={session ? "/social?tab=guests" : "/login?next=/social%3Ftab%3Dguests"}
                  className="mt-6 inline-flex items-center gap-3 p-2.5 pr-4 border border-[#ECE9E1]/15 bg-[#151513]/80 hover:border-[#ECE9E1]/40 transition group"
                >
                  <div className="flex -space-x-2">
                    {attendeePreviews.slice(0, 6).map((g) => (
                      <div
                        key={g.id}
                        className="ring-2 ring-[#0E0E0D] rounded-full"
                        title={g.name}
                      >
                        <Avatar name={g.name} avatarUrl={g.avatarUrl} size="xs" />
                      </div>
                    ))}
                  </div>
                  <div className="text-xs">
                    <span className="text-[#ECE9E1] font-semibold">
                      {attendeePreviews
                        .slice(0, 3)
                        .map((g) => g.name.split(" ")[0])
                        .join(", ")}
                    </span>{" "}
                    <span className="text-[#9A968C]">
                      {language === "tr"
                        ? "ve listedeki arkadaşları gör →"
                        : "& see everyone who's in →"}
                    </span>
                  </div>
                </Link>
              )}

              {session && (
                <div className="mt-6 flex flex-wrap items-center gap-5 text-xs font-mono-code text-[#9A968C]">
                  <Link href="/dashboard" className="hover:text-[#ECE9E1] underline underline-offset-4">
                    {language === "tr" ? "özete git" : "member home"}
                  </Link>
                  <Link href="/social" className="hover:text-[#ECE9E1] underline underline-offset-4">
                    {t26("navSocial").toLowerCase()}
                  </Link>
                  <Link href="/lineup" className="hover:text-[#ECE9E1] underline underline-offset-4">
                    {t26("navLineup").toLowerCase()}
                  </Link>
                  <Link href="/ticket" className="hover:text-[#ECE9E1] underline underline-offset-4">
                    {t26("navVipPass").toLowerCase()}
                  </Link>
                </div>
              )}
            </div>

            <div className="lg:col-span-4 lg:border-l border-t lg:border-t-0 border-[#ECE9E1]/15 py-10 lg:pl-8 flex flex-col justify-between gap-8">
              <div>
                <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C] mb-3">
                  {language === "tr" ? "Geri sayım" : "Countdown"}
                </div>
                <Countdown2026
                  targetDate={settings?.eventDate || "2026-12-31T20:00:00+03:00"}
                  compact
                />
              </div>

              <div className="space-y-4 text-sm border-t border-[#ECE9E1]/15 pt-6">
                <div>
                  <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
                    {language === "tr" ? "Ev" : "House"}
                  </div>
                  <div className="font-semibold text-[#ECE9E1] mt-0.5 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#E52E2D]" />
                    {settings?.venueTitle || "Yılbaşı Evi · Ankara"}
                  </div>
                  <p className="text-xs text-[#9A968C] mt-1 leading-relaxed">
                    {settings?.venueTeaser ||
                      "İki katlı ev, sağlam ses sistemi, sabah kahvaltısına kadar süre sınırı yok."}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#ECE9E1]/10 flex items-center justify-between text-xs font-mono-code">
                  <span className="text-[#9A968C]">
                    {language === "tr" ? "Kapı açılışı" : "Doors"}
                  </span>
                  <span className="text-[#ECE9E1]">31.12.2026 · 20:00</span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono-code">
                  <span className="text-[#9A968C]">
                    {language === "tr" ? "Sabah kuralı" : "House rule"}
                  </span>
                  <span className="text-[#ECE9E1]">
                    {language === "tr" ? "01:00’de slow yasak" : "no sad songs after 01:00"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SUBTLE FLYER MARQUEE */}
      <div className="border-b border-[#ECE9E1]/15 bg-[#151513] overflow-hidden py-2.5">
        <div className="marquee-track font-mono-code text-[11px] uppercase tracking-[0.25em] text-[#9A968C]">
          {[0, 1].map((idx) => (
            <span key={idx} className="whitespace-nowrap pr-8">
              31 ARALIK → 2027 · ANKARA · YILBAŞI EVİ · DJ İSTEK KABİNİ · GİZLİ GÖREVLER · İDDİA BORSASI · CANLI MASA · SABAH KAHVALTISI ·
            </span>
          ))}
        </div>
      </div>

      {/* PRE-PARTY HYPE: GAMES + PRIZE TEASER */}
      <section className="py-12 px-4 sm:px-6 border-b border-[#ECE9E1]/15 bg-[#121210]">
        <div className="max-w-6xl mx-auto grid md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-7 space-y-2">
            <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
              PARTİ ÖNCESİ BAŞLAYAN REKABET
            </div>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#ECE9E1]">
              {language === "tr"
                ? "İddia Borsası ve Gizli Görevler şimdiden açık."
                : "Predictions & Secret Missions are already live."}
            </h2>
            <p className="text-sm text-[#9A968C] max-w-xl">
              {language === "tr"
                ? "Parti gecesi herkes telefondan uzaklaşıp eğlenecek — asıl rekabet şimdiden başlıyor. 1.000 KP ile tahminlere gir, ısınma görevlerini tamamla, 03:00 lideri büyük ödülü kapsın."
                : "Earn KIKI Points before Dec 31 via warmup missions & predictions. Leader at 03:00 takes the house prize."}
            </p>
          </div>
          <div className="md:col-span-5 flex flex-wrap md:justify-end gap-3">
            <Link
              href={session ? "/games" : "/login?next=/games"}
              className="btn-neon text-xs px-5 py-3"
            >
              Oyunları Aç →
            </Link>
            <Link
              href="/live-screen"
              className="btn-ghost text-xs px-5 py-3"
            >
              <Monitor className="w-3.5 h-3.5" />
              TV / Parti Ekranı
            </Link>
          </div>
        </div>
      </section>

      {/* INTERACTIVE BULLETIN BOARD */}
      <section className="py-14 px-4 sm:px-6 border-b border-[#ECE9E1]/15">
        <div className="max-w-6xl mx-auto">
          <BulletinBoard />
        </div>
      </section>

      {/* RESIDENT ADVISOR STYLE LINEUP INDEX */}
      <section className="py-14 px-4 sm:px-6 border-b border-[#ECE9E1]/15">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C] mb-1">
                {language === "tr" ? "PROGRAM" : "TIMETABLE"}
              </div>
              <h2 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1]">
                {language === "tr" ? "Gecenin akışı" : "What’s happening"}
              </h2>
              <p className="text-xs text-[#9A968C] mt-1.5">
                {language === "tr"
                  ? "Etkinlikler henüz netleşmediği için yeni etkinlikler belli oldukça buraya eklenecektir. Saat saat katı takvim yok — sırası gelince canlı çağrılır."
                  : "New events will be added here as soon as they are finalized. No rigid hourly timetable — activities are called live."}
              </p>
            </div>
            <Link
              href={session ? "/enroll" : "/login?next=/enroll"}
              className="text-xs font-mono-code uppercase tracking-wider text-[#ECE9E1] hover:text-[#E52E2D] underline underline-offset-4"
            >
              {language === "tr" ? "katılacağın kısımları seç →" : "pick your events →"}
            </Link>
          </div>

          <div className="border-t border-[#ECE9E1]/15">
            {events.map((ev, idx) => {
              const isCalled =
                calloutState.active &&
                (calloutState.eventId === ev.id ||
                  calloutState.title?.toLowerCase() === ev.title.toLowerCase());
              return (
              <div
                key={ev.id}
                className={`grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-baseline py-5 border-b border-[#ECE9E1]/15 px-2 transition ${
                  isCalled ? "bg-[#1f1212] border-l-2 border-l-[#E52E2D]" : "hover:bg-[#151513]"
                }`}
              >
                <div className="md:col-span-2 font-mono-code text-xs text-[#9A968C] flex items-center gap-2">
                  <span>{ev.icon || "•"}</span>
                  <span>{String(idx + 1).padStart(2, "0")}</span>
                  {isCalled && (
                    <span className="px-1.5 py-0.5 bg-[#E52E2D] text-white text-[9px] uppercase font-bold animate-pulse">
                      {calloutState.status === "LIVE_NOW" ? "ŞİMDİ" : calloutState.countdownLabel}
                    </span>
                  )}
                </div>

                <div className="md:col-span-6">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-display font-bold text-lg text-[#ECE9E1]">
                      {ev.title}
                    </span>
                    <span lang="en" className="font-mono-code text-[10px] uppercase px-1.5 py-0.5 border border-[#ECE9E1]/20 text-[#9A968C]">
                      {ev.category}
                    </span>
                    {ev.isMandatory && (
                      <span className="font-mono-code text-[10px] uppercase text-[#E52E2D]">
                        {t26("mandatoryBadge")}
                      </span>
                    )}
                  </div>
                  {ev.description && (
                    <p className="text-sm text-[#9A968C] mt-1">
                      {ev.description}
                    </p>
                  )}
                </div>

                <div className="md:col-span-2 font-mono-code text-xs text-[#9A968C]">
                  {ev.joiningCount} {language === "tr" ? "kişi" : "going"}
                </div>

                <div className="md:col-span-2 md:text-right font-mono-code text-sm font-medium text-[#ECE9E1]">
                  {ev.pricingMode === "FREE"
                    ? t26("freeBadge")
                    : ev.pricingMode === "TBA"
                    ? t26("tbaBadge")
                    : ev.price > 0
                    ? `${ev.price.toLocaleString()} ₺`
                    : t26("freeBadge")}
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3-STEP GUEST GUIDE + HOUSE DETAILS CARD */}
      <section className="py-16 px-4 sm:px-6 border-b border-[#ECE9E1]/15">
        <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C]">
              {t26("basePlusHouse")}
            </div>
            <h2 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] leading-tight">
              {t26("transparentPricingTitle")}
            </h2>
            <p className="text-base text-[#9A968C] leading-relaxed max-w-xl">
              {t26("transparentPricingDesc")}
            </p>

            <div className="grid sm:grid-cols-3 gap-5 pt-4 border-t border-[#ECE9E1]/15">
              <div className="space-y-1">
                <div className="font-mono-code text-xs text-[#E52E2D] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>01. {language === "tr" ? "Adını Yazdır" : "Join the List"}</span>
                </div>
                <p className="text-xs text-[#9A968C] leading-relaxed">
                  {language === "tr"
                    ? "Tek tıkla katılımını onayla; ev konumu ve kapı QR kartın hemen açılsın."
                    : "Confirm in one tap to unlock your QR card and the Gölbaşı house location."}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-mono-code text-xs text-[#E52E2D] flex items-center gap-1.5">
                  <Music2 className="w-3.5 h-3.5" />
                  <span>02. {language === "tr" ? "Müzik & Oyunlar" : "Music & Games"}</span>
                </div>
                <p className="text-xs text-[#9A968C] leading-relaxed">
                  {language === "tr"
                    ? "DJ kabinine şarkını bırak, 2027 mesaj zarfını aç ve 1.000 KP ile oyunlara katıl."
                    : "Queue songs for the booth, unseal your 2027 fortune, and play with 1,000 KP."}
                </p>
              </div>
              <div className="space-y-1">
                <div className="font-mono-code text-xs text-[#E52E2D] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>03. {language === "tr" ? "İsteğe Bağlı Seç" : "Optional Pools"}</span>
                </div>
                <p className="text-xs text-[#9A968C] leading-relaxed">
                  {language === "tr"
                    ? "İsteyenler hediye çekilişi (500 ₺) veya ödül havuzuna (200 ₺) seçimle katılır."
                    : "Gift exchange (500 ₺) and KP prize pool (200 ₺) are completely optional."}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex justify-center">
            <div className="paper-receipt w-full max-w-sm p-6 font-mono-code text-xs">
              <div className="flex items-center justify-between border-b border-dashed border-black/25 pb-3 mb-4">
                <span className="font-bold tracking-wider">KIKI ’27 · EV KARTI</span>
                <span className="px-1.5 py-0.5 border border-[#E52E2D] text-[#E52E2D] text-[10px] font-bold">
                  31 ARALIK
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex justify-between gap-2">
                  <span>{language === "tr" ? "Mekan" : "Venue"}</span>
                  <span className="font-semibold text-right">
                    {settings?.venueTitle || "Yılbaşı Evi · Gölbaşı"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{language === "tr" ? "Kapı Açılışı" : "Doors"}</span>
                  <span className="font-semibold">20:00 → Sabah</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{language === "tr" ? "Ev Katılımı" : "House Invite"}</span>
                  <span className="font-semibold text-emerald-800">
                    {language === "tr" ? "Davetli ✓" : "Invited ✓"}
                  </span>
                </div>

                {events.length > 0 && (
                  <div className="border-t border-dashed border-black/25 pt-2.5 mt-2.5 space-y-1.5 text-black/75">
                    <div className="text-[10px] uppercase text-black/55">
                      {language === "tr" ? "İsteğe Bağlı Etkinlikler" : "Optional Choices"}
                    </div>
                    {events.slice(0, 3).map((ev) => (
                      <div key={ev.id} className="flex justify-between gap-2">
                        <span className="truncate pr-2">+ {ev.title}</span>
                        <span className="shrink-0">
                          {ev.price > 0
                            ? `${ev.price.toLocaleString()} ₺ · Seçimli`
                            : t26("freeBadge")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t-2 border-black pt-3 mt-4 flex items-center justify-between gap-2">
                <span className="font-bold">DURUM</span>
                <Link
                  href={session ? "/enroll" : "/login?next=/enroll"}
                  className="font-bold text-[#E52E2D] underline underline-offset-4"
                >
                  {language === "tr" ? "Listeye Adını Yazdır →" : "Count Me In →"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ANALOG CONTACT SHEET STRIP */}
      {data && data.recentPhotos.length > 0 && (
        <section className="py-12 px-4 sm:px-6 border-b border-[#ECE9E1]/15">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <span className="font-mono-code text-xs uppercase tracking-widest text-[#9A968C]">
                {language === "tr" ? "DUVARDAN KARELER" : "FROM THE WALL"}
              </span>
              <Link
                href={session ? "/social" : "/login?next=/social"}
                className="font-mono-code text-xs text-[#ECE9E1] hover:text-[#E52E2D] underline underline-offset-4"
              >
                {language === "tr" ? "duvara git →" : "open the wall →"}
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {data.recentPhotos.map((p, idx) => (
                <div key={p.id} className="bg-[#151513] border border-[#ECE9E1]/15 p-2">
                  <div className="font-mono-code text-[9px] text-[#9A968C] mb-1">
                    0{idx + 1}A · {p.author.name.split(" ")[0]}
                  </div>
                  {p.imageUrl && (
                    <img
                      src={p.imageUrl}
                      alt={p.polaroidCaption || p.author.name}
                      className="w-full h-28 object-cover grayscale-[15%] hover:grayscale-0 transition"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 2025 ARCHIVE COLOPHON */}
      <section className="py-16 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto border border-[#ECE9E1]/15 bg-[#151513] p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C] mb-2">
              {language === "tr" ? "GEÇEN YILIN ARŞİVİ" : "LAST YEAR’S ARCHIVE"}
            </div>
            <h3 className="font-serif-editorial italic text-3xl sm:text-4xl text-[#ECE9E1]">
              {language === "tr"
                ? "2026 yılbaşında neler olmuştu?"
                : "Want to look back at 2026?"}
            </h3>
            <p className="text-sm text-[#9A968C] mt-2 max-w-xl">
              {language === "tr"
                ? "Geçen yılki performans puanları, yorumlar, etkinlikler ve Maça 3’lüsü arşivde duruyor. Geçen seneki hesabınla giriş yapıp Google hesabınla da eşleştirebilirsin."
                : "Last year’s performance scoreboard, comments, and the 3 of Spades illusion are preserved in the 2025 archive. Returning guests can sign right in or link Google."}
            </p>
          </div>
          <Link href="/2025" className="btn-ghost shrink-0 text-sm">
            {t26("visitArchive2025")} →
          </Link>
        </div>
      </section>
    </div>
  );
}
