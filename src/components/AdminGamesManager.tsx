"use client";

import { useEffect, useState } from "react";
import {
  Bell,
  Check,
  Coins,
  Dices,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Zap,
} from "lucide-react";
import { CASINO_GAME_META, CasinoGameType, CasinoLimitsMap, DEFAULT_CASINO_LIMITS } from "@/lib/casinoEngine";
import { FLASH_MISSION_PRESETS, FlashMissionData } from "@/lib/flashMission";
import { LedgerEntryItem } from "@/lib/pointsLedger";

interface MissionTemplateItem {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  points: number;
  phase: string;
  needsTarget?: boolean;
  isApproved: boolean;
  createdBy: { id: string; name: string } | null;
  _count: { assignments: number };
}

interface AuditUserItem {
  id: string;
  name: string;
  email: string;
  isAdmin: boolean;
  kikiPoints: number;
  baseStart: number;
  missionsNet: number;
  flashMissionsTotal: number;
  boardBonus: number;
  predictionsNet: number;
  casinoNet: number;
  casinoPlays: number;
  expectedWithoutCasino: number;
  recentLedger: LedgerEntryItem[];
}

interface PredictionMarketAdmin {
  id: string;
  question: string;
  status: string;
  winningOptionId: string | null;
  totalPool: number;
  options: { id: string; label: string; pool: number }[];
}

