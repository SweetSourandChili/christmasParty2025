"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, RefreshCw, Sparkles } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { NewYearFortune } from "@/lib/newYearFortunes";
import { WinConfettiBurst } from "@/components/CasinoVisuals";
import { playCasinoWin } from "@/lib/soundFx";

interface FortunePayload {
  fortune: NewYearFortune | null;
  rerollUsed: boolean;
  isAdmin?: boolean;
  assignedAt: string | null;
  userName: string;
}

export default function FortunePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { language } = useLanguage();
  const tr = language === "tr";

  const [data, setData] = useState<FortunePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [flipKey, setFlipKey] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/fortune");
    }
  }, [status, router]);

  useEffect(() => {
    if (!session?.user?.id) return;
    fetch("/api/fortune", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: FortunePayload | null) => {
        if (json) setData(json);
      })
      .finally(() => setLoading(false));
  }, [session?.user?.id]);

  const handleOpenOrReroll = async (reroll: boolean) => {
    setWorking(true);
    setError("");
    try {
      const res = await fetch("/api/fortune", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reroll }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Bir sorun çıktı");
        return;
      }
      playCasinoWin();
      setData(json);
      setFlipKey((k) => k + 1);
      setBurstKey((k) => k + 1);
    } finally {
      setWorking(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!session) return null;

  const fortune = data?.fortune ?? null;

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center px-4 py-10 pb-28 relative overflow-hidden">
      {burstKey > 0 && <WinConfettiBurst key={burstKey} active />}

      {/* Celestial Ambient Halo */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[520px] h-[520px] rounded-full blur-[120px] opacity-25"
        style={{
          background: fortune
            ? `radial-gradient(circle, ${fortune.accent}, transparent 70%)`
            : "radial-gradient(circle, #FACC15, transparent 70%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex items-center justify-between text-xs font-mono-code text-[#9A968C]">
          <span className="uppercase tracking-widest text-[#FACC15]">
            <span lang="en">KIKI ’27</span> · YENİ YIL MESAJI
          </span>
          <Link href="/" className="hover:text-[#ECE9E1]">
            ← {tr ? "Ana Sayfa" : "Home"}
          </Link>
        </div>

        {error && (
          <div className="p-3 border border-[#E52E2D] bg-[#E52E2D]/15 text-[#f7a8a8] text-xs font-mono-code">
            {error}
          </div>
        )}

        {!fortune ? (
          /* SEALED CELESTIAL ENVELOPE BEFORE FIRST OPEN */
          <div className="club-card p-8 sm:p-10 text-center space-y-7 border-2 border-[#FACC15]/40 shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
            <div className="mx-auto w-24 h-24 rounded-full border-2 border-[#FACC15]/70 bg-gradient-to-br from-[#2B1F09] to-[#0E0E0D] flex items-center justify-center shadow-[0_0_40px_rgba(250,204,21,0.3)] relative">
              <span className="text-4xl animate-pulse">✦</span>
              <span className="absolute -bottom-2 px-2.5 py-0.5 bg-[#E52E2D] text-white font-mono-code text-[9px] font-bold uppercase tracking-widest">
                MÜHÜRLÜ
              </span>
            </div>

            <div className="space-y-2.5">
              <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C]">
                {data?.userName || session.user.name} İÇİN HAZIRLANDI
              </div>
              <h1 className="font-serif-editorial italic text-4xl sm:text-5xl text-[#ECE9E1] leading-tight">
                {tr ? "2027 Zarfın Seni Bekliyor." : "Your 2027 Envelope Awaits."}
              </h1>
              <p className="text-sm text-[#9A968C] leading-relaxed">
                {tr
                  ? "Dokunduğun an sana özel 2027 kehanetin açılacak ve hesabına kaydedilecek. Her girdiğinde aynı kartı görebilirsin."
                  : "Tap below to unseal your personal 2027 keepsake card — saved straight to your pass."}
              </p>
            </div>

            <button
              type="button"
              disabled={working}
              onClick={() => handleOpenOrReroll(false)}
              className="btn-neon w-full py-4 text-sm font-bold flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(229,46,45,0.45)]"
            >
              <Sparkles className="w-4 h-4 text-[#FACC15]" />
              <span>
                {working
                  ? tr
                    ? "Mühür Açılıyor..."
                    : "Unsealing..."
                  : tr
                  ? "Mührü Kır ve 2027 Mesajımı Gör"
                  : "Break the Seal & Reveal"}
              </span>
            </button>
          </div>
        ) : (
          /* REVEALED KEEPSAKE CARD */
          <div key={flipKey} className="space-y-5 card-flip-reveal">
            <div
              className="relative p-7 sm:p-9 bg-[#121110]/95 border-2 shadow-[0_28px_90px_rgba(0,0,0,0.85)] space-y-6 overflow-hidden"
              style={{ borderColor: `${fortune.accent}99` }}
            >
              {/* Subtle Inner Corner Filigree */}
              <div
                className="pointer-events-none absolute inset-2.5 border opacity-25"
                style={{ borderColor: fortune.accent }}
              />

              <div className="relative z-10 flex items-center justify-between font-mono-code text-[10px] uppercase tracking-widest">
                <span style={{ color: fortune.accent }}>
                  {tr ? fortune.vibeTr : fortune.vibeEn}
                </span>
                <span className="px-2 py-0.5 border border-[#ECE9E1]/20 text-[#ECE9E1]">
                  ŞANS SAYISI · {fortune.luckyNumber}
                </span>
              </div>

              <div className="relative z-10 text-center py-2 space-y-4">
                <div
                  className="mx-auto w-20 h-20 rounded-full border flex items-center justify-center text-4xl shadow-inner"
                  style={{
                    borderColor: `${fortune.accent}88`,
                    backgroundColor: `${fortune.accent}18`,
                    color: fortune.accent,
                  }}
                >
                  {fortune.symbol}
                </div>

                <div className="space-y-1">
                  <div className="font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#9A968C]">
                    {data?.userName || session.user.name} · 2027
                  </div>
                  <h1 className="font-serif-editorial italic text-4xl text-[#ECE9E1] leading-tight">
                    {tr ? fortune.titleTr : fortune.titleEn}
                  </h1>
                </div>

                <p className="text-base sm:text-lg text-[#ECE9E1]/95 leading-relaxed font-medium pt-1">
                  “{tr ? fortune.messageTr : fortune.messageEn}”
                </p>
              </div>

              <div className="relative z-10 pt-4 border-t border-[#ECE9E1]/15 flex items-center justify-between font-mono-code text-[10px] text-[#9A968C]">
                <span>KIKI ’27 · HATIRA KARTI</span>
                <span>
                  {data?.rerollUsed
                    ? "KADER MÜHÜRLENDİ"
                    : "İLK ZARF"}
                </span>
              </div>
            </div>

            {/* CHEEKY 1-TIME REROLL CONTROL (UNLIMITED FOR ADMIN) */}
            {(!data?.rerollUsed || data?.isAdmin || session.user.isAdmin) ? (
              <div className="club-card p-4 space-y-2.5 text-center border border-[#FACC15]/30">
                <button
                  type="button"
                  disabled={working}
                  onClick={() => handleOpenOrReroll(true)}
                  className="btn-chrome w-full py-3 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${working ? "animate-spin" : ""}`} />
                  <span>
                    {working
                      ? tr
                        ? "Yeni zarf seçiliyor..."
                        : "Choosing a new message..."
                      : data?.isAdmin || session.user.isAdmin
                      ? tr
                        ? "Admin · Yeni Mesaj Çek (Sınırsız)"
                        : "Admin · Draw Another Message (Unlimited)"
                      : tr
                      ? "Evren beni yanlış tanımış — 1 kez değiştir!"
                      : "The universe misread me — 1 last reroll!"}
                  </span>
                </button>
                <p className="text-[11px] text-[#9A968C] leading-snug">
                  {data?.isAdmin || session.user.isAdmin
                    ? tr
                      ? "Admin modundasın — 36 mesajın tamamını sınırsız deneyebilirsin."
                      : "Admin mode — unlimited rerolls enabled to preview all 36 messages."
                    : tr
                    ? "Uyarı: İtiraz hakkın tek seferliktir. İkinci kez zarf açarsan kader mührü kurşunla basılır!"
                    : "Warning: You only get one cosmic appeal. Reroll once and your fate is sealed forever!"}
                </p>
              </div>
            ) : (
              <div className="p-3.5 border border-[#ECE9E1]/15 bg-[#151513]/90 text-center font-mono-code text-[11px] text-[#9A968C] flex items-center justify-center gap-2">
                <Lock className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>
                  {tr
                    ? "✦ Kader mühürlendi · İtiraz hakkını kullandın, bu mesaj 2027 boyunca senin ✦"
                    : "✦ Fate sealed · Final 2027 message locked in ✦"}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
