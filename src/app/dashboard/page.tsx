"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Countdown2026 from "@/components/Countdown2026";
import { useLanguage } from "@/components/LanguageProvider";
import { formatTicketStatusLabel, PricingBreakdown } from "@/lib/pricing2026";

interface DashboardData {
  enrollment: {
    completed: boolean;
    ticketStatus: string;
    vipNumber: number | null;
  } | null;
  selectedEventIds: string[];
  settings: {
    eventTitle: string;
    eventDate: string;
    venueTitle: string;
  };
  events: {
    id: string;
    title: string;
    category: string;
    icon: string;
    startTime: string | null;
    endTime: string | null;
    isMandatory: boolean;
  }[];
  breakdown: PricingBreakdown;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { language, t26 } = useLanguage();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/dashboard");
    }
  }, [status, router]);

  useEffect(() => {
    if (session?.user?.id) {
      fetch("/api/2026/enrollment")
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

  const isEnrolled = Boolean(data.enrollment?.completed);
  const ticketStatus = data.enrollment?.ticketStatus || "NOT_ACTIVATED";

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 pb-28 xl:pb-24 space-y-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 border-b border-[#ECE9E1]/15">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · <span lang="en">{data.settings.venueTitle}</span>
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] mt-1">
            {language === "tr" ? (
              <>
                Hoş geldin, <span className="italic">{session.user.name}.</span>
              </>
            ) : (
              <>
                Welcome back, <span className="italic">{session.user.name}.</span>
              </>
            )}
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/2025" className="btn-ghost text-xs">
            {t26("navArchive2025")}
          </Link>
          <Link href="/ticket" className="btn-chrome text-xs">
            {t26("navVipPass")}
          </Link>
        </div>
      </div>

      {/* Incomplete Enrollment Notice */}
      {!isEnrolled && (
        <div className="club-card-crimson p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-2">
            <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
              {t26("enrollPendingBadge")}
            </div>
            <h2 className="font-serif-editorial text-3xl text-[#ECE9E1]">
              {language === "tr"
                ? "Henüz listeye adını yazdırmadın."
                : "You haven’t finished putting your name down."}
            </h2>
            <p className="text-sm text-[#9A968C] max-w-xl">
              {language === "tr"
                ? "Katılmak istediğin kısımları seç, ortak payını gör ve katılım kartını kaydet."
                : "Pick the parts of the night you want in on to save your card."}
            </p>
          </div>
          <Link href="/enroll" className="btn-neon shrink-0 text-sm px-6 py-3">
            <span>{t26("completeEnrollmentCta")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Countdown */}
      <div className="grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-5">
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C] mb-1">
            31.12.2026 · 20:00
          </div>
          <div className="font-serif-editorial italic text-3xl text-[#ECE9E1]">
            {language === "tr" ? "Geri sayım başladı." : "Counting down."}
          </div>
        </div>
        <div className="lg:col-span-7">
          <Countdown2026 targetDate={data.settings.eventDate} compact />
        </div>
      </div>

      {/* Two-Column Pass + My Night */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="club-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#ECE9E1]/10">
              <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
                {t26("navVipPass")}
              </h2>
              <span
                className={`px-2.5 py-0.5 font-mono-code text-[10px] border ${
                  ticketStatus === "ACTIVATED"
                    ? "border-emerald-400/50 text-emerald-300"
                    : ticketStatus === "PAYMENT_PENDING"
                    ? "border-amber-400/50 text-amber-300"
                    : "border-[#ECE9E1]/20 text-[#9A968C]"
                }`}
              >
                {formatTicketStatusLabel(ticketStatus, language)}
              </span>
            </div>

            <div className="space-y-3 text-sm mb-6">
              <div className="flex justify-between gap-2">
                <span className="text-[#9A968C]">{t26("housePricingTitle")}</span>
                <span className="text-[#ECE9E1] text-right">
                  {data.breakdown.house.isTba
                    ? language === "tr"
                      ? "Kişi sayısına göre"
                      : "By headcount"
                    : language === "tr"
                    ? data.breakdown.house.stayTierNameTr
                    : data.breakdown.house.stayTierName}
                </span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-[#9A968C]">{t26("runningTotal")}</span>
                <span className="font-mono-code font-semibold text-2xl text-[#ECE9E1]">
                  {data.breakdown.totalAmount.toLocaleString()} ₺
                  {data.breakdown.house.isTba && (
                    <span className="text-xs text-[#E52E2D] ml-1.5">
                      + {language === "tr" ? "ev payı" : "house"}
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Link href="/ticket" className="btn-chrome flex-1 text-xs">
              {language === "tr" ? "Katılım Kartım & QR" : "Open card & QR"}
            </Link>
            <Link href="/enroll" className="btn-ghost text-xs">
              {language === "tr" ? "Düzenle" : "Edit"}
            </Link>
          </div>
        </div>

        <div className="club-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#ECE9E1]/10">
              <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
                {language === "tr" ? "Senin gecen" : "Your night"}
              </h2>
              <Link
                href="/lineup"
                className="font-mono-code text-xs text-[#9A968C] hover:text-[#ECE9E1]"
              >
                {language === "tr" ? "tümü →" : "full list →"}
              </Link>
            </div>

            <div className="divide-y divide-[#ECE9E1]/10">
              {data.events
                .filter(
                  (ev) =>
                    ev.isMandatory || data.selectedEventIds.includes(ev.id)
                )
                .map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <span className="text-[#ECE9E1]">
                      {ev.icon} {ev.title}
                    </span>
                    <span className="font-mono-code text-xs text-[#9A968C]">
                      {ev.category}
                    </span>
                  </div>
                ))}
              {data.selectedEventIds.length === 0 && (
                <p className="text-xs text-[#9A968C] py-3">
                  {language === "tr"
                    ? "Henüz etkinlik seçmedin."
                    : "No optional events selected yet."}
                </p>
              )}
            </div>
          </div>

          <Link href="/lineup" className="btn-ghost w-full mt-4 text-xs">
            {language === "tr"
              ? "Program ve DJ isteklerine bak"
              : "See program & DJ requests"}
          </Link>
        </div>
      </div>

      {/* Editorial Index Directory */}
      <div className="border-t border-[#ECE9E1]/15">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#ECE9E1]/15 border-b border-[#ECE9E1]/15">
          {[
            {
              href: "/social",
              num: "01",
              title: t26("socialWallTitle"),
              desc:
                language === "tr"
                  ? "Fotoğraf bırak, yorum yaz, @etiketle."
                  : "Photos, Polaroids and threads.",
            },
            {
              href: "/lineup?tab=dj",
              num: "02",
              title: t26("djQueueTitle"),
              desc:
                language === "tr"
                  ? "Kabine şarkı gönder, oyla."
                  : "Queue songs for the booth.",
            },
            {
              href: "/playground?tab=santa",
              num: "03",
              title: t26("navPlayground"),
              desc:
                language === "tr"
                  ? "Çekiliş, anketler ve araç paylaşımı."
                  : "Secret Santa, polls and rides.",
            },
            {
              href: "/messages",
              num: "04",
              title: t26("navMessages"),
              desc:
                language === "tr"
                  ? "Arkadaşlarına direkt mesaj at."
                  : "Direct chat and alerts.",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="p-6 hover:bg-[#151513] transition group flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between font-mono-code text-[11px] text-[#9A968C] mb-3">
                  <span>{item.num}</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:text-[#E52E2D] transition" />
                </div>
                <h3 className="font-display font-bold text-lg text-[#ECE9E1]">
                  {item.title}
                </h3>
                <p className="text-xs text-[#9A968C] mt-1">{item.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