export default function AdminGamesManager({
  onFlash,
}: {
  onFlash: (msg: string) => void;
}) {
  const [prizeTitle, setPrizeTitle] = useState("");
  const [prizeDesc, setPrizeDesc] = useState("");
  const [missionsLive, setMissionsLive] = useState(false);
  const [templates, setTemplates] = useState<MissionTemplateItem[]>([]);
  const [markets, setMarkets] = useState<PredictionMarketAdmin[]>([]);

  const [mTitle, setMTitle] = useState("");
  const [mDesc, setMDesc] = useState("");
  const [mDiff, setMDiff] = useState("MEDIUM");
  const [mPhase, setMPhase] = useState("PARTY");
  const [mNeedsTarget, setMNeedsTarget] = useState(false);
  const [editingTplId, setEditingTplId] = useState<string | null>(null);
  const [editTpl, setEditTpl] = useState({
    title: "",
    description: "",
    phase: "PARTY",
    points: 180,
    needsTarget: false,
  });

  const [qText, setQText] = useState("");
  const [qOpts, setQOpts] = useState("Seçenek A, Seçenek B, Seçenek C");

  const [activeFlash, setActiveFlash] = useState<FlashMissionData | null>(null);
  const [fTitle, setFTitle] = useState(FLASH_MISSION_PRESETS[0].title);
  const [fDesc, setFDesc] = useState(FLASH_MISSION_PRESETS[0].description);
  const [fDuration, setFDuration] = useState(FLASH_MISSION_PRESETS[0].durationMinutes);
  const [fReward, setFReward] = useState(FLASH_MISSION_PRESETS[0].rewardPoints);
  const [fMaxWinners, setFMaxWinners] = useState(FLASH_MISSION_PRESETS[0].maxWinners);
  const [launchingFlash, setLaunchingFlash] = useState(false);

  const [pushTitle, setPushTitle] = useState("KIKI ’27 Duyuru");
  const [pushBody, setPushBody] = useState("");
  const [pushBusy, setPushBusy] = useState(false);

  const [casinoLimits, setCasinoLimits] = useState<CasinoLimitsMap>(
    DEFAULT_CASINO_LIMITS
  );
  const [savingLimits, setSavingLimits] = useState(false);

  const [auditUsers, setAuditUsers] = useState<AuditUserItem[]>([]);
  const [auditSearch, setAuditSearch] = useState("");
  const [editPoints, setEditPoints] = useState<Record<string, string>>({});
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [pointsBusyId, setPointsBusyId] = useState<string | null>(null);

  const load = async () => {
    const [mRes, pRes, fRes, ptRes] = await Promise.all([
      fetch("/api/admin/2026/missions"),
      fetch("/api/games/predictions"),
      fetch("/api/games/flash-mission", { cache: "no-store" }),
      fetch("/api/admin/2026/points", { cache: "no-store" }),
    ]);
    if (mRes.ok) {
      const md = await mRes.json();
      setPrizeTitle(md.gamesPrizeTitle || "");
      setPrizeDesc(md.gamesPrizeDescription || "");
      setMissionsLive(Boolean(md.missionsLiveMode));
      setTemplates(md.templates || []);
    }
    if (pRes.ok) {
      const pd = await pRes.json();
      setMarkets(pd.markets || []);
    }
    if (fRes.ok) {
      const fd = await fRes.json();
      setActiveFlash(fd.activeMission || null);
    }
    if (ptRes.ok) {
      const ptd = await ptRes.json();
      const loadedUsers: AuditUserItem[] = ptd.users || [];
      setAuditUsers(loadedUsers);
      const draft: Record<string, string> = {};
      for (const u of loadedUsers) {
        draft[u.id] = String(u.kikiPoints);
      }
      setEditPoints(draft);
      if (ptd.casinoLimits) {
        setCasinoLimits(ptd.casinoLimits);
      }
    }
  };

  useEffect(() => {
    load();
  }, []);

  const savePrize = async () => {
    const res = await fetch("/api/admin/2026/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        gamesPrizeTitle: prizeTitle,
        gamesPrizeDescription: prizeDesc,
      }),
    });
    if (res.ok) onFlash("Büyük ödül güncellendi.");
  };

  const toggleLiveMissions = async () => {
    const res = await fetch("/api/admin/2026/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "toggle_live" }),
    });
    if (res.ok) {
      onFlash("Görev modu değiştirildi.");
      load();
    }
  };

  const addMission = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/2026/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create",
        title: mTitle,
        description: mDesc,
        difficulty: mDiff,
        phase: mPhase,
        needsTarget: mNeedsTarget,
        points: mDiff === "EASY" ? 120 : mDiff === "CHAOS" ? 260 : 180,
      }),
    });
    if (res.ok) {
      setMTitle("");
      setMDesc("");
      setMNeedsTarget(false);
      onFlash("Görev eklendi.");
      load();
    }
  };

  const approveMission = async (templateId: string, phase?: "PREPARTY" | "PARTY") => {
    const res = await fetch("/api/admin/2026/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "approve", templateId, phase }),
    });
    if (res.ok) {
      onFlash(
        phase === "PREPARTY"
          ? "Görev Parti Öncesi (PREPARTY) havuzuna onaylandı!"
          : "Görev Parti Gecesi (PARTY) havuzuna onaylandı!"
      );
      load();
    }
  };

  const saveEditedMission = async (templateId: string, alsoApprove: boolean) => {
    const res = await fetch("/api/admin/2026/missions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update",
        templateId,
        title: editTpl.title,
        description: editTpl.description,
        phase: editTpl.phase,
        points: editTpl.points,
        needsTarget: editTpl.needsTarget,
        ...(alsoApprove ? { isApproved: true } : {}),
      }),
    });
    if (res.ok) {
      setEditingTplId(null);
      onFlash(alsoApprove ? "Görev güncellendi ve onaylandı." : "Görev güncellendi.");
      load();
    }
  };

  const addMarket = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/games/predictions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question: qText,
        options: qOpts.split(",").map((s) => s.trim()).filter(Boolean),
      }),
    });
    if (res.ok) {
      setQText("");
      onFlash("Yeni iddia sorusu açıldı.");
      load();
    }
  };

  const resolveMarket = async (marketId: string, winningOptionId: string) => {
    if (!confirm("Bu seçeneği kazanan ilan edip puanları dağıtmak istiyor musun?"))
      return;
    const res = await fetch(`/api/games/predictions/${marketId}/resolve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "RESOLVED", winningOptionId }),
    });
    if (res.ok) {
      onFlash("Tahmin sonuçlandırıldı, kazananlara KP dağıtıldı.");
      load();
    }
  };

  const launchFlashMission = async (e: React.FormEvent) => {
    e.preventDefault();
    setLaunchingFlash(true);
    try {
      const res = await fetch("/api/games/flash-mission", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "launch",
          title: fTitle,
          description: fDesc,
          durationMinutes: fDuration,
          rewardPoints: fReward,
          maxWinners: fMaxWinners,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        onFlash(d.error || "Flaş görev başlatılamadı.");
        return;
      }
      setActiveFlash(d.activeMission || null);
      onFlash("⚡ Flaş görev başlatıldı ve herkese push/uygulama bildirimi gitti!");
    } finally {
      setLaunchingFlash(false);
    }
  };

  const closeFlashMission = async () => {
    const res = await fetch("/api/games/flash-mission", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "close" }),
    });
    if (res.ok) {
      setActiveFlash(null);
      onFlash("Aktif flaş görev kapatıldı.");
    }
  };

  const sendPushBroadcast = async (testSelfOnly: boolean) => {
    if (!pushBody.trim()) {
      onFlash("Lütfen bildirim mesajı yaz.");
      return;
    }
    setPushBusy(true);
    try {
      const res = await fetch("/api/admin/2026/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pushTitle.trim() || "KIKI ’27",
          body: pushBody.trim(),
          url: "/",
          testSelfOnly,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        onFlash(d.error || "Push bildirimi gönderilemedi.");
        return;
      }
      onFlash(
        `Push bildirimi gönderildi: ${d.sent} cihaza ulaştı (temizlenen eski kayıt: ${d.cleaned}).`
      );
      if (!testSelfOnly) setPushBody("");
    } finally {
      setPushBusy(false);
    }
  };

  const saveCasinoLimits = async () => {
    setSavingLimits(true);
    try {
      const res = await fetch("/api/admin/2026/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ casinoLimits }),
      });
      if (res.ok) {
        onFlash("Oyun min/max bahis limitleri güncellendi.");
        load();
      }
    } finally {
      setSavingLimits(false);
    }
  };

  const handleSetUserPoints = async (userId: string) => {
    setPointsBusyId(userId);
    try {
      const val = Number(editPoints[userId]);
      const res = await fetch("/api/admin/2026/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set", userId, kikiPoints: val }),
      });
      if (res.ok) {
        onFlash("Kullanıcının KP bakiyesi güncellendi.");
        await load();
      }
    } finally {
      setPointsBusyId(null);
    }
  };

  const handleResetUserCasino = async (userId: string, name: string) => {
    if (!confirm(`${name} için kumar kazanç/kayıpları temizlenip görev puanları korunsun mu?`))
      return;
    setPointsBusyId(userId);
    try {
      const res = await fetch("/api/admin/2026/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_user_casino", userId }),
      });
      if (res.ok) {
        onFlash(`${name} için kumar puanları sıfırlandı, görev puanları korundu.`);
        await load();
      }
    } finally {
      setPointsBusyId(null);
    }
  };

  const handleResetAllCasino = async () => {
    if (
      !confirm(
        "TÜM kullanıcıların kumardan kazandığı/kaybettiği KP farkları sıfırlansın ve sadece başlangıç 1000 KP + görev/flaş/iddia bakiyeleri kalsın mı?"
      )
    )
      return;
    setPointsBusyId("ALL");
    try {
      const res = await fetch("/api/admin/2026/points", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_all_casino" }),
      });
      const d = await res.json();
      if (res.ok) {
        onFlash(
          `${d.updatedCount} kullanıcının kumar puanları temizlendi; görev puanları korundu.`
        );
        await load();
      }
    } finally {
      setPointsBusyId(null);
    }
  };

  const pendingTemplates = templates.filter((t) => !t.isApproved);
  const approvedTemplates = templates.filter((t) => t.isApproved);

  const filteredAuditUsers = auditUsers.filter((u) => {
    const q = auditSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 mt-6">
      {/* SYNCHRONIZED FLASH MISSIONS & PHONE PUSH BROADCAST */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="club-card p-6 space-y-4 border border-[#FACC15]/40">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#ECE9E1] flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#FACC15]" />
              Anlık Flaş Görev Başlat (Herkese Aynı Anda)
            </h2>
            {activeFlash && activeFlash.isActive && (
              <button
                type="button"
                onClick={closeFlashMission}
                className="text-[11px] font-mono-code px-2.5 py-1 border border-[#E52E2D]/60 text-[#f7a8a8] cursor-pointer"
              >
                Aktifi Bitir ({activeFlash.claims.length}/{activeFlash.maxWinners})
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FLASH_MISSION_PRESETS.map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => {
                  setFTitle(p.title);
                  setFDesc(p.description);
                  setFDuration(p.durationMinutes);
                  setFReward(p.rewardPoints);
                  setFMaxWinners(p.maxWinners);
                }}
                className="text-[11px] font-mono-code px-2 py-1 border border-[#ECE9E1]/20 hover:border-[#FACC15] text-[#ECE9E1] cursor-pointer"
              >
                {p.title} (+{p.rewardPoints})
              </button>
            ))}
          </div>

          <form onSubmit={launchFlashMission} className="space-y-2.5">
            <input
              type="text"
              value={fTitle}
              onChange={(e) => setFTitle(e.target.value)}
              placeholder="Flaş görev başlığı..."
              className="input-club text-xs"
              required
            />
            <textarea
              value={fDesc}
              onChange={(e) => setFDesc(e.target.value)}
              rows={2}
              placeholder="Herkese düşecek kısa görev açıklaması..."
              className="input-club text-xs resize-none"
              required
            />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block font-mono-code text-[10px] text-[#9A968C] mb-1">
                  Süre (dk)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={fDuration}
                  onChange={(e) => setFDuration(Number(e.target.value) || 10)}
                  className="input-club text-xs"
                />
              </div>
              <div>
                <label className="block font-mono-code text-[10px] text-[#9A968C] mb-1">
                  Ödül (KP)
                </label>
                <input
                  type="number"
                  min={20}
                  max={1000}
                  value={fReward}
                  onChange={(e) => setFReward(Number(e.target.value) || 150)}
                  className="input-club text-xs"
                />
              </div>
              <div>
                <label className="block font-mono-code text-[10px] text-[#9A968C] mb-1">
                  İlk Kaç Kişi
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={fMaxWinners}
                  onChange={(e) => setFMaxWinners(Number(e.target.value) || 3)}
                  className="input-club text-xs"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={launchingFlash}
              className="btn-neon w-full py-2.5 text-xs flex items-center justify-center gap-1.5"
            >
              {launchingFlash ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Zap className="w-3.5 h-3.5" />
              )}
              <span>
                {launchingFlash
                  ? "Başlatılıyor..."
                  : "Flaş Görevi Başlat & Bildirim Gönder"}
              </span>
            </button>
          </form>
        </div>

        <div className="club-card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#ECE9E1] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#E52E2D]" />
            Telefonlara Anlık Push Bildirim Gönder
          </h2>
          <p className="text-xs text-[#9A968C]">
            Bildirim izni vermiş Android ve Ana Ekrana eklenmiş iPhone’ların kilit ekranına doğrudan bildirim düşer.
          </p>
          <input
            type="text"
            value={pushTitle}
            onChange={(e) => setPushTitle(e.target.value)}
            placeholder="Bildirim başlığı..."
            className="input-club text-xs"
          />
          <textarea
            value={pushBody}
            onChange={(e) => setPushBody(e.target.value)}
            rows={2}
            placeholder="Örn: 5 dk içinde terasta yılbaşı çekilişi başlıyor!"
            className="input-club text-xs resize-none"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={pushBusy}
              onClick={() => sendPushBroadcast(false)}
              className="btn-neon text-xs py-2.5 px-4 flex-1 flex items-center justify-center gap-1.5"
            >
              {pushBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Tüm İzinli Telefonlara Gönder</span>
            </button>
            <button
              type="button"
              disabled={pushBusy}
              onClick={() => sendPushBroadcast(true)}
              className="btn-ghost text-xs py-2.5 px-3"
            >
              Kendime Test Et
            </button>
          </div>
        </div>
      </div>

      {/* PRIZE CONFIG */}
      <div className="club-card-crimson p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display font-bold text-lg text-[#ECE9E1] flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#E52E2D]" />
            Oyunlar Büyük Ödülü & Gizli Görev Fazı
          </h2>
          <button
            type="button"
            onClick={toggleLiveMissions}
            className={`px-3.5 py-1.5 font-mono-code text-xs border cursor-pointer ${
              missionsLive
                ? "bg-[#E52E2D] border-[#E52E2D] text-white"
                : "border-[#ECE9E1]/25 text-[#ECE9E1]"
            }`}
          >
            {missionsLive
              ? "GECE GÖREVLERİ: AKTİF"
              : "MOD: PARTİ ÖNCESİ ISINMA"}
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={prizeTitle}
            onChange={(e) => setPrizeTitle(e.target.value)}
            placeholder="Büyük Ödül başlığı..."
            className="input-club text-sm"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={prizeDesc}
              onChange={(e) => setPrizeDesc(e.target.value)}
              placeholder="Ödül açıklaması..."
              className="input-club text-sm flex-1"
            />
            <button
              type="button"
              onClick={savePrize}
              className="btn-chrome text-xs px-4 shrink-0"
            >
              Kaydet
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* MISSIONS MANAGER */}
        <div className="club-card p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-[#ECE9E1]">
            Gizli Görev Havuzu ({templates.length})
          </h3>
          <form onSubmit={addMission} className="space-y-2.5">
            <input
              type="text"
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              placeholder="Görev başlığı..."
              className="input-club text-xs"
              required
            />
            <textarea
              value={mDesc}
              onChange={(e) => setMDesc(e.target.value)}
              rows={2}
              placeholder="Açıklama..."
              className="input-club text-xs resize-none"
              required
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={mPhase}
                onChange={(e) => setMPhase(e.target.value)}
                className="input-club text-xs flex-1 min-w-[110px]"
              >
                <option value="PREPARTY">PREPARTY</option>
                <option value="PARTY">PARTY</option>
              </select>
              <select
                value={mDiff}
                onChange={(e) => setMDiff(e.target.value)}
                className="input-club text-xs flex-1 min-w-[130px]"
              >
                <option value="EASY">EASY (120 KP)</option>
                <option value="MEDIUM">MEDIUM (180 KP)</option>
                <option value="CHAOS">CHAOS (260 KP)</option>
              </select>
              <button type="submit" className="btn-chrome px-3 text-xs shrink-0">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <label className="flex items-center gap-2 text-[11px] text-[#9A968C] cursor-pointer">
              <input
                type="checkbox"
                checked={mNeedsTarget}
                onChange={(e) => setMNeedsTarget(e.target.checked)}
                className="accent-[#E52E2D]"
              />
              Rastgele hedef kişi atasın
            </label>
          </form>

          {pendingTemplates.length > 0 && (
            <div className="p-3.5 border border-amber-400/50 bg-amber-500/10 space-y-2.5">
              <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-amber-300">
                ⏳ Onay Bekleyen Görev Önerileri ({pendingTemplates.length})
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {pendingTemplates.map((t) => {
                  const isEditing = editingTplId === t.id;
                  return (
                    <div
                      key={t.id}
                      className="p-3 bg-[#0E0E0D] border border-amber-400/30 space-y-2 text-xs"
                    >
                      {isEditing ? (
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={editTpl.title}
                            onChange={(e) =>
                              setEditTpl((p) => ({ ...p, title: e.target.value }))
                            }
                            className="input-club text-xs"
                          />
                          <textarea
                            value={editTpl.description}
                            onChange={(e) =>
                              setEditTpl((p) => ({
                                ...p,
                                description: e.target.value,
                              }))
                            }
                            rows={3}
                            className="input-club text-xs resize-y"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={editTpl.phase}
                              onChange={(e) =>
                                setEditTpl((p) => ({ ...p, phase: e.target.value }))
                              }
                              className="input-club text-xs w-28"
                            >
                              <option value="PREPARTY">PREPARTY</option>
                              <option value="PARTY">PARTY</option>
                            </select>
                            <input
                              type="number"
                              value={editTpl.points}
                              onChange={(e) =>
                                setEditTpl((p) => ({
                                  ...p,
                                  points: Number(e.target.value) || 150,
                                }))
                              }
                              className="input-club text-xs w-20"
                            />
                            <label className="flex items-center gap-1.5 text-[11px] text-[#9A968C]">
                              <input
                                type="checkbox"
                                checked={editTpl.needsTarget}
                                onChange={(e) =>
                                  setEditTpl((p) => ({
                                    ...p,
                                    needsTarget: e.target.checked,
                                  }))
                                }
                              />
                              Hedef kişi
                            </label>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEditedMission(t.id, true)}
                              className="btn-neon px-3 py-1 text-[11px]"
                            >
                              Kaydet &amp; Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingTplId(null)}
                              className="btn-ghost px-3 py-1 text-[11px]"
                            >
                              Vazgeç
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-[#ECE9E1]">
                                {t.title}{" "}
                                <span className="font-mono-code text-[10px] text-amber-300">
                                  [{t.phase} · {t.points} KP]
                                </span>
                              </div>
                              {t.createdBy?.name && (
                                <div className="font-mono-code text-[10px] text-[#9A968C]">
                                  Öneren: {t.createdBy.name}
                                </div>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                await fetch("/api/admin/2026/missions", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    action: "delete",
                                    templateId: t.id,
                                  }),
                                });
                                load();
                              }}
                              className="p-1 text-[#9A968C] hover:text-[#E52E2D] cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-[11px] text-[#9A968C] whitespace-pre-wrap break-words leading-relaxed">
                            {t.description}
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => approveMission(t.id, "PARTY")}
                              className="px-2.5 py-1 bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10px] font-mono-code cursor-pointer"
                            >
                              ✓ Geceye Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() => approveMission(t.id, "PREPARTY")}
                              className="px-2.5 py-1 bg-amber-500/15 border border-amber-400/50 text-amber-200 text-[10px] font-mono-code cursor-pointer"
                            >
                              ✓ Şimdiye (Isınma) Onayla
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTplId(t.id);
                                setEditTpl({
                                  title: t.title,
                                  description: t.description,
                                  phase: t.phase,
                                  points: t.points,
                                  needsTarget: Boolean(t.needsTarget),
                                });
                              }}
                              className="px-2.5 py-1 border border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1] text-[10px] font-mono-code cursor-pointer"
                            >
                              Düzenle
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="max-h-72 overflow-y-auto space-y-2 pt-2 border-t border-[#ECE9E1]/10">
            <div className="font-mono-code text-[10px] uppercase text-[#9A968C]">
              Onaylı Aktif Havuz ({approvedTemplates.length})
            </div>
            {approvedTemplates.map((t) => {
              const isEditing = editingTplId === t.id;
              return (
                <div
                  key={t.id}
                  className="p-2.5 bg-[#0E0E0D] border border-[#ECE9E1]/10 space-y-2 text-xs"
                >
                  {isEditing ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editTpl.title}
                        onChange={(e) =>
                          setEditTpl((p) => ({ ...p, title: e.target.value }))
                        }
                        className="input-club text-xs"
                      />
                      <textarea
                        value={editTpl.description}
                        onChange={(e) =>
                          setEditTpl((p) => ({ ...p, description: e.target.value }))
                        }
                        rows={3}
                        className="input-club text-xs resize-y"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={editTpl.phase}
                          onChange={(e) =>
                            setEditTpl((p) => ({ ...p, phase: e.target.value }))
                          }
                          className="input-club text-xs w-28"
                        >
                          <option value="PREPARTY">PREPARTY</option>
                          <option value="PARTY">PARTY</option>
                        </select>
                        <input
                          type="number"
                          value={editTpl.points}
                          onChange={(e) =>
                            setEditTpl((p) => ({
                              ...p,
                              points: Number(e.target.value) || 150,
                            }))
                          }
                          className="input-club text-xs w-20"
                        />
                        <button
                          type="button"
                          onClick={() => saveEditedMission(t.id, false)}
                          className="btn-chrome px-3 py-1 text-[11px]"
                        >
                          Kaydet
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingTplId(null)}
                          className="btn-ghost px-3 py-1 text-[11px]"
                        >
                          İptal
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[#ECE9E1]">
                          {t.title}{" "}
                          <span className="font-mono-code text-[10px] text-[#9A968C]">
                            [{t.phase} · {t.points} KP]
                          </span>
                        </div>
                        <div className="text-[11px] text-[#9A968C] whitespace-pre-wrap break-words">
                          {t.description}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTplId(t.id);
                            setEditTpl({
                              title: t.title,
                              description: t.description,
                              phase: t.phase,
                              points: t.points,
                              needsTarget: Boolean(t.needsTarget),
                            });
                          }}
                          className="px-1.5 py-0.5 border border-[#ECE9E1]/15 text-[10px] font-mono-code text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
                        >
                          Düzenle
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch("/api/admin/2026/missions", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                action: "delete",
                                templateId: t.id,
                              }),
                            });
                            load();
                          }}
                          className="p-1 text-[#9A968C] hover:text-[#E52E2D] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* PREDICTION MARKETS MANAGER */}
        <div className="club-card p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-[#ECE9E1]">
            İddia Borsası Soruları ({markets.length})
          </h3>
          <form onSubmit={addMarket} className="space-y-2.5">
            <input
              type="text"
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Yeni iddia sorusu..."
              className="input-club text-xs"
              required
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={qOpts}
                onChange={(e) => setQOpts(e.target.value)}
                placeholder="Virgülle seçenekler"
                className="input-club text-xs flex-1"
                required
              />
              <button type="submit" className="btn-chrome px-3 text-xs shrink-0">
                Aç
              </button>
            </div>
          </form>

          <div className="max-h-72 overflow-y-auto space-y-2.5 pt-2 border-t border-[#ECE9E1]/10">
            {markets.map((m) => (
              <div
                key={m.id}
                className="p-3 bg-[#0E0E0D] border border-[#ECE9E1]/10 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-[#ECE9E1]">{m.question}</div>
                    <div className="font-mono-code text-[10px] text-[#9A968C]">
                      {m.status} · Havuz: {m.totalPool} KP
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/games/predictions/${m.id}`, {
                        method: "DELETE",
                      });
                      load();
                    }}
                    className="text-[#9A968C] hover:text-[#E52E2D] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {m.status !== "RESOLVED" && (
                  <div className="flex flex-wrap gap-1.5">
                    {m.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => resolveMarket(m.id, opt.id)}
                        className="px-2 py-1 border border-[#ECE9E1]/20 hover:border-emerald-400 text-[10px] text-[#ECE9E1] cursor-pointer"
                      >
                        Kazanan: {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CASINO BET LIMITS PER GAME */}
      <div className="club-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#ECE9E1] flex items-center gap-2">
              <Dices className="w-4 h-4 text-[#E52E2D]" />
              Canlı Masa Bahis Limitleri (Min / Max KP)
            </h2>
            <p className="text-xs text-[#9A968C] mt-0.5">
              Görevlerin gölgede kalmaması için her oyunun alt ve üst bahis sınırını buradan belirleyebilirsin.
            </p>
          </div>
          <button
            type="button"
            disabled={savingLimits}
            onClick={saveCasinoLimits}
            className="btn-chrome text-xs px-4 py-2 flex items-center gap-1.5"
          >
            {savingLimits && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Limitleri Kaydet</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {(["ROULETTE", "BLACKJACK", "WHEEL"] as CasinoGameType[]).map(
            (gt) => (
              <div
                key={gt}
                className="p-4 bg-[#0E0E0D] border border-[#ECE9E1]/15 space-y-3"
              >
                <div className="font-mono-code text-xs font-bold text-[#ECE9E1]">
                  {CASINO_GAME_META[gt].labelTr}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-mono-code text-[10px] text-[#9A968C] mb-1">
                      Min KP
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={5000}
                      value={casinoLimits[gt].min}
                      onChange={(e) => {
                        const minVal = Math.max(1, Number(e.target.value) || 1);
                        setCasinoLimits((prev) => ({
                          ...prev,
                          [gt]: {
                            min: minVal,
                            max: Math.max(minVal, prev[gt].max),
                          },
                        }));
                      }}
                      className="input-club text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-mono-code text-[10px] text-[#9A968C] mb-1">
                      Max KP
                    </label>
                    <input
                      type="number"
                      min={casinoLimits[gt].min}
                      max={5000}
                      value={casinoLimits[gt].max}
                      onChange={(e) => {
                        const maxVal = Math.max(
                          casinoLimits[gt].min,
                          Number(e.target.value) || casinoLimits[gt].min
                        );
                        setCasinoLimits((prev) => ({
                          ...prev,
                          [gt]: { ...prev[gt], max: maxVal },
                        }));
                      }}
                      className="input-club text-xs"
                    />
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* KP AUDIT & ECONOMY CONTROL */}
      <div className="club-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#ECE9E1] flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#FACC15]" />
              KP &amp; Ekonomi Denetimi ({auditUsers.length} Hesap)
            </h2>
            <p className="text-xs text-[#9A968C] mt-0.5">
              Herkesin parasının nereden geldiğini gör, test bakiyelerini düzenle veya kumar kazançlarını sıfırla.
            </p>
          </div>
          <button
            type="button"
            disabled={pointsBusyId !== null}
            onClick={handleResetAllCasino}
            className="btn-neon text-xs px-4 py-2 flex items-center gap-1.5"
          >
            {pointsBusyId === "ALL" ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" />
            )}
            <span>Tüm Kumar Paralarını Sıfırla (Görevler Kalsın)</span>
          </button>
        </div>

        <input
          type="text"
          value={auditSearch}
          onChange={(e) => setAuditSearch(e.target.value)}
          placeholder="İsim veya e-posta ara..."
          className="input-club text-xs"
        />

        <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
          {filteredAuditUsers.map((u) => {
            const expanded = expandedUserId === u.id;
            const isBusy = pointsBusyId === u.id;
            return (
              <div
                key={u.id}
                className="p-3.5 bg-[#0E0E0D] border border-[#ECE9E1]/15 space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#ECE9E1] flex items-center gap-2">
                      <span>{u.name}</span>
                      {u.isAdmin && (
                        <span className="font-mono-code text-[9px] px-1.5 py-0.5 border border-[#E52E2D]/50 text-[#E52E2D]">
                          ADMIN
                        </span>
                      )}
                    </div>
                    <div className="font-mono-code text-[10px] text-[#9A968C] flex flex-wrap gap-2 mt-1">
                      <span>Başlangıç: {u.baseStart}</span>
                      <span>
                        · Görev: {u.missionsNet >= 0 ? `+${u.missionsNet}` : u.missionsNet}
                      </span>
                      <span>· Flaş: +{u.flashMissionsTotal}</span>
                      <span>
                        · İddia:{" "}
                        {u.predictionsNet >= 0
                          ? `+${u.predictionsNet}`
                          : u.predictionsNet}
                      </span>
                      <span>· Pano: +{u.boardBonus}</span>
                      <span
                        className={
                          u.casinoNet > 0
                            ? "text-emerald-300"
                            : u.casinoNet < 0
                            ? "text-[#f7a8a8]"
                            : ""
                        }
                      >
                        · Kumar ({u.casinoPlays} el):{" "}
                        {u.casinoNet >= 0 ? `+${u.casinoNet}` : u.casinoNet}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min={0}
                      value={editPoints[u.id] ?? String(u.kikiPoints)}
                      onChange={(e) =>
                        setEditPoints((prev) => ({
                          ...prev,
                          [u.id]: e.target.value,
                        }))
                      }
                      className="input-club w-24 text-xs py-1 px-2 text-right font-mono-code"
                      aria-label={`${u.name} KP`}
                    />
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSetUserPoints(u.id)}
                      className="btn-chrome text-[11px] py-1 px-2.5"
                    >
                      {isBusy ? "..." : "Kaydet"}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleResetUserCasino(u.id, u.name)}
                      className="btn-ghost text-[11px] py-1 px-2"
                      title={`Kumarı sıfırla → ${u.expectedWithoutCasino} KP`}
                    >
                      Kumarı Sil ({u.expectedWithoutCasino})
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUserId(expanded ? null : u.id)
                      }
                      className="btn-ghost text-[11px] py-1 px-2 flex items-center gap-1"
                    >
                      <History className="w-3 h-3" />
                      <span>{u.recentLedger.length}</span>
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="pt-2 border-t border-[#ECE9E1]/10 space-y-1">
                    {u.recentLedger.length === 0 ? (
                      <div className="text-[11px] text-[#9A968C]">
                        Henüz KP hareketi yok (1.000 KP başlangıç).
                      </div>
                    ) : (
                      u.recentLedger.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 text-[11px] font-mono-code py-0.5"
                        >
                          <span className="text-[#ECE9E1] truncate">
                            [{item.kind}] {item.label}
                          </span>
                          <span
                            className={`shrink-0 font-bold ${
                              item.delta > 0
                                ? "text-emerald-300"
                                : item.delta < 0
                                ? "text-[#f7a8a8]"
                                : "text-[#9A968C]"
                            }`}
                          >
                            {item.delta > 0 ? `+${item.delta}` : item.delta} KP
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
