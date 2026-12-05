"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check, ChevronDown, ChevronUp, Copy, Pencil } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import {
  calculateUserPricing,
  HOUSE_EXPENSE_NOTE_EN,
  HOUSE_EXPENSE_NOTE_TR,
  isKpPrizeEvent,
  StayTier,
} from "@/lib/pricing2026";
import Avatar from "@/components/Avatar";
import KpGamesInfoTooltip from "@/components/KpGamesInfoTooltip";
import { playCoinTick, playPaperRip, playStampThud } from "@/lib/soundFx";

interface EnrollPayload {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    avatarUrl: string | null;
    bio: string | null;
    instagram: string | null;
    is2025Member: boolean;
  };
  enrollment: {
    id: string;
    completed: boolean;
    stayTierId: string;
    dietaryNotes: string | null;
    plusOneNote: string | null;
    ticketStatus: string;
    vipNumber: number | null;
  } | null;
  selectedEventIds: string[];
  settings: {
    eventTitle: string;
    venueTitle: string;
    baseExpensePrice: number;
    baseExpensePricingMode: string;
    baseExpenseTotalPool: number;
    housePricingMode: string;
    houseFixedPrice: number;
    houseTotalPool: number;
    stayTiersJson: string;
    stayTiers: StayTier[];
    paymentIban: string | null;
    paymentRecipient: string | null;
    paymentNote: string | null;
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
    capacity: number | null;
    isMandatory: boolean;
    joiningCount: number;
  }[];
}

