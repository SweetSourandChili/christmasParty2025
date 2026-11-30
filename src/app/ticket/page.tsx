"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Copy, ExternalLink, Lock, MapPin, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { formatTicketStatusLabel, PricingBreakdown } from "@/lib/pricing2026";
import Avatar from "@/components/Avatar";
import PassStamps from "@/components/PassStamps";
import FestiveQRCode, { QRVariant } from "@/components/FestiveQRCode";

interface TicketPayload {
  enrollment: {
    id: string;
    completed: boolean;
    stayTierId: string;
    ticketStatus: string;
    vipNumber: number | null;
    checkedInAt: string | null;
  };
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    avatarUrl: string | null;
    is2025Member: boolean;
    inSecretSanta?: boolean;
    kikiPoints?: number;
    completedMissionsCount?: number;
  };
  payment: {
    iban: string | null;
    recipient: string | null;
    note: string | null;
    venueTitle: string;
    venueAddress: string | null;
    venueMapsUrl?: string | null;
    eventTitle: string;
    eventDate: string;
  };
  breakdown: PricingBreakdown;
}

export default function TicketPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { language, t26 } = useLanguage();

  const [data, setData] = useState<TicketPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [showQRModal, setShowQRModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [qrVariant, setQrVariant] = useState<QRVariant>("champagne");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/ticket");
    }
  }, [status, router]);

  useEffect(() => {
    if (session?.user?.id) {
      fetch("/api/2026/ticket")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setData(d))
        .finally(() => setLoading(false));
    }
  }, [session?.user?.id]);

  if (status === "loading" || loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!session || !data) return null;

  const { enrollment, user, payment, breakdown } = data;
  const isActivated =
    enrollment.completed ||
    enrollment.ticketStatus === "ACTIVATED" ||
    enrollment.ticketStatus === "PAYMENT_PENDING";
  const qrValue = `${
    typeof window !== "undefined" ? window.location.origin : ""
  }/verify/${enrollment.id}`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 8,
      ry: (x - 0.5) * 8,
    });
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-28 xl:pb-24 space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#ECE9E1]/15 pb-5">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · yılbaşı katılım kartı
          </div>
          <h1 className="font-serif-editorial text-4xl text-[#ECE9E1] mt-1">
            {t26("vipPassTitle")}
          </h1>
        </div>
        <Link href="/enroll" className="btn-ghost text-xs w-fit shrink-0">
          {language === "tr" ? "Seçimleri düzenle" : "Edit choices"}
        </Link>
      </div>

      {!enrollment.completed && (
        <div className="club-card-crimson p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-[#ECE9E1]">
            {language === "tr"
              ? "Katılım kartının onaylanması için listeye adını yazdırman yeterli."
              : "Finish putting your name down to confirm your card."}
          </div>
          <Link href="/enroll" className="btn-neon text-xs shrink-0 w-fit">
            {t26("completeEnrollmentCta")}
          </Link>
        </div>
      )}

      {/* HEAVYWEIGHT MATTE CARDSTOCK PASS */}
      <div className="perspective-1000">
        <div
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: "transform 180ms ease-out",
          }}
          className="relative bg-[#151513] border border-[#ECE9E1]/25 p-6 sm:p-8 shadow-2xl"
        >
          {/* Top Lanyard Slot Cutout */}
          <div className="w-16 h-2.5 mx-auto mb-6 rounded-full bg-[#0E0E0D] border border-[#ECE9E1]/25" />

          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECE9E1]/15 pb-5 mb-6">
            <div>
              <div className="font-mono-code text-[11px] tracking-widest text-[#9A968C]">
                {payment.eventTitle}
              </div>
              <div className="font-serif-editorial text-3xl sm:text-4xl text-[#ECE9E1] mt-1">
                No. {String(enrollment.vipNumber || 0).padStart(3, "0")}
              </div>
              <div className="font-mono-code text-xs text-[#9A968C] mt-1">
                31.12.2026 · 20:00 → 2027
              </div>
            </div>

            <span
              className={`px-3 py-1 font-mono-code text-[11px] font-semibold border ${
                isActivated
                  ? "border-emerald-400/50 text-emerald-300 bg-emerald-500/10"
                  : "border-[#ECE9E1]/20 text-[#9A968C]"
              }`}
            >
              {formatTicketStatusLabel(enrollment.ticketStatus, language)}
            </span>
          </div>

          <div className="grid sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-7 space-y-4">
              <div className="flex items-center gap-3.5">
                <Avatar
                  name={user.name}
                  avatarUrl={user.avatarUrl}
                  size="lg"
                  is2025Member={user.is2025Member}
                />
                <div>
                  <div className="font-mono-code text-[10px] text-[#9A968C] uppercase">
                    KATILIMCI
                  </div>
                  <div className="font-display font-bold text-xl text-[#ECE9E1]">
                    {user.name}
                  </div>
                  {user.phone && (
                    <div className="font-mono-code text-xs text-[#9A968C]">
                      {user.phone}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-[#ECE9E1]/15 pt-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="font-mono-code text-[#9A968C]">KALIŞ</span>
                  <span className="text-[#ECE9E1] font-medium">
                    {language === "tr"
                      ? breakdown.house.stayTierNameTr
                      : breakdown.house.stayTierName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-mono-code text-[#9A968C]">EV</span>
                  <span className="text-[#ECE9E1] font-medium flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#E52E2D]" />
                    {payment.venueTitle}
                  </span>
                </div>
                {isActivated && (payment.venueAddress || payment.venueMapsUrl) ? (
                  <div className="pt-2 border-t border-[#ECE9E1]/10 space-y-2">
                    {payment.venueAddress && (
                      <div className="text-xs text-emerald-300">
                        {payment.venueAddress}
                      </div>
                    )}
                    <a
                      href={
                        payment.venueMapsUrl ||
                        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          payment.venueAddress || ""
                        )}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-emerald-400/50 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 text-[11px] font-mono-code transition"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>
                        {language === "tr" ? "Google Maps’te Aç" : "Open in Google Maps"}
                      </span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                ) : (
                  <div className="text-[11px] text-[#9A968C] pt-2 border-t border-[#ECE9E1]/10 flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />
                    {language === "tr"
                      ? "Listeye adını yazdırdığında evin açık konumu burada görünür."
                      : "The exact location unlocks here once you confirm your spot."}
                  </div>
                )}
              </div>
            </div>

            <div className="sm:col-span-5 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setShowQRModal(true)}
                className="hover:scale-[1.02] transition cursor-pointer"
              >
                <FestiveQRCode
                  value={qrValue}
                  size={156}
                  variant={qrVariant}
                  vipLabel={`NO.${String(enrollment.vipNumber || 0).padStart(3, "0")} · KIKI ’27`}
                />
              </button>
              <span className="text-[11px] font-mono-code text-[#9A968C] mt-2">
                {language === "tr" ? "büyütmek / tema seçmek için tıkla" : "tap to enlarge / style"}
              </span>
            </div>
          </div>

          <PassStamps
            events={breakdown.events}
            stayTierName={
              language === "tr"
                ? breakdown.house.stayTierNameTr
                : breakdown.house.stayTierName
            }
            is2025Member={user.is2025Member}
            inSecretSanta={Boolean(user.inSecretSanta)}
            kikiPoints={user.kikiPoints}
            completedMissionsCount={user.completedMissionsCount}
          />
        </div>
      </div>

      {/* PRINTED PAPER RECEIPT */}
      <div className="paper-receipt p-6 sm:p-8 font-mono-code">
        <div className="flex items-center justify-between border-b border-dashed border-black/30 pb-3 mb-4 gap-2">
          <span className="font-bold text-sm">PAY DÖKÜMÜN</span>
          <span className="text-lg sm:text-xl font-bold text-right">
            {breakdown.totalAmount.toLocaleString()} ₺
            {breakdown.house.isTba && (
              <span className="text-xs font-semibold ml-1">
                + {language === "tr" ? "ev payı" : "house"}
              </span>
            )}
          </span>
        </div>

        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span>{t26("baseExpensesTitle")}</span>
            <span>
              {breakdown.baseExpense.isTba
                ? "Netleşecek"
                : `${breakdown.baseExpense.amount.toLocaleString()} ₺`}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span>
              {breakdown.house.isTba
                ? language === "tr"
                  ? "Yılbaşı Evi"
                  : "Shared House"
                : language === "tr"
                ? breakdown.house.stayTierNameTr
                : breakdown.house.stayTierName}
            </span>
            <span className="shrink-0">
              {breakdown.house.isTba
                ? language === "tr"
                  ? "Kişi sayısına göre"
                  : "By headcount"
                : `${breakdown.house.amount.toLocaleString()} ₺`}
            </span>
          </div>
          {breakdown.events.map((ev) => (
            <div key={ev.eventId} className="flex justify-between text-black/75">
              <span>+ {ev.title}</span>
              <span>
                {ev.isTba
                  ? "Netleşecek"
                  : ev.amount === 0
                  ? "Dahil"
                  : `${ev.amount.toLocaleString()} ₺`}
              </span>
            </div>
          ))}
        </div>

        {breakdown.house.isTba && (
          <p className="mt-3 pt-2.5 border-t border-dashed border-black/20 text-[11px] font-sans text-black/70">
            {language === "tr"
              ? "Ev tutacağımız için bir miktar ev masrafımız olacak; kesinleşen kişi sayısına göre aramızda hesaplaşacağız."
              : "Once our final headcount is locked, we'll calculate and split the house cost fairly among everyone."}
          </p>
        )}

        {(payment.iban || payment.note) && (
          <div className="mt-5 pt-4 border-t border-dashed border-black/30 space-y-2">
            <div className="text-[11px] font-bold text-[#E52E2D] uppercase">
              {language === "tr"
                ? "ORTAK MASRAF & SONRADAN PAYLAŞIM"
                : "SHARED EXPENSES & IBAN"}
            </div>
            <p className="text-xs font-sans text-black/80">
              {payment.note ||
                (language === "tr"
                  ? "Ev ve ortak masraflar kesinleşen kişi sayısına göre aramızda hesaplanıp sonradan IBAN ile paylaşılacak — şimdilik sadece gelmen ve keyfine bakman yeterli."
                  : "Shared expenses will be tallied once headcount is final and settled later via IBAN.")}
            </p>
            {payment.iban && (
              <div className="flex items-center justify-between gap-2 bg-black/5 p-2.5 border border-black/15">
                <div className="min-w-0">
                  {payment.recipient && (
                    <div className="text-[11px] font-semibold">{payment.recipient}</div>
                  )}
                  <div className="text-xs break-all">{payment.iban}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(payment.iban || "");
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="p-1.5 border border-black/20 shrink-0 cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {showQRModal && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setShowQRModal(false)}
        >
          <div
            className="bg-[#FAF7F0] text-[#0E0E0D] p-6 max-w-sm w-full text-center space-y-4 border border-black/20"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono-code font-bold text-xs">
                kiki ’27 · No. {String(enrollment.vipNumber || 0).padStart(3, "0")}
              </span>
              <button
                type="button"
                onClick={() => setShowQRModal(false)}
                className="cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex justify-center">
              <FestiveQRCode
                value={qrValue}
                size={246}
                variant={qrVariant}
                vipLabel={`NO.${String(enrollment.vipNumber || 0).padStart(3, "0")} · KIKI ’27`}
              />
            </div>
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {(
                [
                  { id: "champagne", tr: "Şampanya", en: "Champagne" },
                  { id: "crimson", tr: "Kızıl Gece", en: "Crimson" },
                  { id: "classic", tr: "Klasik", en: "Classic" },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setQrVariant(v.id)}
                  className={`px-2.5 py-1 text-[10px] font-mono-code border cursor-pointer transition ${
                    qrVariant === v.id
                      ? "bg-[#141311] text-[#FAF7F0] border-[#141311]"
                      : "bg-transparent text-black/65 border-black/20 hover:border-black/50"
                  }`}
                >
                  {language === "tr" ? v.tr : v.en}
                </button>
              ))}
            </div>
            <div className="font-bold">{user.name}</div>
          </div>
        </div>
      )}
    </div>
  );
}
