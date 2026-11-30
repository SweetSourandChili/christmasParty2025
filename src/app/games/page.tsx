"use client";

import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Award,
  Check,
  Coins,
  Plus,
  Send,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import Avatar from "@/components/Avatar";
import LiveCasinoPanel from "@/components/LiveCasinoPanel";
import FlashMissionBanner from "@/components/FlashMissionBanner";
import { FlashMissionData } from "@/lib/flashMission";
import { previewBetImpact } from "@/lib/predictionOdds";
import { playCoinTick, playStampThud } from "@/lib/soundFx";

interface MissionAssignmentItem {
  id: string;
  status: "ACTIVE" | "COMPLETED" | "BUSTED" | "SKIPPED";
  proofNote: string | null;
  pointsAwarded: number;
  template: {
    id: string;
    title: string;
    description: string;
    difficulty: string;
    points: number;
    phase: string;
  };
  targetUser: { id: string; name: string; avatarUrl: string | null } | null;
  bustedBy: { id: string; name: string } | null;
}

interface MissionsPayload {
  prizeTitle: string;
  prizeDescription: string | null;
  missionsLiveMode: boolean;
  activePhase: string;
  maxActiveForMe?: number;
  availablePoolCount?: number;
  partyPoolCount?: number;
  partyWave?: {
    activeAgentsCount: number;
    maxActiveAgents: number;
    totalGuests: number;
    amIActiveAgent: boolean;
    queuePosition: number | null;
  } | null;
  myPoints: number;
  myAssignments: MissionAssignmentItem[];
  mySuggestedTemplates: {
    id: string;
    title: string;
    description: string;
    phase: string;
    isApproved: boolean;
    points: number;
  }[];
  leaderboard: {
    rank: number;
    id: string;
    name: string;
    avatarUrl: string | null;
    kikiPoints: number;
    is2025Member: boolean;
    completedMissions: number;
    wonBetsCount: number;
    casinoNet?: number;
    casinoPlays?: number;
  }[];
  guests: { id: string; name: string; avatarUrl: string | null }[];
  recentActivity: {
    id: string;
    status: string;
    agentName: string;
    bustedByName: string | null;
    missionTitle: string;
    points: number;
    createdAt: string;
  }[];
}

interface MarketItem {
  id: string;
  question: string;
  description: string | null;
  status: "OPEN" | "LOCKED" | "RESOLVED";
  winningOptionId: string | null;
  totalPool: number;
  bettorsCount: number;
  myBet: { optionId: string; amount: number; payout: number } | null;
  options: {
    id: string;
    label: string;
    pool: number;
    bettors: number;
    multiplier: number;
  }[];
  comments: {
    id: string;
    content: string;
    createdAt: string;
    author: { id: string; name: string; avatarUrl: string | null };
  }[];
}

function GamesContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const qTab = searchParams.get("tab");
  const initialTab =
    qTab === "predictions" || qTab === "leaderboard" || qTab === "casino"
      ? qTab
      : "missions";

  const [tab, setTab] = useState<
    "missions" | "predictions" | "leaderboard" | "casino"
  >(initialTab);
  const [missionsData, setMissionsData] = useState<MissionsPayload | null>(null);
  const [flashMission, setFlashMission] = useState<FlashMissionData | null>(null);
  const [markets, setMarkets] = useState<MarketItem[]>([]);
  const [myPoints, setMyPoints] = useState(1000);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ ok: boolean; msg: string } | null>(null);

  // Bust, draw & suggest states
  const [suspectId, setSuspectId] = useState("");
  const [proofNotes, setProofNotes] = useState<Record<string, string>>({});
  const [drawingMission, setDrawingMission] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [sTitle, setSTitle] = useState("");
  const [sDesc, setSDesc] = useState("");
  const [sDiff, setSDiff] = useState("MEDIUM");
  const [sPhase, setSPhase] = useState<"PARTY" | "PREPARTY">("PARTY");
  const [sNeedsTarget, setSNeedsTarget] = useState(false);

  // Prediction bet state
  const [betAmounts, setBetAmounts] = useState<Record<string, number>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/games");
    }
  }, [status, router]);

  const showToast = (ok: boolean, msg: string) => {
    setToast({ ok, msg });
    setTimeout(() => setToast(null), 4500);
  };

  const fetchAll = async () => {
    try {
      const [mRes, pRes, fRes] = await Promise.all([
        fetch("/api/games/missions"),
        fetch("/api/games/predictions"),
        fetch("/api/games/flash-mission", { cache: "no-store" }),
      ]);
      if (mRes.ok) {
        const md: MissionsPayload = await mRes.json();
        setMissionsData(md);
        setMyPoints(md.myPoints);
      }
      if (pRes.ok) {
        const pd = await pRes.json();
        setMarkets(pd.markets || []);
        setMyPoints(pd.myPoints);
      }
      if (fRes.ok) {
        const fd = await fRes.json();
        setFlashMission(fd.activeMission || null);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.id) fetchAll();
  }, [session?.user?.id]);

  const handleDrawMission = async () => {
    setDrawingMission(true);
    try {
      const res = await fetch("/api/games/missions/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "draw" }),
      });
      const d = await res.json();
      if (!res.ok) {
        showToast(false, d.error || "Görev alınamadı");
        return;
      }
      playStampThud();
      showToast(true, d.message || "Havuzdan yeni görev çekildi!");
      fetchAll();
    } finally {
      setDrawingMission(false);
    }
  };

  const handleCompleteMission = async (assignmentId: string) => {
    const res = await fetch("/api/games/missions/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "complete",
        assignmentId,
        proofNote: proofNotes[assignmentId] || "",
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(false, d.error || "Tamamlanamadı");
      return;
    }
    playStampThud();
    showToast(true, `Görev tamam! +${d.pointsAdded} KP hesabına yazıldı.`);
    fetchAll();
  };

  const handleSkipMission = async (assignmentId: string) => {
    const res = await fetch("/api/games/missions/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "skip", assignmentId }),
    });
    const d = await res.json();
    if (!res.ok) showToast(false, d.error || "Pas geçilemedi");
    else {
      showToast(
        true,
        d.message || "Görev pas geçildi — dilersen havuzdan yenisini alabilirsin."
      );
      fetchAll();
    }
  };

  const handleBust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspectId) return;
    const res = await fetch("/api/games/missions/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "bust", suspectUserId: suspectId }),
    });
    const d = await res.json();
    playStampThud();
    showToast(Boolean(d.busted), d.message || d.error);
    setSuspectId("");
    fetchAll();
  };

  const handleSuggestMission = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/games/missions/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "suggest",
        title: sTitle,
        description: sDesc,
        difficulty: sDiff,
        phase: sPhase,
        needsTarget: sNeedsTarget,
      }),
    });
    const d = await res.json();
    if (!res.ok) showToast(false, d.error);
    else {
      setSTitle("");
      setSDesc("");
      setSPhase("PARTY");
      setSNeedsTarget(false);
      setSuggestOpen(false);
      showToast(
        true,
        "Görev fikrin admin onayına gönderildi! Onaylandığında 31 Aralık gecesi görev havuzuna eklenecek; başka biri yaptığında sana +50 KP yazılır."
      );
      fetchAll();
    }
  };

  const handlePlaceBet = async (marketId: string, optionId: string) => {
    const amount = betAmounts[marketId] || 100;
    const res = await fetch(`/api/games/predictions/${marketId}/bet`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId, amount }),
    });
    const d = await res.json();
    if (!res.ok) {
      showToast(false, d.error || "Tahmin yapılamadı");
      return;
    }
    playCoinTick();
    showToast(true, `${amount} KP yatırıldı!`);
    fetchAll();
  };

  const handleAddComment = async (marketId: string) => {
    const content = (commentInputs[marketId] || "").trim();
    if (!content) return;
    const res = await fetch(`/api/games/predictions/${marketId}/comment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      setCommentInputs((p) => ({ ...p, [marketId]: "" }));
      fetchAll();
    }
  };

  if (status === "loading" || loading || !missionsData) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  const myRank =
    missionsData.leaderboard.find((u) => u.id === session?.user?.id)?.rank ||
    "-";
  const activeMissions = missionsData.myAssignments.filter(
    (a) => a.status === "ACTIVE"
  );
  const pastMissions = missionsData.myAssignments.filter(
    (a) => a.status !== "ACTIVE"
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 xl:pb-24 space-y-8">
      {/* PRIZE & SCORE BANNER */}
      <div className="club-card-crimson p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D] flex items-center gap-2">
            <Award className="w-3.5 h-3.5" />
            2027 BÜYÜK ÖDÜLÜ
          </div>
          <h1 className="font-serif-editorial text-3xl sm:text-4xl text-[#ECE9E1]">
            {missionsData.prizeTitle}
          </h1>
          {missionsData.prizeDescription && (
            <p className="text-xs sm:text-sm text-[#9A968C] max-w-2xl">
              {missionsData.prizeDescription}
            </p>
          )}
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t md:border-t-0 pt-4 md:pt-0 border-[#ECE9E1]/15">
          <div className="font-mono-code text-[10px] uppercase text-[#9A968C]">
            SENİN BAKİYEN · #{myRank} SIRA
          </div>
          <div className="font-mono-code font-bold text-3xl text-[#ECE9E1] flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#E52E2D]" />
            {myPoints.toLocaleString()} KP
          </div>
        </div>
      </div>

      {toast && (
        <div
          className={`p-3.5 border text-xs font-mono-code ${
            toast.ok
              ? "border-emerald-400/50 bg-emerald-500/10 text-emerald-200"
              : "border-[#E52E2D] bg-[#E52E2D]/15 text-[#f7a8a8]"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* TABS (Equal-width balanced segmented bar) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 w-full border border-[#ECE9E1]/20 bg-[#151513] p-1 gap-1">
        <button
          onClick={() => setTab("missions")}
          className={`w-full min-h-[42px] px-2 py-2 text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
            tab === "missions"
              ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
              : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
          }`}
        >
          Gizli Görevler ({activeMissions.length})
        </button>
        <button
          onClick={() => setTab("predictions")}
          className={`w-full min-h-[42px] px-2 py-2 text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
            tab === "predictions"
              ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
              : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
          }`}
        >
          İddia Borsası ({markets.length})
        </button>
        <button
          onClick={() => setTab("casino")}
          className={`w-full min-h-[42px] px-2 py-2 text-xs font-mono-code flex items-center justify-center gap-1.5 text-center transition cursor-pointer ${
            tab === "casino"
              ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
              : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span>Canlı Masa</span>
        </button>
        <button
          onClick={() => setTab("leaderboard")}
          className={`w-full min-h-[42px] px-2 py-2 text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
            tab === "leaderboard"
              ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
              : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
          }`}
        >
          Liderlik Tablosu
        </button>
      </div>

      {/* TAB 1: HOUSE MISSIONS */}
      {tab === "missions" && (
        <div className="space-y-8">
          <FlashMissionBanner
            mission={flashMission}
            variant="card"
            onClaimed={(newPts, upd) => {
              setMyPoints(newPts);
              setFlashMission(upd);
              fetchAll();
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono-code text-xs text-[#9A968C]">
              MOD:{" "}
              <span className="text-[#ECE9E1] font-semibold">
                {missionsData.missionsLiveMode
                  ? "PARTİ GECESİ GİZLİ GÖREVLERİ AKTİF"
                  : "PARTİ ÖNCESİ ISINMA GÖREVLERİ"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSuggestOpen((v) => !v)}
              className="btn-ghost text-xs py-1.5 px-3"
            >
              <Plus className="w-3.5 h-3.5" />
              Görev fikri öner (+50 KP telif)
            </button>
          </div>

          {suggestOpen && (
            <form onSubmit={handleSuggestMission} className="club-card p-5 space-y-3">
              <div className="text-xs text-[#9A968C]">
                Önerdiğin gizli görev onaylanıp gecede birine denk gelirse ve o kişi tamamlarsa sana +50 KP yazılır.
              </div>
              <div className="grid sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={sTitle}
                  onChange={(e) => setSTitle(e.target.value)}
                  placeholder="Görev başlığı (örn: İkinci İsim)"
                  maxLength={100}
                  className="input-club text-sm sm:col-span-2"
                  required
                />
                <select
                  value={sDiff}
                  onChange={(e) => setSDiff(e.target.value)}
                  className="input-club text-sm"
                >
                  <option value="EASY">Kolay (120 KP)</option>
                  <option value="MEDIUM">Orta (180 KP)</option>
                  <option value="CHAOS">Kaos (260 KP)</option>
                </select>
                <select
                  value={sPhase}
                  onChange={(e) =>
                    setSPhase(e.target.value === "PREPARTY" ? "PREPARTY" : "PARTY")
                  }
                  className="input-club text-sm"
                >
                  <option value="PARTY">Parti Gecesi (31 Aralık)</option>
                  <option value="PREPARTY">Parti Öncesi (Şimdi)</option>
                </select>
              </div>
              <div className="space-y-1">
                <textarea
                  value={sDesc}
                  onChange={(e) => setSDesc(e.target.value)}
                  rows={3}
                  maxLength={600}
                  placeholder="Ne yapması gerekiyor? (Max 600 karakter)"
                  className="input-club text-sm resize-y"
                  required
                />
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-code text-[#9A968C]">
                  <label className="flex items-center gap-2 cursor-pointer font-sans text-xs">
                    <input
                      type="checkbox"
                      checked={sNeedsTarget}
                      onChange={(e) => setSNeedsTarget(e.target.checked)}
                      className="accent-[#E52E2D]"
                    />
                    Rastgele hedef kişi atansın (opsiyonel)
                  </label>
                  <span>{sDesc.length}/600</span>
                </div>
              </div>
              <button type="submit" className="btn-chrome text-xs py-2 px-4">
                Gönder
              </button>
            </form>
          )}

          {/* Party-Night Wave Status + Opt-in Draw Info */}
          {missionsData.missionsLiveMode && missionsData.partyWave && (
            <div className="p-4 border border-[#E52E2D]/40 bg-[#E52E2D]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
                  GECE MODU AÇIK · ODADAKİ AKTİF GÖREVLİLER:{" "}
                  {missionsData.partyWave.activeAgentsCount}
                </div>
                <p className="text-xs text-[#ECE9E1] leading-relaxed">
                  {missionsData.partyWave.amIActiveAgent
                    ? "Şu an elinde gizli bir gece görevi var! Fark edilmeden tamamla."
                    : "Görevler otomatik atanmıyor — oynamak istersen aşağıdan «Havuzdan Görev Al» butonuna basıp rastgele bir görev çekebilirsin."}
                </p>
              </div>
              <span
                className={`px-3 py-1 font-mono-code text-[11px] font-bold border shrink-0 w-fit ${
                  missionsData.partyWave.amIActiveAgent
                    ? "border-[#E52E2D] bg-[#E52E2D] text-white"
                    : "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                }`}
              >
                {missionsData.partyWave.amIActiveAgent
                  ? "AKTİF GÖREVLİ"
                  : "GÖREVE HAZIR"}
              </span>
            </div>
          )}

          {/* Active Mission Cards + Opt-In Pool Draw */}
          <div className="grid md:grid-cols-2 gap-5">
            {activeMissions.map((m) => (
              <div
                key={m.id}
                className="paper-receipt p-6 space-y-4 font-mono-code"
              >
                <div className="flex items-center justify-between border-b border-dashed border-black/25 pb-2.5">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-[#E52E2D]">
                    {m.template.phase === "PREPARTY" ? "ISINMA GÖREVİ" : "GİZLİ GÖREV"} ·{" "}
                    {m.template.difficulty}
                  </span>
                  <span className="text-sm font-bold">+{m.template.points} KP</span>
                </div>

                <div>
                  <h3 className="font-display font-bold text-xl text-[#141412]">
                    {m.template.title}
                  </h3>
                  <p className="font-sans text-xs text-black/80 mt-1.5 leading-relaxed">
                    {m.template.description}
                  </p>
                </div>

                {m.targetUser && (
                  <div className="p-2.5 bg-black/5 border border-black/15 flex items-center gap-2 text-xs">
                    <Target className="w-4 h-4 text-[#E52E2D] shrink-0" />
                    <span>
                      HEDEF: <strong>{m.targetUser.name}</strong>
                    </span>
                  </div>
                )}

                <input
                  type="text"
                  value={proofNotes[m.id] || ""}
                  onChange={(e) =>
                    setProofNotes((p) => ({ ...p, [m.id]: e.target.value }))
                  }
                  placeholder="Kısa kanıt / not (isteğe bağlı)..."
                  className="w-full bg-white/70 border border-black/20 px-3 py-1.5 text-xs font-sans text-[#141412]"
                />

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleCompleteMission(m.id)}
                    className="flex-1 py-2 bg-[#141412] hover:bg-[#E52E2D] text-[#F2EFE9] text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Görevi Yaptım
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSkipMission(m.id)}
                    className="px-3 py-2 border border-black/25 hover:bg-black/5 text-xs cursor-pointer flex items-center gap-1"
                    title="Pas geç"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    Pas
                  </button>
                </div>
              </div>
            ))}

            {activeMissions.length < (missionsData.maxActiveForMe ?? 2) && (
              <div
                className={`club-card p-6 flex flex-col justify-between gap-4 border-dashed border-[#ECE9E1]/30 ${
                  activeMissions.length === 0 ? "md:col-span-2" : ""
                }`}
              >
                <div className="space-y-2">
                  <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
                    OPT-İN GÖREV HAVUZU ·{" "}
                    {missionsData.availablePoolCount ?? 0} GÖREV HAZIR
                  </div>
                  <h3 className="font-display font-bold text-xl text-[#ECE9E1]">
                    {(missionsData.availablePoolCount ?? 0) === 0
                      ? "Bu fazdaki tüm görevleri tamamladın!"
                      : activeMissions.length === 0
                      ? "Oynamaya hazır olduğunda havuzdan bir görev çek."
                      : "İkinci görev slotun boşta."}
                  </h3>
                  <p className="text-xs text-[#9A968C] leading-relaxed">
                    {(missionsData.availablePoolCount ?? 0) === 0
                      ? !missionsData.missionsLiveMode
                        ? `Parti öncesi ısınma görevlerinin hepsi bitti. Onaylı ${
                            missionsData.partyPoolCount ?? 0
                          } gece görevi 31 Aralık'ta Gece Modu açıldığında havuza girecek.`
                        : "Şu an havuzdaki tüm gece görevlerini tamamladın — yeni görev eklendikçe buradan çekebilirsin."
                      : "Görevler kimseye zorla atanmıyor. İsteyen butona basıp havuzdan kendi gizli görevini çeker, tamamlayınca KP kazanır."}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDrawMission}
                  disabled={
                    drawingMission || (missionsData.availablePoolCount ?? 0) === 0
                  }
                  className="btn-neon py-3 px-5 text-xs w-full sm:w-fit"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {drawingMission
                      ? "Görev Çekiliyor..."
                      : "Havuzdan Görev Al"}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Bust Someone Panel */}
          <div className="club-card p-6 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-[#E52E2D] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display font-bold text-lg text-[#ECE9E1]">
                  Biri sana tuhaf mı davranıyor? İhbar Et.
                </h3>
                <p className="text-xs text-[#9A968C] mt-0.5">
                  Birinin üstünde aktif gece görevi olduğunu yakalarsan +150 KP senin olur (o kişiden 100 KP düşer). Yanlış ihbar -30 KP.
                </p>
              </div>
            </div>

            <form onSubmit={handleBust} className="flex flex-col sm:flex-row gap-3">
              <select
                value={suspectId}
                onChange={(e) => setSuspectId(e.target.value)}
                className="input-club text-sm flex-1"
                required
              >
                <option value="">Kimi yakaladın?</option>
                {missionsData.guests.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-neon text-xs px-6 shrink-0">
                <AlertTriangle className="w-3.5 h-3.5" />
                Görevi Yakala
              </button>
            </form>
          </div>

          {/* My Suggested Missions */}
          {missionsData.mySuggestedTemplates.length > 0 && (
            <div className="club-card p-5 space-y-2.5">
              <div className="font-mono-code text-[11px] uppercase text-[#9A968C]">
                Önerdiğin Görevler ({missionsData.mySuggestedTemplates.length})
              </div>
              <div className="space-y-2">
                {missionsData.mySuggestedTemplates.map((st) => (
                  <div
                    key={st.id}
                    className="p-3 bg-[#0E0E0D] border border-[#ECE9E1]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-semibold text-[#ECE9E1]">
                        {st.title}{" "}
                        <span className="font-mono-code text-[10px] text-[#9A968C]">
                          (+{st.points} KP)
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9A968C] whitespace-pre-wrap break-words">
                        {st.description}
                      </p>
                    </div>
                    <span
                      className={`font-mono-code text-[10px] px-2 py-1 border shrink-0 w-fit ${
                        !st.isApproved
                          ? "border-amber-400/50 bg-amber-500/10 text-amber-300"
                          : st.phase === "PARTY" && !missionsData.missionsLiveMode
                          ? "border-[#ECE9E1]/25 bg-white/5 text-[#ECE9E1]"
                          : "border-emerald-400/50 bg-emerald-500/10 text-emerald-300"
                      }`}
                    >
                      {!st.isApproved
                        ? "⏳ Admin Onayı Bekliyor"
                        : st.phase === "PARTY" && !missionsData.missionsLiveMode
                        ? "🌙 Onaylı · 31 Aralık Gece Havuzunda"
                        : "✓ Aktif Havuzda"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Mission Log */}
          {pastMissions.length > 0 && (
            <div className="club-card p-5 space-y-2">
              <div className="font-mono-code text-[11px] uppercase text-[#9A968C]">
                Tamamlanan / Kapanan Görevlerin
              </div>
              {pastMissions.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2 border-b border-[#ECE9E1]/10 text-xs"
                >
                  <span className="text-[#ECE9E1]">{p.template.title}</span>
                  <span className="font-mono-code text-[#9A968C]">
                    {p.status} ({p.pointsAwarded >= 0 ? `+${p.pointsAwarded}` : p.pointsAwarded} KP)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PREDICTION BOURSE */}
      {tab === "predictions" && (
        <div className="space-y-6">
          <div className="text-xs text-[#9A968C]">
            Ortak havuz usulü çalışır: az kişinin seçtiği ihtimal tutarsa çarpan büyür. Gece boyunca yeni sorular açılır.
          </div>

          <div className="space-y-6">
            {markets.map((m) => {
              const selectedAmount = betAmounts[m.id] || 100;
              return (
                <div key={m.id} className="club-card p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`font-mono-code text-[10px] px-2 py-0.5 border ${
                            m.status === "OPEN"
                              ? "border-emerald-400/50 text-emerald-300"
                              : m.status === "LOCKED"
                              ? "border-amber-400/50 text-amber-300"
                              : "border-[#ECE9E1]/25 text-[#9A968C]"
                          }`}
                        >
                          {m.status === "OPEN"
                            ? "TAHMİN AÇIK"
                            : m.status === "LOCKED"
                            ? "KİLİTLENDİ"
                            : "SONUÇLANDI"}
                        </span>
                        <span className="font-mono-code text-xs text-[#9A968C]">
                          Havuz: {m.totalPool.toLocaleString()} KP · {m.bettorsCount} kişi
                        </span>
                      </div>
                      <h3 className="font-serif-editorial text-2xl sm:text-3xl text-[#ECE9E1]">
                        {m.question}
                      </h3>
                      {m.description && (
                        <p className="text-xs text-[#9A968C] mt-1">{m.description}</p>
                      )}
                    </div>

                    {m.myBet && (
                      <div className="font-mono-code text-xs px-3 py-1.5 border border-[#E52E2D]/50 bg-[#E52E2D]/10 text-[#ECE9E1] shrink-0">
                        Yatırımın: {m.myBet.amount} KP
                        {m.myBet.payout > 0 ? ` → +${m.myBet.payout} KP` : ""}
                      </div>
                    )}
                  </div>

                  {m.status === "OPEN" && (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-code text-[11px] text-[#9A968C]">
                        Bahis miktarı:
                      </span>
                      {[50, 100, 250, 500].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() =>
                            setBetAmounts((p) => ({ ...p, [m.id]: amt }))
                          }
                          className={`px-2.5 py-1 font-mono-code text-xs border cursor-pointer ${
                            selectedAmount === amt
                              ? "bg-[#ECE9E1] text-[#0E0E0D] border-[#ECE9E1] font-semibold"
                              : "border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1]"
                          }`}
                        >
                          {amt} KP
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="space-y-2">
                    {m.options.map((opt) => {
                      const pct =
                        m.totalPool > 0
                          ? Math.round((opt.pool / m.totalPool) * 100)
                          : 0;
                      const isMine = m.myBet?.optionId === opt.id;
                      const isWinner = m.winningOptionId === opt.id;
                      const impact =
                        m.status === "OPEN" && !m.myBet
                          ? previewBetImpact(
                              m.options.map((o) => ({ id: o.id, label: o.label })),
                              m.options.flatMap((o) =>
                                o.pool > 0
                                  ? [{ optionId: o.id, amount: o.pool }]
                                  : []
                              ),
                              opt.id,
                              selectedAmount
                            )
                          : null;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={m.status !== "OPEN"}
                          onClick={() => handlePlaceBet(m.id, opt.id)}
                          className={`w-full relative overflow-hidden p-3.5 border text-left transition ${
                            m.status === "OPEN" ? "cursor-pointer" : "cursor-default"
                          } ${
                            isWinner
                              ? "border-emerald-400 bg-emerald-500/10"
                              : isMine
                              ? "border-[#E52E2D]"
                              : "border-[#ECE9E1]/15 hover:border-[#ECE9E1]/40"
                          }`}
                        >
                          <div
                            className="absolute inset-y-0 left-0 bg-[#ECE9E1]/10 transition-all"
                            style={{ width: `${pct}%` }}
                          />
                          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs sm:text-sm">
                            <span className="text-[#ECE9E1] font-medium flex items-center gap-2 min-w-0 break-words">
                              {isMine && <Check className="w-3.5 h-3.5 text-[#E52E2D] shrink-0" />}
                              {isWinner && <Trophy className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                              <span className="break-words">{opt.label}</span>
                            </span>
                            <div className="font-mono-code text-xs text-[#9A968C] shrink-0 text-left sm:text-right">
                              <span className="text-[#ECE9E1] font-semibold">
                                {opt.multiplier}x
                              </span>{" "}
                              · {pct}% ({opt.pool} KP)
                              {impact && (
                                <span className="block text-[10px] text-amber-300/90">
                                  {selectedAmount} KP ile: {impact.afterMultiplier}x → tahmini {impact.estimatedPayout} KP
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Kulis Sohbeti */}
                  <div className="pt-3 border-t border-[#ECE9E1]/10 space-y-2">
                    {m.comments.slice(0, 4).map((c) => (
                      <div key={c.id} className="text-xs text-[#9A968C]">
                        <strong className="text-[#ECE9E1]">{c.author.name}:</strong>{" "}
                        {c.content}
                      </div>
                    ))}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentInputs[m.id] || ""}
                        onChange={(e) =>
                          setCommentInputs((p) => ({
                            ...p,
                            [m.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddComment(m.id);
                          }
                        }}
                        placeholder="Kulis yorumu bırak..."
                        className="input-club py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddComment(m.id)}
                        className="btn-ghost py-1.5 px-3 text-xs shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: LEADERBOARD */}
      {tab === "leaderboard" && (
        <div className="club-card p-6 overflow-x-auto">
          <table className="w-full min-w-[580px] text-sm text-left">
            <thead>
              <tr className="border-b border-[#ECE9E1]/15 font-mono-code text-[11px] uppercase text-[#9A968C]">
                <th className="py-2.5 pr-4">#</th>
                <th className="py-2.5 pr-4">Oyuncu</th>
                <th className="py-2.5 pr-4">Görev</th>
                <th className="py-2.5 pr-4">Tutan Tahmin</th>
                <th className="py-2.5 pr-4">Kumar Net</th>
                <th className="py-2.5 text-right">KIKI Puanı</th>
              </tr>
            </thead>
            <tbody>
              {missionsData.leaderboard.map((u) => {
                const casinoNet = u.casinoNet ?? 0;
                const casinoPlays = u.casinoPlays ?? 0;
                return (
                <tr
                  key={u.id}
                  className={`border-b border-[#ECE9E1]/10 ${
                    u.id === session?.user?.id ? "bg-[#1C1C19]" : ""
                  }`}
                >
                  <td className="py-3 pr-4 font-mono-code text-xs text-[#9A968C]">
                    {u.rank === 1 ? "★ 01" : String(u.rank).padStart(2, "0")}
                  </td>
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        name={u.name}
                        avatarUrl={u.avatarUrl}
                        size="xs"
                        is2025Member={u.is2025Member}
                      />
                      <span className="font-medium text-[#ECE9E1]">{u.name}</span>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-mono-code text-xs text-[#9A968C]">
                    {u.completedMissions}
                  </td>
                  <td className="py-3 pr-4 font-mono-code text-xs text-[#9A968C]">
                    {u.wonBetsCount}
                  </td>
                  <td className="py-3 pr-4 font-mono-code text-xs">
                    {casinoPlays === 0 ? (
                      <span className="text-[#9A968C]">—</span>
                    ) : (
                      <span
                        className={
                          casinoNet > 0
                            ? "text-emerald-300 font-semibold"
                            : casinoNet < 0
                            ? "text-[#f7a8a8]"
                            : "text-[#9A968C]"
                        }
                      >
                        {casinoNet > 0 ? `+${casinoNet.toLocaleString()}` : casinoNet.toLocaleString()} KP{" "}
                        <span className="opacity-70">({casinoPlays} el)</span>
                      </span>
                    )}
                  </td>
                  <td className="py-3 text-right font-mono-code font-bold text-[#ECE9E1]">
                    {u.kikiPoints.toLocaleString()} KP
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: LIVE CASINO TABLE */}
      {tab === "casino" && (
        <LiveCasinoPanel
          onPointsChange={(pts) => {
            setMyPoints((prev) => {
              if (prev !== pts) {
                fetchAll();
              }
              return pts;
            });
          }}
        />
      )}
    </div>
  );
}

export default function GamesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="spinner" />
        </div>
      }
    >
      <GamesContent />
    </Suspense>
  );
}