export default function EnrollPage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const { language, t26 } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState("");
  const [data, setData] = useState<EnrollPayload | null>(null);
  const [error, setError] = useState("");
  const [doneModal, setDoneModal] = useState(false);
  const [tearingReceipt, setTearingReceipt] = useState(false);
  const [stampedReceipt, setStampedReceipt] = useState(false);
  const [copiedIban, setCopiedIban] = useState(false);

  const [profileOpen, setProfileOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [bio, setBio] = useState("");
  const [stayTierId, setStayTierId] = useState("overnight");
  const [dietaryNotes, setDietaryNotes] = useState("");
  const [plusOneNote, setPlusOneNote] = useState("");
  const [selectedEventIds, setSelectedEventIds] = useState<string[]>([]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/enroll");
    }
  }, [status, router]);

  const loadEnrollment = async () => {
    try {
      const res = await fetch("/api/2026/enrollment");
      if (!res.ok) throw new Error("Bilgiler yüklenemedi");
      const json: EnrollPayload = await res.json();
      setData(json);
      setName(json.user.name || "");
      setPhone(json.user.phone || "");
      setInstagram(json.user.instagram || "");
      setBio(json.user.bio || "");
      setProfileOpen(!json.user.name?.trim());
      setStayTierId(
        json.enrollment?.stayTierId ||
          json.settings.stayTiers[0]?.id ||
          "overnight"
      );
      const dNote = json.enrollment?.dietaryNotes || "";
      const pNote = json.enrollment?.plusOneNote || "";
      setDietaryNotes(dNote);
      setPlusOneNote(pNote);
      setNotesOpen(Boolean(dNote || pNote));

      const mandatoryIds = json.events
        .filter((e) => e.isMandatory)
        .map((e) => e.id);
      setSelectedEventIds(
        Array.from(new Set([...json.selectedEventIds, ...mandatoryIds]))
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Hata");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.id) {
      loadEnrollment();
    }
  }, [session?.user?.id]);

  const liveBreakdown = useMemo(() => {
    if (!data) return null;
    return calculateUserPricing({
      settings: data.settings,
      events: data.events.map((ev) => ({
        ...ev,
        isActive: true,
        joiningCount: Math.max(1, ev.joiningCount),
      })),
      selectedEventIds,
      stayTierId,
      totalEnrolledCount: Math.max(1, data.events[0]?.joiningCount || 1),
      tierCounts: {},
    });
  }, [data, selectedEventIds, stayTierId]);

  const toggleEvent = (evId: string, isMandatory: boolean, full: boolean) => {
    if (isMandatory) return;
    playCoinTick();
    setSelectedEventIds((prev) => {
      if (prev.includes(evId)) return prev.filter((id) => id !== evId);
      if (full) return prev;
      return [...prev, evId];
    });
  };

  const handleSaveProfileOnly = async () => {
    if (!name.trim()) {
      setError(
        language === "tr"
          ? "Lütfen listede görünecek adını yaz."
          : "Please enter your name."
      );
      return;
    }
    setError("");
    setProfileSavedMsg("");
    setSavingProfile(true);
    try {
      const res = await fetch("/api/2026/enrollment", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stayTierId,
          dietaryNotes,
          plusOneNote,
          selectedEventIds,
          profile: {
            name,
            phone,
            instagram,
            bio,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Bilgiler kaydedilemedi");
      await update({});
      await loadEnrollment();
      setProfileSavedMsg(
        language === "tr" ? "Profil bilgilerin kaydedildi." : "Profile saved."
      );
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Hata");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleConfirmEnrollment = async () => {
    if (!name.trim()) {
      setProfileOpen(true);
      setError(
        language === "tr"
          ? "Lütfen listede görünecek adını yaz."
          : "Please enter your name."
      );
      return;
    }

    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/2026/enrollment", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stayTierId,
          dietaryNotes,
          plusOneNote,
          selectedEventIds,
          complete: true,
          profile: {
            name,
            phone,
            instagram,
            bio,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Tercihler kaydedilemedi");
      await update({});
      await loadEnrollment();
      playPaperRip();
      setTearingReceipt(true);
      setTimeout(() => {
        playStampThud();
        setStampedReceipt(true);
      }, 420);
      setTimeout(() => {
        setDoneModal(true);
      }, 1150);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Hata");
    } finally {
      setSaving(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!data || !liveBreakdown) return null;

  const isTr = language === "tr";
  const alreadyCompleted = Boolean(data.enrollment?.completed);

  return (
    <>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-48 lg:pb-24 space-y-6 overflow-x-hidden">
        {/* Compact Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#ECE9E1]/15">
          <div>
            <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
              <span lang="en">KIKI ’27</span> · 31 ARALIK · {data.settings.venueTitle}
            </div>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] mt-1">
              {alreadyCompleted
                ? isTr
                  ? "Planını güncelle"
                  : "Update your plan"
                : isTr
                ? "Katılım planını seç"
                : "Join the night"}
            </h1>
            <p className="text-xs sm:text-sm text-[#9A968C] mt-1.5">
              {isTr
                ? "Bilgilerini kontrol et, dilersen isteğe bağlı hediye çekilişi veya ödül havuzunu seç ve tek tıkla listeye gir."
                : "Confirm your details, toggle any optional pools you'd like to join, and save your spot in one tap."}
            </p>
          </div>

          <div className="hidden md:flex border border-[#ECE9E1]/25 bg-[#151513] px-5 py-3 items-center gap-3 shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                alreadyCompleted ? "bg-emerald-400" : "bg-[#E52E2D] animate-pulse"
              }`}
            />
            <span className="font-mono-code text-xs uppercase text-[#ECE9E1]">
              {alreadyCompleted
                ? isTr
                  ? "ONAYLANDI ✓ · LİSTEDESİN"
                  : "CONFIRMED ✓ · ON THE LIST"
                : isTr
                ? "30 SN’DE ADINI YAZDIR"
                : "CONFIRM IN 30 SECONDS"}
            </span>
          </div>
        </div>

        {error && (
          <div className="p-3.5 border border-[#E52E2D] bg-[#E52E2D]/10 text-[#f7a8a8] text-sm">
            {error}
          </div>
        )}

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: EXPRESS CONTROLS */}
          <div className="lg:col-span-7 min-w-0 space-y-5">
            {/* 1. COMPACT PROFILE CARD */}
            <div className="club-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={name || data.user.name}
                    avatarUrl={data.user.avatarUrl}
                    size="md"
                    is2025Member={data.user.is2025Member}
                  />
                  <div className="min-w-0">
                    <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
                      01 · {t26("enrollStep1")}
                    </div>
                    <div className="font-display font-bold text-base text-[#ECE9E1] truncate">
                      {name || data.user.email}
                    </div>
                    <div className="font-mono-code text-xs text-[#9A968C] truncate">
                      {phone || data.user.email}
                      {instagram ? ` · @${instagram.replace(/^@/, "")}` : ""}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setProfileOpen((v) => !v)}
                  className="btn-ghost text-xs py-1.5 px-3 shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{profileOpen ? (isTr ? "Gizle" : "Hide") : isTr ? "Düzenle" : "Edit"}</span>
                </button>
              </div>

              {profileOpen && (
                <div className="grid sm:grid-cols-2 gap-3.5 pt-3 border-t border-[#ECE9E1]/10">
                  <div>
                    <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1">
                      {isTr ? "Adın (listede görünecek)" : "Name"}
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input-club text-sm"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1">
                      {isTr ? "Telefon (grup içi iletişim)" : "Phone"}
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+90 555 123 4567"
                      className="input-club text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1">
                      Instagram
                    </label>
                    <input
                      type="text"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder="kullaniciadi"
                      className="input-club text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1">
                      {isTr ? "Kısa not" : "Short note"}
                    </label>
                    <input
                      type="text"
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder={
                        isTr ? "Örn: Gece 11 gibi evdeyim" : "e.g. Bringing film camera"
                      }
                      className="input-club text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
                    {profileSavedMsg ? (
                      <span className="font-mono-code text-xs text-emerald-400">
                        ✓ {profileSavedMsg}
                      </span>
                    ) : (
                      <span className="font-mono-code text-[11px] text-[#9A968C]">
                        {isTr
                          ? "Aşağıya geçmeden profilini hemen kaydedebilirsin."
                          : "Save profile details right here before continuing."}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveProfileOnly}
                      disabled={savingProfile}
                      className="btn-chrome text-xs py-2 px-4 shrink-0"
                    >
                      {savingProfile
                        ? isTr
                          ? "Kaydediliyor..."
                          : "Saving..."
                        : isTr
                        ? "Bilgileri Kaydet"
                        : "Save Profile"}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. NEW YEAR'S HOUSE HOSPITALITY CARD (ZERO FEE / NO SPLIT TALK) */}
            <div className="club-card p-5 space-y-3">
              <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
                02 · {isTr ? "YILBAŞI EVİ · GÖLBAŞI" : "NEW YEAR’S HOUSE · GÖLBAŞI"}
              </div>

              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-base text-[#ECE9E1]">
                      {data.settings.venueTitle}
                    </span>
                    <span className="font-mono-code text-[9px] uppercase tracking-widest px-1.5 py-0.5 border border-emerald-400/50 text-emerald-300 bg-emerald-500/10">
                      {isTr ? "DAVETLİSİN ✓" : "INVITED ✓"}
                    </span>
                  </div>
                  <p className="text-xs text-[#9A968C] leading-relaxed">
                    {isTr ? HOUSE_EXPENSE_NOTE_TR : HOUSE_EXPENSE_NOTE_EN}
                  </p>
                </div>
                <div className="text-right shrink-0 font-mono-code">
                  <div className="font-bold text-xs sm:text-sm text-[#ECE9E1]">
                    31.12 · 20:00
                  </div>
                  <div className="text-[10px] text-[#9A968C]">
                    {isTr ? "sabaha kadar" : "till morning"}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. INSTANT TAP-TO-TOGGLE OPTIONAL POOLS & EVENTS */}
            <div className="club-card p-5 space-y-4">
              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#9A968C]">
                  03 · {isTr ? "İSTEĞE BAĞLI SEÇİMLER (HEDİYE & ÖDÜL HAVUZU)" : "OPTIONAL CHOICES (GIFT & PRIZE POOL)"}
                </div>
                <p className="text-xs text-[#9A968C] mt-1 leading-relaxed">
                  {isTr
                    ? "Ev buluşması için herhangi bir ücret yok — aşağıdaki hediye çekilişi ve büyük ödül havuzu tamamen isteğe bağlıdır; dilediğine dokunarak katılabilirsin."
                    : "Joining the house has no fee — the gift exchange and prize pool below are completely optional."}
                </p>
                <div className="mt-2.5 px-3 py-2 border border-[#ECE9E1]/15 bg-[#0E0E0D]/70 font-mono-code text-[11px] text-[#9A968C]">
                  {isTr
                    ? "✦ Etkinlikler henüz netleşmediği için yeni etkinlikler belli oldukça buraya eklenecektir."
                    : "✦ New events will be added here as soon as the night lineup is finalized."}
                </div>
              </div>

              <div className="space-y-2">
                {data.events.map((ev) => {
                  const selected =
                    ev.isMandatory || selectedEventIds.includes(ev.id);
                  const isFull =
                    Boolean(ev.capacity) &&
                    ev.joiningCount >= (ev.capacity || 0) &&
                    !selected;

                  return (
                    <div
                      key={ev.id}
                      role="button"
                      tabIndex={isFull ? -1 : 0}
                      aria-pressed={selected}
                      aria-disabled={isFull || undefined}
                      onClick={() => toggleEvent(ev.id, ev.isMandatory, isFull)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          toggleEvent(ev.id, ev.isMandatory, isFull);
                        }
                      }}
                      className={`w-full text-left p-3.5 min-h-[68px] border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${
                        selected
                          ? "border-[#E52E2D]/70 bg-[#1C1C19]"
                          : isFull
                          ? "border-[#ECE9E1]/10 opacity-45 cursor-not-allowed"
                          : "border-[#ECE9E1]/15 bg-[#0E0E0D]/70 hover:border-[#ECE9E1]/35"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 w-5 h-5 border flex items-center justify-center shrink-0 transition ${
                            selected
                              ? "bg-[#E52E2D] border-[#E52E2D] text-white"
                              : "border-[#9A968C]"
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </span>
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base leading-none">
                              {ev.icon || "✦"}
                            </span>
                            <span className="font-display font-bold text-sm sm:text-base text-[#ECE9E1]">
                              {ev.title}
                            </span>
                            {ev.isMandatory && (
                              <span className="font-mono-code text-[9px] uppercase px-1.5 py-0.5 bg-[#E52E2D]/15 text-[#E52E2D] border border-[#E52E2D]/40">
                                {t26("mandatoryBadge")}
                              </span>
                            )}
                            {isKpPrizeEvent(ev) && (
                              <KpGamesInfoTooltip language={language} />
                            )}
                          </div>
                          {ev.description && (
                            <p className="text-xs text-[#9A968C] leading-relaxed">
                              {ev.description}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pl-8 sm:pl-0 shrink-0 font-mono-code">
                        <span className="text-[11px] text-[#9A968C]">
                          {ev.joiningCount}
                          {ev.capacity ? `/${ev.capacity}` : ""} kişi
                        </span>
                        <span
                          className={`text-xs sm:text-sm font-bold px-2 py-0.5 border ${
                            selected
                              ? "border-[#ECE9E1]/30 text-[#ECE9E1]"
                              : "border-[#ECE9E1]/10 text-[#9A968C]"
                          }`}
                        >
                          {ev.pricingMode === "FREE"
                            ? t26("freeBadge")
                            : ev.pricingMode === "TBA"
                            ? t26("tbaBadge")
                            : ev.pricingMode === "SPLIT"
                            ? ev.price > 0
                              ? `~${Math.ceil(
                                  ev.price / Math.max(1, ev.joiningCount)
                                ).toLocaleString()} ₺`
                              : t26("tbaBadge")
                            : `${ev.price.toLocaleString()} ₺`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 4. COLLAPSIBLE OPTIONAL NOTES */}
            <div className="club-card p-4 sm:p-5">
              <button
                type="button"
                onClick={() => setNotesOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
              >
                <span>
                  {isTr
                    ? "+ Alerji, yemek veya geliş saati notu ekle (isteğe bağlı)"
                    : "+ Add dietary or arrival note (optional)"}
                </span>
                {notesOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {notesOpen && (
                <div className="grid sm:grid-cols-2 gap-3.5 pt-4 mt-3 border-t border-[#ECE9E1]/10">
                  <div>
                    <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1">
                      {isTr ? "Alerji / yemek notu" : "Dietary note"}
                    </label>
                    <input
                      type="text"
                      value={dietaryNotes}
                      onChange={(e) => setDietaryNotes(e.target.value)}
                      placeholder="Vejetaryen, fındık alerjisi..."
                      className="input-club text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1">
                      {isTr ? "Tahmini geliş saati" : "Estimated arrival"}
                    </label>
                    <input
                      type="text"
                      value={plusOneNote}
                      onChange={(e) => setPlusOneNote(e.target.value)}
                      placeholder="21:00 gibi geliyorum..."
                      className="input-club text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: STICKY RECEIPT & CONFIRMATION */}
          <div className="lg:col-span-5 min-w-0 lg:sticky lg:top-20 space-y-4">
            <div
              className={`paper-receipt w-full p-6 font-mono-code relative overflow-hidden ${
                tearingReceipt ? "receipt-tearing" : ""
              }`}
            >
              {stampedReceipt && (
                <div className="stamp-slam absolute top-8 right-5 z-20 px-4 py-2 border-4 border-double border-[#E52E2D] text-[#E52E2D] font-mono-code font-bold text-sm uppercase tracking-widest bg-[#F2EFE9]/90 pointer-events-none">
                  LİSTEDESİN · <span lang="en">KIKI ’27</span>
                </div>
              )}

              <div className="flex items-center justify-between pb-3 mb-4 border-b border-dashed border-black/30">
                <div>
                  <div className="font-bold text-sm">
                    {isTr ? "KIKI ’27 · KATILIM ÖZETİ" : "KIKI ’27 · YOUR PLAN"}
                  </div>
                  <div className="text-[11px] text-black/60">
                    KATILIMCI: {name || data.user.name}
                  </div>
                </div>
                <span className="px-2 py-0.5 border border-[#E52E2D] text-[#E52E2D] text-[10px] font-bold">
                  31 ARALIK
                </span>
              </div>

              <div className="space-y-2 text-xs sm:text-sm">
                <div className="flex justify-between gap-2">
                  <span>{isTr ? "Yılbaşı Evi · Gölbaşı" : "New Year’s House · Gölbaşı"}</span>
                  <span className="font-semibold text-emerald-800 shrink-0">
                    {isTr ? "Dahil ✓" : "Included ✓"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>{isTr ? "Kapı & Konaklama" : "Doors & Stay"}</span>
                  <span className="font-semibold shrink-0">
                    {isTr ? "20:00 → Sabaha kadar" : "20:00 → Morning"}
                  </span>
                </div>

                <div className="pt-2.5 mt-2.5 border-t border-dashed border-black/25 space-y-1.5">
                  <div className="text-[11px] text-black/60 uppercase">
                    {isTr
                      ? `İsteğe bağlı seçimler (${liveBreakdown.events.length})`
                      : `Optional selections (${liveBreakdown.events.length})`}
                  </div>
                  {liveBreakdown.events.length === 0 ? (
                    <div className="text-xs text-black/60">
                      {isTr
                        ? "Henüz ek seçim işaretlenmedi (ev buluşması ve tüm oyunlar dahil)."
                        : "No optional pools selected (house & games included)."}
                    </div>
                  ) : (
                    liveBreakdown.events.map((ev) => (
                      <div key={ev.eventId} className="flex justify-between text-xs gap-2">
                        <span className="truncate">+ {ev.title}</span>
                        <span className="shrink-0">
                          {ev.amount === 0
                            ? t26("freeBadge")
                            : `${ev.amount.toLocaleString()} ₺`}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                {liveBreakdown.eventsSubtotal > 0 && (
                  <div className="pt-3 mt-3 border-t-2 border-black flex items-baseline justify-between gap-2">
                    <span className="font-bold text-xs uppercase">
                      {isTr ? "SEÇİLİ HAVUZ TOPLAMI" : "OPTIONAL POOLS"}
                    </span>
                    <span className="text-lg font-bold tabular-nums text-right">
                      {liveBreakdown.eventsSubtotal.toLocaleString()} ₺
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="club-card p-5 space-y-4">
              <p className="text-xs text-[#9A968C] leading-relaxed">
                {isTr
                  ? "Katılımını onayladığında anında listeye eklenirsin; kapı QR kodun ve Gölbaşı ev konumu Katılım Kartım ekranında açılır."
                  : "Confirming adds you straight to the list and unlocks your QR pass and the Gölbaşı house location."}
              </p>

              {liveBreakdown.eventsSubtotal > 0 && data.settings.paymentIban && (
                <div className="p-3 border border-[#ECE9E1]/15 bg-[#0E0E0D] space-y-1.5">
                  <div className="font-mono-code text-[10px] text-[#9A968C] uppercase">
                    {isTr ? "İSTEĞE BAĞLI HAVUZ İÇİN IBAN" : "IBAN FOR OPTIONAL POOLS"}
                  </div>
                  {data.settings.paymentRecipient && (
                    <div className="text-xs font-semibold text-[#ECE9E1]">
                      {data.settings.paymentRecipient}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <code className="text-xs font-mono-code text-[#ECE9E1] break-all">
                      {data.settings.paymentIban}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          data.settings.paymentIban || ""
                        );
                        setCopiedIban(true);
                        setTimeout(() => setCopiedIban(false), 2000);
                      }}
                      className="p-1.5 border border-[#ECE9E1]/20 text-[#ECE9E1] shrink-0 cursor-pointer"
                    >
                      {copiedIban ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={handleConfirmEnrollment}
                disabled={saving}
                className="btn-neon w-full py-3.5 text-sm"
              >
                {saving
                  ? isTr
                    ? "Kaydediliyor..."
                    : "Saving..."
                  : alreadyCompleted
                  ? isTr
                    ? "Tercihleri Güncelle"
                    : "Save Changes"
                  : isTr
                  ? "Katılımımı Onayla"
                  : "Confirm Spot"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE STICKY EXPRESS CONFIRM BAR */}
      <div className="lg:hidden fixed bottom-[calc(3.5rem+env(safe-area-inset-bottom))] inset-x-0 z-30 bg-[var(--bg-ink)]/95 backdrop-blur-md border-t border-[#ECE9E1]/20 px-3 py-2.5 flex items-center justify-between gap-2 max-w-full overflow-hidden">
        <div className="min-w-0">
          <div className="font-mono-code text-[10px] uppercase text-[#9A968C] truncate">
            {data.settings.venueTitle}
          </div>
          <div className="font-mono-code font-semibold text-xs sm:text-sm text-[#ECE9E1] truncate">
            {liveBreakdown.eventsSubtotal > 0
              ? isTr
                ? `Seçili havuz: ${liveBreakdown.eventsSubtotal.toLocaleString()} ₺`
                : `Optional: ${liveBreakdown.eventsSubtotal.toLocaleString()} ₺`
              : isTr
              ? "31 Aralık · Hep beraber"
              : "Dec 31 · Together"}
          </div>
        </div>
        <button
          type="button"
          onClick={handleConfirmEnrollment}
          disabled={saving}
          className="btn-neon px-3.5 sm:px-5 py-2.5 text-xs shrink-0 max-w-[60vw] truncate"
        >
          <span>
            {saving
              ? isTr
                ? "Kaydediliyor..."
                : "Saving..."
              : alreadyCompleted
              ? isTr
                ? "Güncelle →"
                : "Update →"
              : isTr
              ? "Katılımımı Onayla →"
              : "Confirm →"}
          </span>
        </button>
      </div>

      {doneModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="club-card max-w-md w-full p-8 text-center space-y-5">
            <div className="font-mono-code text-xs uppercase text-[#E52E2D]">
              ONAYLANDI ✓
            </div>
            <h2 className="font-serif-editorial italic text-4xl text-[#ECE9E1]">
              {isTr ? "Listedesin." : "You’re on the list."}
            </h2>
            <p className="text-sm text-[#9A968C]">
              {isTr
                ? "Katılım kartın, kapı QR kodun ve Gölbaşı ev konumu hazır. 31 Aralık akşamı görüşmek üzere!"
                : "Your card, QR pass, and Gölbaşı house location are ready. See you on Dec 31!"}
            </p>
            <div className="flex flex-col gap-2.5">
              <Link href="/ticket" className="btn-chrome w-full text-sm">
                {isTr ? "Katılım kartıma git" : "View my card"}
              </Link>
              <Link href="/social" className="btn-ghost w-full text-sm">
                {isTr ? "Duvara göz at" : "Go to the Wall"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
