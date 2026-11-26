"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MessageCircle, Music, Sparkles, Trophy, Users } from "lucide-react";
import IllusionOverlay from "@/components/IllusionOverlay";
import { useLanguage } from "@/components/LanguageProvider";

interface ArchivePayload {
  stats: {
    totalLegacyUsers: number;
    ticketsCount: number;
    activatedTicketsCount: number;
    performancesCount: number;
    eventsCount: number;
    tasksCount: number;
  };
  leaderboard: {
    id: string;
    name: string;
    description: string | null;
    creator: { id: string; name: string };
    participants: { id: string; name: string }[];
    totalPoints: number;
    voteCount: number;
    averagePoints: number;
    comments: {
      id: string;
      content: string;
      createdAt: string;
      authorName: string;
    }[];
  }[];
  events2025: {
    id: string;
    name: string;
    description: string | null;
    price: number;
    joiningCount: number;
  }[];
  tasks2025: {
    id: string;
    description: string;
    type: string;
    userName: string;
  }[];
}

export default function Archive2025Page() {
  const { language, t26 } = useLanguage();
  const [data, setData] = useState<ArchivePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [replayIllusion, setReplayIllusion] = useState(false);

  useEffect(() => {
    fetch("/api/archive/2025")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="theme-2025 pb-20">
      {replayIllusion && (
        <div className="relative">
          <IllusionOverlay isActive={replayIllusion} />
          <button
            onClick={() => setReplayIllusion(false)}
            className="fixed bottom-6 right-6 z-[10000] px-5 py-3 rounded-full bg-amber-400 text-black font-bold shadow-2xl cursor-pointer"
          >
            ✕ Exit 2025 Illusion
          </button>
        </div>
      )}

      {/* Sticky Time-Capsule Banner */}
      <div className="sticky top-0 z-40 bg-[#08170d]/90 backdrop-blur-md border-b border-[#f4c430]/35 px-4 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-[#f4c430] font-bold">
            <span>🎄</span>
            <span>KIKI CHRISTMAS EVENT 2025 — READ-ONLY ARCHIVE</span>
          </div>
          <Link
            href="/"
            className="px-4 py-1.5 rounded-full bg-[#ff124f] hover:bg-[#e01045] text-white text-xs font-sans font-bold flex items-center gap-1.5 shadow-lg transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {t26("backTo2026")}
          </Link>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
        {/* Hero Header */}
        <div className="text-center space-y-4">
          <h1 className="text-4xl sm:text-5xl font-bold text-[#f4c430] glow-text">
            🎄 KIKI Christmas Event 2025 🎄
          </h1>
          <p className="text-[#fffef9]/80 max-w-2xl mx-auto">
            {language === "tr"
              ? "Geçen yılki unutulmaz yılbaşı partimizin performansları, oylamaları, yorumları ve anıları burada ölümsüzleştirildi."
              : "Relive last year's celebration — archived performances, crowd rankings, memories, and the 3 of Spades illusion."}
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={() => setReplayIllusion(true)}
              className="px-5 py-2.5 rounded-xl bg-black/70 border border-[#f4c430]/60 text-[#f4c430] hover:bg-black text-sm font-bold flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              ♠️ Replay 2025 Illusion Mode (3♠)
            </button>
            <a
              href="https://open.spotify.com/playlist/17P1aavugSwlLPWmvuXZqs?si=d3122ec995db41db&pt=48e865d77e6b83b25ef05fbbda7f9f30"
              target="_blank"
              rel="noreferrer"
              className="px-5 py-2.5 rounded-xl bg-[#1DB954] hover:bg-[#1ed760] text-white text-sm font-bold flex items-center gap-2"
            >
              <Music className="w-4 h-4" />
              2025 Spotify Playlist
            </a>
          </div>
        </div>

        {loading || !data ? (
          <div className="flex justify-center py-12">
            <div className="spinner" />
          </div>
        ) : (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="christmas-card p-5 text-center">
                <div className="text-3xl font-bold text-[#f4c430]">
                  {data.stats.totalLegacyUsers}
                </div>
                <div className="text-xs text-[#fffef9]/70 mt-1">2025 Guests</div>
              </div>
              <div className="christmas-card p-5 text-center">
                <div className="text-3xl font-bold text-[#f4c430]">
                  {data.stats.activatedTicketsCount}
                </div>
                <div className="text-xs text-[#fffef9]/70 mt-1">Activated Tickets</div>
              </div>
              <div className="christmas-card p-5 text-center">
                <div className="text-3xl font-bold text-[#f4c430]">
                  {data.stats.performancesCount}
                </div>
                <div className="text-xs text-[#fffef9]/70 mt-1">Performances</div>
              </div>
              <div className="christmas-card p-5 text-center">
                <div className="text-3xl font-bold text-[#f4c430]">
                  {data.stats.tasksCount}
                </div>
                <div className="text-xs text-[#fffef9]/70 mt-1">Contributions</div>
              </div>
            </div>

            {/* 2025 Performance Leaderboard */}
            <section className="space-y-4">
              <h2 className="text-2xl font-bold text-[#f4c430] flex items-center gap-2">
                <Trophy className="w-6 h-6" />
                2025 Performance Hall of Fame
              </h2>
              {data.leaderboard.length === 0 ? (
                <div className="christmas-card p-6 text-sm text-[#fffef9]/70">
                  No 2025 performances archived in this database.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-5">
                  {data.leaderboard.map((perf, idx) => (
                    <div key={perf.id} className="christmas-card p-6 space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#f4c430]/20 text-[#f4c430] font-bold">
                            #{idx + 1} {idx === 0 ? "🏆 WINNER" : ""}
                          </span>
                          <h3 className="text-xl font-bold text-white mt-1.5">
                            {perf.name}
                          </h3>
                          {perf.description && (
                            <p className="text-sm text-[#fffef9]/75 mt-1">
                              {perf.description}
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-2xl font-bold text-[#f4c430]">
                            {perf.averagePoints} / 10
                          </div>
                          <div className="text-xs text-[#fffef9]/60">
                            {perf.totalPoints} pts ({perf.voteCount} votes)
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <Users className="w-3.5 h-3.5 text-[#f4c430]" />
                        {perf.participants.map((p) => (
                          <span
                            key={p.id}
                            className="px-2 py-0.5 rounded bg-black/30 text-[#fffef9]"
                          >
                            {p.name}
                          </span>
                        ))}
                      </div>

                      {perf.comments.length > 0 && (
                        <div className="pt-3 border-t border-[#f4c430]/20 space-y-1.5">
                          <div className="text-xs text-[#f4c430] flex items-center gap-1">
                            <MessageCircle className="w-3.5 h-3.5" />
                            Archived Comments
                          </div>
                          {perf.comments.slice(0, 4).map((c) => (
                            <div
                              key={c.id}
                              className="text-xs bg-black/30 rounded-lg p-2 text-[#fffef9]/90"
                            >
                              <strong className="text-[#f4c430]">
                                {c.authorName}:
                              </strong>{" "}
                              {c.content}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 2025 Events & Contributions */}
            <div className="grid md:grid-cols-2 gap-6">
              <div className="christmas-card p-6 space-y-3">
                <h3 className="text-xl font-bold text-[#f4c430]">
                  🎉 2025 Events
                </h3>
                {data.events2025.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-lg bg-black/30 flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-white">{ev.name}</div>
                      <div className="text-xs text-[#fffef9]/60">
                        {ev.joiningCount} joined
                      </div>
                    </div>
                    <div className="text-sm font-bold text-[#f4c430]">
                      {ev.price > 0 ? `${ev.price} ₺` : "Shared"}
                    </div>
                  </div>
                ))}
              </div>

              <div className="christmas-card p-6 space-y-3">
                <h3 className="text-xl font-bold text-[#f4c430]">
                  📋 2025 Contributions
                </h3>
                <div className="max-h-72 overflow-y-auto space-y-2">
                  {data.tasks2025.map((t) => (
                    <div
                      key={t.id}
                      className="p-2.5 rounded-lg bg-black/30 text-sm"
                    >
                      <span className="text-[#fffef9]">{t.description}</span>
                      <span className="text-xs text-[#f4c430]/80 ml-2">
                        — {t.userName}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
