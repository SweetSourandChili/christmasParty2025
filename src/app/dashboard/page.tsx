"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Circle,
  MapPin,
  Sparkles,
  Users,
} from "lucide-react";
import Countdown2026 from "@/components/Countdown2026";
import Avatar from "@/components/Avatar";
import { useLanguage } from "@/components/LanguageProvider";
import { formatTicketStatusLabel, PricingBreakdown } from "@/lib/pricing2026";

interface DashboardData {
  user?: {
    kikiPoints?: number;
  };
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
  checklist?: {
    hasFortune: boolean;
    hasSongRequest: boolean;
    hasGameActivity: boolean;
    hasSocialActivity: boolean;
  };
  attendeePreviews?: {
    id: string;
    name: string;
    avatarUrl: string | null;
  }[];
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
                ? "Tek ekranda adını listeye yazdır; katılım kartın ve Gölbaşı ev konumu anında açılsın."
                : "Put your name down in one tap to unlock your card and the Gölbaşı house map."}
            </p>
          </div>
          <Link href="/enroll" className="btn-neon shrink-0 text-sm px-6 py-3">
            <span>{t26("completeEnrollmentCta")}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* 5-STEP GUEST PROGRESS CHECKLIST */}
      {(() => {
        const steps = [
          {
            done: isEnrolled,
            title: language === "tr" ? "Listeye adını yazdır" : "Confirm your spot",
            sub: language === "tr" ? "Katılım & Gölbaşı ev kartın" : "Unlock your card & house map",
            href: "/enroll",
          },
          {
            done: Boolean(data.checklist?.hasFortune),
            title: language === "tr" ? "2027 mesaj zarfını aç" : "Unseal your 2027 fortune",
            sub: language === "tr" ? "Sana özel yeni yıl mesajın" : "Personal sealed keepsake",
            href: "/fortune",
          },
          {
            done: Boolean(data.checklist?.hasSongRequest),
            title: language === "tr" ? "DJ kabinine şarkı bırak" : "Drop a DJ track request",
            sub: language === "tr" ? "Gece çalacak listeyi şekillendir" : "Vote & queue music",
            href: "/lineup?tab=dj",
          },
          {
            done: Boolean(data.checklist?.hasGameActivity),
            title: language === "tr" ? "İlk görevini veya tahminini yap" : "Play a mission or prediction",
            sub: language === "tr" ? "1.000 KP ile rekabete başla" : "Start climbing the KP board",
            href: "/games",
          },
          {
            done: Boolean(data.checklist?.hasSocialActivity),
            title: language === "tr" ? "Duvara fotoğraf veya profil notu bırak" : "Post on the Wall or leave a note",
            sub: language === "tr" ? "Kimler geliyor göz at" : "Say hi to the crew",
            href: "/social",
          },
        ];
        const doneCount = steps.filter((s) => s.done).length;
        return (
          <div className="club-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {language === "tr" ? "YILBAŞI HAZIRLIK REHBERİN" : "YOUR PRE-PARTY CHECKLIST"}
                </div>
                <h2 className="font-display font-bold text-lg text-[#ECE9E1] mt-0.5">
                  {language === "tr"
                    ? `Geceye hazırlık: ${doneCount}/5 tamamlandı`
                    : `Night prep: ${doneCount}/5 completed`}
                </h2>
              </div>
              {data.attendeePreviews && data.attendeePreviews.length > 0 && (
                <Link
                  href="/social?tab=guests"
                  className="inline-flex items-center gap-2 px-3 py-1.5 border border-[#ECE9E1]/15 hover:border-[#ECE9E1]/40 transition text-xs"
                >
                  <div className="flex -space-x-1.5">
                    {data.attendeePreviews.slice(0, 5).map((g) => (
                      <div key={g.id} className="ring-1 ring-[#0E0E0D] rounded-full">
                        <Avatar name={g.name} avatarUrl={g.avatarUrl} size="xs" />
                      </div>
                    ))}
                  </div>
                  <span className="font-mono-code text-[11px] text-[#ECE9E1] flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#E52E2D]" />
                    {language === "tr" ? "Kimler Geliyor →" : "Who's In →"}
                  </span>
                </Link>
              )}
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {steps.map((st, idx) => (
                <Link
                  key={st.href}
                  href={st.href}
                  className={`p-3 border transition flex flex-col justify-between gap-2 ${
                    st.done
                      ? "border-emerald-400/35 bg-emerald-500/[0.07]"
                      : "border-[#ECE9E1]/15 bg-[#0E0E0D]/60 hover:border-[#ECE9E1]/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code text-[10px] text-[#9A968C]">
                      0{idx + 1}
                    </span>
                    {st.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-[#9A968C]/60 shrink-0" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[#ECE9E1] leading-snug">
                      {st.title}
                    </div>
                    <div className="text-[11px] text-[#9A968C] mt-0.5 leading-snug">
                      {st.sub}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        );
      })()}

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
                  ticketStatus === "ACTIVATED" || ticketStatus === "PAYMENT_PENDING"
                    ? "border-emerald-400/50 text-emerald-300"
                    : "border-[#ECE9E1]/20 text-[#9A968C]"
                }`}
              >
                {formatTicketStatusLabel(ticketStatus, language)}
              </span>
            </div>

            <div className="space-y-3 text-sm mb-6">
              <div className="flex justify-between gap-2">
                <span className="text-[#9A968C]">{language === "tr" ? "Mekan" : "House"}</span>
                <span className="text-[#ECE9E1] text-right flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#E52E2D]" />
                  {data.settings.venueTitle}
                </span>
              </div>
              <div className="flex justify-between items-baseline">
                <span className="text-[#9A968C]">
                  {language === "tr" ? "Oyun Puanın (KP)" : "Your KIKI Points"}
                </span>
                <span className="font-mono-code font-semibold text-xl text-[#ECE9E1]">
                  {(data.user?.kikiPoints ?? 1000).toLocaleString()} KP
                </span>
              </div>
              {data.breakdown.eventsSubtotal > 0 && (
                <div className="flex justify-between items-baseline pt-2 border-t border-[#ECE9E1]/10 text-xs">
                  <span className="text-[#9A968C]">
                    {language === "tr" ? "Seçili isteğe bağlı havuz" : "Selected optional pools"}
                  </span>
                  <span className="font-mono-code text-[#ECE9E1]">
                    {data.breakdown.eventsSubtotal.toLocaleString()} ₺
                  </span>
                </div>
              )}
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#ECE9E1]/15 border-b border-[#ECE9E1]/15">
          {[
            {
              href: "/fortune",
              num: "01",
              title: language === "tr" ? "2027 Mesajım" : "My 2027 Message",
              desc:
                language === "tr"
                  ? "Mühürlü kişisel 2027 yeni yıl zarfını aç."
                  : "Unseal your personal 2027 fortune.",
            },
            {
              href: "/social",
              num: "02",
              title: t26("socialWallTitle"),
              desc:
                language === "tr"
                  ? "Fotoğraf bırak, Kimler Geliyor'a bak, not yaz."
                  : "Photos, guest directory, and profile notes.",
            },
            {
              href: "/lineup?tab=dj",
              num: "03",
              title: t26("djQueueTitle"),
              desc:
                language === "tr"
                  ? "Kabine şarkı gönder, oyla."
                  : "Queue songs for the booth.",
            },
            {
              href: "/playground?tab=santa",
              num: "04",
              title: t26("navPlayground"),
              desc:
                language === "tr"
                  ? "Çekiliş ipuçları, anketler ve araç paylaşımı."
                  : "Secret Santa, polls and rides.",
            },
            {
              href: "/messages",
              num: "05",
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
