"use client";

import { useEffect, useState } from "react";
import { Check, Plus, Trash2, Trophy } from "lucide-react";

interface MissionTemplateItem {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  points: number;
  phase: string;
  isApproved: boolean;
  createdBy: { id: string; name: string } | null;
  _count: { assignments: number };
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

  const [qText, setQText] = useState("");
  const [qOpts, setQOpts] = useState("Seçenek A, Seçenek B, Seçenek C");

  const load = async () => {
    const [mRes, pRes] = await Promise.all([
      fetch("/api/admin/2026/missions"),
      fetch("/api/games/predictions"),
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
        points: mDiff === "EASY" ? 120 : mDiff === "CHAOS" ? 260 : 180,
      }),
    });
    if (res.ok) {
      setMTitle("");
      setMDesc("");
      onFlash("Görev eklendi.");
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

  return (
    <div className="space-y-6 mt-6">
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
            <div className="flex gap-2">
              <select
                value={mPhase}
                onChange={(e) => setMPhase(e.target.value)}
                className="input-club text-xs"
              >
                <option value="PREPARTY">PREPARTY</option>
                <option value="PARTY">PARTY</option>
              </select>
              <select
                value={mDiff}
                onChange={(e) => setMDiff(e.target.value)}
                className="input-club text-xs"
              >
                <option value="EASY">EASY (120 KP)</option>
                <option value="MEDIUM">MEDIUM (180 KP)</option>
                <option value="CHAOS">CHAOS (260 KP)</option>
              </select>
              <button type="submit" className="btn-chrome px-3 text-xs shrink-0">
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          <div className="max-h-64 overflow-y-auto space-y-2 pt-2 border-t border-[#ECE9E1]/10">
            {templates.map((t) => (
              <div
                key={t.id}
                className="p-2.5 bg-[#0E0E0D] border border-[#ECE9E1]/10 flex items-start justify-between gap-2 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#ECE9E1]">
                    {t.title}{" "}
                    <span className="font-mono-code text-[10px] text-[#9A968C]">
                      [{t.phase} · {t.points} KP]
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9A968C]">{t.description}</div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {!t.isApproved && (
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch("/api/admin/2026/missions", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            action: "approve",
                            templateId: t.id,
                          }),
                        });
                        load();
                      }}
                      className="p-1 text-emerald-300 cursor-pointer"
                      title="Onayla"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )}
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
            ))}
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
    </div>
  );
}
