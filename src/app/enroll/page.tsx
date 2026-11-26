"use client";

import { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Copy } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import Link2025Widget from "@/components/Link2025Widget";
import { calculateUserPricing, StayTier } from "@/lib/pricing2026";
import Avatar from "@/components/Avatar";
import { playPaperRip, playStampThud } from "@/lib/soundFx";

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
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [data, setData] = useState<EnrollPayload | null>(null);
  const [error, setError] = useState("");
  const [doneModal, setDoneModal] = useState(false);
  const [tearingReceipt, setTearingReceipt] = useState(false);
  const [stampedReceipt, setStampedReceipt] = useState(false);
  const [copiedIban, setCopiedIban] = useState(false);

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
      if (!res.ok) throw new Error("Kayıt bilgileri yüklenemedi");
      const json: EnrollPayload = await res.json();
      setData(json);
      setName(json.user.name || "");
      setPhone(json.user.phone || "");
      setInstagram(json.user.instagram || "");
      setBio(json.user.bio || "");
      setStayTierId(
        json.enrollment?.stayTierId ||
          json.settings.stayTiers[0]?.id ||
          "overnight"
      );
      setDietaryNotes(json.enrollment?.dietaryNotes || "");
      setPlusOneNote(json.enrollment?.plusOneNote || "");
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
    setSelectedEventIds((prev) => {
      if (prev.includes(evId)) return prev.filter((id) => id !== evId);
      if (full) return prev;
      return [...prev, evId];
    });
  };

  const handleConfirmEnrollment = async () => {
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
      if (!res.ok) throw new Error(json.error || "Kayıt kaydedilemedi");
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

  const steps = [
    { num: 1 as const, label: t26("enrollStep1") },
    { num: 2 as const, label: t26("enrollStep2") },
    { num: 3 as const, label: t26("enrollStep3") },
    { num: 4 as const, label: t26("enrollStep4") },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-24">
      {/* Header & Sticky Running Tab */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-7 border-b border-[#ECE9E1]/15 mb-8">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · kayıt
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] mt-1">
            {data.enrollment?.completed
              ? language === "tr"
                ? "Tercihlerini güncelle"
                : "Update your plan"
              : t26("completeEnrollmentCta")}
          </h1>
        </div>

        <div className="border border-[#ECE9E1]/25 bg-[#151513] px-5 py-3 flex items-baseline gap-5">
          <span className="font-mono-code text-[11px] uppercase text-[#9A968C]">
            {t26("runningTotal")}
          </span>
          <span className="font-mono-code font-semibold text-2xl text-[#ECE9E1]">
            {liveBreakdown.totalAmount.toLocaleString()} ₺
            {liveBreakdown.hasTba && (
              <span className="text-xs text-[#E52E2D] ml-1.5">+ netleşecek</span>
            )}
          </span>
        </div>
      </div>

      {/* Horizontal Index Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#ECE9E1]/15 divide-x divide-y sm:divide-y-0 divide-[#ECE9E1]/15 mb-8">
        {steps.map((s) => {
          const active = step === s.num;
          const passed = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`p-3.5 text-left transition cursor-pointer ${
                active
                  ? "bg-[#ECE9E1] text-[#0E0E0D]"
                  : passed
                  ? "bg-[#151513] text-[#ECE9E1]"
                  : "bg-[#0E0E0D] text-[#9A968C] hover:text-[#ECE9E1]"
              }`}
            >
              <div className="font-mono-code text-[10px] uppercase opacity-75">
                {s.num}.
              </div>
              <div className="text-xs sm:text-sm font-semibold mt-0.5 truncate">
                {s.label}
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-6 p-3.5 border border-[#E52E2D] bg-[#E52E2D]/10 text-[#f7a8a8] text-sm">
          {error}
        </div>
      )}

      {/* STEP 1 */}
      {step === 1 && (
        <div className="club-card p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-4 pb-5 border-b border-[#ECE9E1]/10">
            <Avatar
              name={name || data.user.name}
              avatarUrl={data.user.avatarUrl}
              size="lg"
              is2025Member={data.user.is2025Member}
            />
            <div>
              <h2 className="font-display font-bold text-xl text-[#ECE9E1]">
                {language === "tr" ? "Bilgilerin" : "Your details"}
              </h2>
              <p className="text-xs font-mono-code text-[#9A968C]">{data.user.email}</p>
            </div>
          </div>

          <Link2025Widget
            is2025Member={data.user.is2025Member}
            onLinked={loadEnrollment}
          />

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                {language === "tr" ? "Adın (listede görünecek)" : "Name"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-club"
                required
              />
            </div>

            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                {language === "tr" ? "Telefon (kapı & acil iletişim)" : "Phone"}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+90 555 123 4567"
                className="input-club"
              />
            </div>

            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                Instagram
              </label>
              <input
                type="text"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                placeholder="kullaniciadi"
                className="input-club"
              />
            </div>

            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                {language === "tr" ? "Kısa not" : "Short bio"}
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder={
                  language === "tr"
                    ? "Örn: Gece 11 gibi evdeyim"
                    : "e.g. Bringing film camera"
                }
                className="input-club"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="button" onClick={() => setStep(2)} className="btn-chrome text-sm">
              <span>{language === "tr" ? "Devam: Ev & konaklama" : "Next: House & stay"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2 */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="club-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D] mb-1">
                {t26("mandatoryBadge")}
              </div>
              <h2 className="font-display font-bold text-xl text-[#ECE9E1]">
                {t26("baseExpensesTitle")}
              </h2>
              <p className="text-sm text-[#9A968C] mt-1">
                {language === "tr"
                  ? "Evdeki ortak market, atıştırmalık, süsleme ve ses sistemi masrafları."
                  : "Shared food, snacks, decor, and sound system essentials."}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono-code font-semibold text-2xl text-[#ECE9E1]">
                {liveBreakdown.baseExpense.isTba
                  ? "Netleşecek"
                  : `${liveBreakdown.baseExpense.amount.toLocaleString()} ₺`}
              </div>
              <div className="font-mono-code text-[10px] text-[#9A968C]">
                {data.settings.baseExpensePricingMode === "SPLIT"
                  ? t26("splitBadge")
                  : t26("fixedBadge")}
              </div>
            </div>
          </div>

          <div className="club-card p-6 sm:p-8 space-y-6">
            <div>
              <div className="font-mono-code text-[11px] uppercase text-[#9A968C] mb-1">
                {data.settings.venueTitle}
              </div>
              <h2 className="font-display font-bold text-2xl text-[#ECE9E1]">
                {t26("housePricingTitle")}
              </h2>
            </div>

            {data.settings.housePricingMode === "TIERED" ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {data.settings.stayTiers.map((tier) => {
                  const active = stayTierId === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setStayTierId(tier.id)}
                      className={`p-5 border text-left transition cursor-pointer ${
                        active
                          ? "border-[#ECE9E1] bg-[#1C1C19]"
                          : "border-[#ECE9E1]/15 bg-[#0E0E0D] hover:border-[#ECE9E1]/35"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="font-display font-bold text-lg text-[#ECE9E1]">
                          {language === "tr" ? tier.nameTr : tier.name}
                        </span>
                        <span
                          className={`w-4 h-4 border flex items-center justify-center ${
                            active
                              ? "bg-[#E52E2D] border-[#E52E2D] text-white"
                              : "border-[#9A968C]"
                          }`}
                        >
                          {active && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                      <p className="text-xs text-[#9A968C] mb-4">
                        {language === "tr" ? tier.descriptionTr : tier.description}
                      </p>
                      <div className="font-mono-code font-semibold text-lg text-[#ECE9E1]">
                        {tier.pricingMode === "SPLIT"
                          ? tier.totalPool > 0
                            ? `${tier.totalPool.toLocaleString()} ₺ havuz`
                            : "Bölüşüm"
                          : `${tier.price.toLocaleString()} ₺`}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-5 border border-[#ECE9E1]/25 flex items-center justify-between">
                <span className="font-semibold text-[#ECE9E1]">
                  {language === "tr"
                    ? liveBreakdown.house.stayTierNameTr
                    : liveBreakdown.house.stayTierName}
                </span>
                <span className="font-mono-code font-bold text-xl text-[#ECE9E1]">
                  {liveBreakdown.house.isTba
                    ? "Netleşecek"
                    : `${liveBreakdown.house.amount.toLocaleString()} ₺`}
                </span>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                  {language === "tr"
                    ? "Alerji / yemek notu (isteğe bağlı)"
                    : "Dietary note (optional)"}
                </label>
                <input
                  type="text"
                  value={dietaryNotes}
                  onChange={(e) => setDietaryNotes(e.target.value)}
                  placeholder="Vejetaryen, fındık alerjisi..."
                  className="input-club"
                />
              </div>
              <div>
                <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                  {language === "tr"
                    ? "Geliş saati / oda notu (isteğe bağlı)"
                    : "Arrival / room note (optional)"}
                </label>
                <input
                  type="text"
                  value={plusOneNote}
                  onChange={(e) => setPlusOneNote(e.target.value)}
                  placeholder="21:00 gibi geliyorum..."
                  className="input-club"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#ECE9E1]/10">
              <button type="button" onClick={() => setStep(1)} className="btn-ghost text-sm">
                <ArrowLeft className="w-4 h-4" />
                {language === "tr" ? "Geri" : "Back"}
              </button>
              <button type="button" onClick={() => setStep(3)} className="btn-chrome text-sm">
                {language === "tr" ? "Devam: Gece planı" : "Next: Night plan"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3 */}
      {step === 3 && (
        <div className="club-card p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#ECE9E1]">
              {language === "tr"
                ? "Gecede nelerde varsın?"
                : "What are you joining?"}
            </h2>
            <p className="text-sm text-[#9A968C] mt-1">
              {language === "tr"
                ? "Katılmak istediklerini işaretle, toplam hesap sağ üstte güncellensin."
                : "Select the parts of the night you want in on."}
            </p>
          </div>

          <div className="border-t border-[#ECE9E1]/15">
            {data.events.map((ev) => {
              const selected = ev.isMandatory || selectedEventIds.includes(ev.id);
              const isFull =
                Boolean(ev.capacity) &&
                ev.joiningCount >= (ev.capacity || 0) &&
                !selected;

              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => toggleEvent(ev.id, ev.isMandatory, isFull)}
                  className={`w-full text-left py-4 px-3 border-b border-[#ECE9E1]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition cursor-pointer ${
                    selected
                      ? "bg-[#1C1C19]"
                      : isFull
                      ? "opacity-45 cursor-not-allowed"
                      : "hover:bg-[#1C1C19]/50"
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <span
                      className={`mt-1 w-5 h-5 border flex items-center justify-center shrink-0 ${
                        selected
                          ? "bg-[#E52E2D] border-[#E52E2D] text-white"
                          : "border-[#9A968C]"
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display font-bold text-base text-[#ECE9E1]">
                          {ev.title}
                        </span>
                        <span lang="en" className="font-mono-code text-[10px] uppercase px-1.5 py-0.5 border border-[#ECE9E1]/20 text-[#9A968C]">
                          {ev.category}
                        </span>
                        {ev.startTime && (
                          <span className="font-mono-code text-xs text-[#9A968C]">
                            {ev.startTime}
                            {ev.endTime ? `–${ev.endTime}` : ""}
                          </span>
                        )}
                      </div>
                      {ev.description && (
                        <p className="text-xs text-[#9A968C] mt-1">{ev.description}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 pl-8 sm:pl-0 shrink-0 font-mono-code">
                    <span className="text-xs text-[#9A968C]">
                      {ev.joiningCount}
                      {ev.capacity ? `/${ev.capacity}` : ""} kişi
                    </span>
                    <span className="text-sm font-semibold text-[#ECE9E1]">
                      {ev.pricingMode === "FREE"
                        ? t26("freeBadge")
                        : ev.pricingMode === "TBA"
                        ? t26("tbaBadge")
                        : ev.pricingMode === "SPLIT"
                        ? ev.price > 0
                          ? `~${Math.ceil(ev.price / Math.max(1, ev.joiningCount)).toLocaleString()} ₺`
                          : t26("tbaBadge")
                        : `${ev.price.toLocaleString()} ₺`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button type="button" onClick={() => setStep(2)} className="btn-ghost text-sm">
              <ArrowLeft className="w-4 h-4" />
              {language === "tr" ? "Geri" : "Back"}
            </button>
            <button type="button" onClick={() => setStep(4)} className="btn-chrome text-sm">
              {language === "tr" ? "Devam: Hesap özeti" : "Next: Review tab"}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: THERMAL PAPER RECEIPT */}
      {step === 4 && (
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 flex justify-center">
            <div
              className={`paper-receipt w-full p-6 sm:p-8 font-mono-code relative overflow-hidden ${
                tearingReceipt ? "receipt-tearing" : ""
              }`}
            >
              {stampedReceipt && (
                <div className="stamp-slam absolute top-10 right-6 z-20 px-4 py-2 border-4 border-double border-[#E52E2D] text-[#E52E2D] font-mono-code font-bold text-sm uppercase tracking-widest bg-[#F2EFE9]/90 pointer-events-none">
                  LİSTEDESİN · <span lang="en">KIKI ’27</span>
                </div>
              )}
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-dashed border-black/30">
                <div>
                  <div className="font-bold text-sm">KIKI ’27 · HESAP FİŞİ</div>
                  <div className="text-[11px] text-black/60">MİSAFİR: {name}</div>
                </div>
                <span className="px-2 py-0.5 border border-[#E52E2D] text-[#E52E2D] text-[10px] font-bold">
                  31 ARALIK
                </span>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm">
                <div className="flex justify-between">
                  <span>01. {t26("baseExpensesTitle")}</span>
                  <span className="font-semibold">
                    {liveBreakdown.baseExpense.isTba
                      ? "Netleşecek"
                      : `${liveBreakdown.baseExpense.amount.toLocaleString()} ₺`}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span>
                    02.{" "}
                    {language === "tr"
                      ? liveBreakdown.house.stayTierNameTr
                      : liveBreakdown.house.stayTierName}
                  </span>
                  <span className="font-semibold">
                    {liveBreakdown.house.isTba
                      ? "Netleşecek"
                      : `${liveBreakdown.house.amount.toLocaleString()} ₺`}
                  </span>
                </div>

                <div className="pt-2.5 mt-2.5 border-t border-dashed border-black/25 space-y-1.5">
                  <div className="text-[11px] text-black/60 uppercase">
                    Seçtiğin etkinlikler ({liveBreakdown.events.length})
                  </div>
                  {liveBreakdown.events.map((ev) => (
                    <div key={ev.eventId} className="flex justify-between text-xs">
                      <span>{ev.title}</span>
                      <span>
                        {ev.isTba
                          ? "Netleşecek"
                          : ev.amount === 0
                          ? t26("freeBadge")
                          : `${ev.amount.toLocaleString()} ₺`}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 mt-4 border-t-2 border-black flex items-baseline justify-between">
                  <span className="font-bold text-base">TOPLAM</span>
                  <span className="text-2xl font-bold">
                    {liveBreakdown.totalAmount.toLocaleString()} ₺
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 club-card p-6 sm:p-7 space-y-5">
            <h3 className="font-display font-bold text-xl text-[#ECE9E1]">
              {language === "tr" ? "Ödeme ve onay" : "Confirm your spot"}
            </h3>
            <p className="text-xs text-[#9A968C] leading-relaxed">
              {data.settings.paymentNote ||
                (language === "tr"
                  ? "Onayladığında giriş kartın oluşturulur. Ödemen kontrol edildiğinde kapı QR kodun ve evin açık adresi açılır."
                  : "Confirming saves your spot and creates your pass. Once payment is checked, the house address and door QR activate.")}
            </p>

            {data.settings.paymentIban && (
              <div className="p-3.5 border border-[#ECE9E1]/15 bg-[#0E0E0D] space-y-1.5">
                <div className="font-mono-code text-[10px] text-[#9A968C] uppercase">
                  IBAN / FAST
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

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={handleConfirmEnrollment}
                disabled={saving}
                className="btn-neon w-full py-3.5 text-sm"
              >
                {saving
                  ? language === "tr"
                    ? "Kaydediliyor..."
                    : "Saving..."
                  : language === "tr"
                  ? "Kaydı onayla"
                  : "Confirm & save spot"}
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="btn-ghost w-full text-xs"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {language === "tr" ? "Seçimleri değiştir" : "Edit selection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {doneModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="club-card max-w-md w-full p-8 text-center space-y-5">
            <div className="font-mono-code text-xs uppercase text-[#E52E2D]">
              KAYIT TAMAM
            </div>
            <h2 className="font-serif-editorial italic text-4xl text-[#ECE9E1]">
              {language === "tr" ? "Listedesin." : "You’re on the list."}
            </h2>
            <p className="text-sm text-[#9A968C]">
              {language === "tr"
                ? `Tahmini hesabın ${liveBreakdown.totalAmount.toLocaleString()} ₺. Giriş kartın hazır.`
                : `Estimated tab: ${liveBreakdown.totalAmount.toLocaleString()} ₺. Your pass is ready.`}
            </p>
            <div className="flex flex-col gap-2.5">
              <Link href="/ticket" className="btn-chrome w-full text-sm">
                {language === "tr" ? "Giriş kartıma git" : "View my pass"}
              </Link>
              <Link href="/social" className="btn-ghost w-full text-sm">
                {language === "tr" ? "Duvara göz at" : "Go to the Wall"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
