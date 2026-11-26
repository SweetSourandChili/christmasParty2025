"use client";

import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowBigUp, Check, ExternalLink, Play, Plus, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import Avatar from "@/components/Avatar";

interface Event2026Item {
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
  registrations: {
    user: { id: string; name: string; avatarUrl: string | null };
  }[];
}

interface SongItem {
  id: string;
  title: string;
  artist: string;
  spotifyUrl: string | null;
  vibeTag: string;
  status: "QUEUED" | "PLAYING" | "PLAYED";
  voteCount: number;
  votedByMe: boolean;
  user: { id: string; name: string; avatarUrl: string | null };
}

function LineupContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "dj" ? "dj" : "timeline";
  const { language, t26 } = useLanguage();

  const [tab, setTab] = useState<"timeline" | "dj">(initialTab);
  const [events, setEvents] = useState<Event2026Item[]>([]);
  const [songs, setSongs] = useState<SongItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [songTitle, setSongTitle] = useState("");
  const [songArtist, setSongArtist] = useState("");
  const [spotifyUrl, setSpotifyUrl] = useState("");
  const [vibeTag, setVibeTag] = useState("club");
  const [addingSong, setAddingSong] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/lineup");
    }
  }, [status, router]);

  const fetchAll = async () => {
    try {
      const [evRes, sgRes] = await Promise.all([
        fetch("/api/2026/events"),
        fetch("/api/songs"),
      ]);
      if (evRes.ok) setEvents(await evRes.json());
      if (sgRes.ok) setSongs(await sgRes.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.id) fetchAll();
  }, [session?.user?.id]);

  const handleToggleEvent = async (eventId: string, currentlyJoining: boolean) => {
    setTogglingId(eventId);
    try {
      const res = await fetch(`/api/2026/events/${eventId}/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ joining: !currentlyJoining }),
      });
      if (!res.ok) {
        const d = await res.json();
        alert(d.error || "İşlem başarısız");
      } else {
        await fetchAll();
      }
    } finally {
      setTogglingId(null);
    }
  };

  const handleAddSong = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!songTitle.trim() || !songArtist.trim()) return;
    setAddingSong(true);
    try {
      const res = await fetch("/api/songs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: songTitle,
          artist: songArtist,
          spotifyUrl,
          vibeTag,
        }),
      });
      if (res.ok) {
        setSongTitle("");
        setSongArtist("");
        setSpotifyUrl("");
        fetchAll();
      }
    } finally {
      setAddingSong(false);
    }
  };

  const handleVoteSong = async (songId: string) => {
    await fetch(`/api/songs/${songId}/vote`, { method: "POST" });
    fetchAll();
  };

  const handleSongStatus = async (
    songId: string,
    nextStatus: "QUEUED" | "PLAYING" | "PLAYED"
  ) => {
    await fetch(`/api/songs/${songId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    fetchAll();
  };

  const handleDeleteSong = async (songId: string) => {
    await fetch(`/api/songs/${songId}`, { method: "DELETE" });
    fetchAll();
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!session) return null;

  const nowPlaying = songs.find((s) => s.status === "PLAYING");

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ECE9E1]/15 pb-5">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · 31 aralık → 2027
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] mt-1">
            {tab === "timeline" ? t26("nightTimelineTitle") : t26("djQueueTitle")}
          </h1>
        </div>

        <div className="flex border border-[#ECE9E1]/20 divide-x divide-[#ECE9E1]/20">
          <button
            onClick={() => setTab("timeline")}
            className={`px-4 py-2 text-xs font-mono-code transition cursor-pointer ${
              tab === "timeline"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1]"
            }`}
          >
            {t26("nightTimelineTitle")}
          </button>
          <button
            onClick={() => setTab("dj")}
            className={`px-4 py-2 text-xs font-mono-code transition cursor-pointer ${
              tab === "dj"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1]"
            }`}
          >
            {t26("djQueueTitle")} ({songs.length})
          </button>
        </div>
      </div>

      {tab === "timeline" ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[#9A968C] pb-2">
            <span>
              {language === "tr"
                ? "Katılmak istediğin kısımları buradan da açıp kapatabilirsin."
                : "Join or leave optional parts of the night anytime."}
            </span>
            <Link href="/ticket" className="font-mono-code text-[#ECE9E1] hover:text-[#E52E2D] underline underline-offset-4">
              {language === "tr" ? "fişimi gör →" : "view tab →"}
            </Link>
          </div>

          <div className="border-t border-[#ECE9E1]/15">
            {events.map((ev) => {
              const joining =
                ev.isMandatory ||
                ev.registrations.some((r) => r.user.id === session.user.id);
              const full =
                Boolean(ev.capacity) &&
                ev.joiningCount >= (ev.capacity || 0) &&
                !joining;

              return (
                <div
                  key={ev.id}
                  className="py-6 border-b border-[#ECE9E1]/15 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                >
                  <div className="md:col-span-2 font-mono-code text-xs text-[#9A968C]">
                    {ev.startTime || "20:00"}
                    {ev.endTime ? ` — ${ev.endTime}` : ""}
                  </div>

                  <div className="md:col-span-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
                        {ev.title}
                      </h2>
                      <span className="font-mono-code text-[10px] uppercase px-1.5 py-0.5 border border-[#ECE9E1]/20 text-[#9A968C]">
                        {ev.category}
                      </span>
                    </div>
                    {ev.description && (
                      <p className="text-sm text-[#9A968C] mt-1">
                        {ev.description}
                      </p>
                    )}
                    <div className="flex items-center gap-2.5 mt-3">
                      <div className="flex -space-x-1.5">
                        {ev.registrations.slice(0, 5).map((r) => (
                          <Avatar
                            key={r.user.id}
                            name={r.user.name}
                            avatarUrl={r.user.avatarUrl}
                            size="xs"
                          />
                        ))}
                      </div>
                      <span className="font-mono-code text-xs text-[#9A968C]">
                        {ev.joiningCount}
                        {ev.capacity ? `/${ev.capacity}` : ""} kişi
                      </span>
                    </div>
                  </div>

                  <div className="md:col-span-2 font-mono-code text-sm text-[#ECE9E1] md:text-right">
                    {ev.pricingMode === "FREE"
                      ? t26("freeBadge")
                      : ev.pricingMode === "TBA"
                      ? t26("tbaBadge")
                      : ev.pricingMode === "SPLIT"
                      ? ev.price > 0
                        ? `~${Math.ceil(ev.price / Math.max(1, ev.joiningCount)).toLocaleString()} ₺`
                        : t26("tbaBadge")
                      : `${ev.price.toLocaleString()} ₺`}
                  </div>

                  <div className="md:col-span-2 md:text-right">
                    {ev.isMandatory ? (
                      <span className="font-mono-code text-[11px] uppercase text-[#E52E2D]">
                        {t26("mandatoryBadge")}
                      </span>
                    ) : (
                      <button
                        onClick={() => handleToggleEvent(ev.id, joining)}
                        disabled={togglingId === ev.id || full}
                        className={`px-4 py-2 text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                          joining
                            ? "border border-emerald-400/50 text-emerald-300 bg-emerald-500/10"
                            : full
                            ? "border border-[#ECE9E1]/10 text-[#9A968C] opacity-40"
                            : "btn-chrome py-2 px-4 text-xs"
                        }`}
                      >
                        {joining ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            {language === "tr" ? "Katılıyorsun" : "Going"}
                          </>
                        ) : full ? (
                          "DOLU"
                        ) : language === "tr" ? (
                          "Katıl"
                        ) : (
                          "Join"
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {nowPlaying && (
            <div className="club-card-crimson p-5 flex items-center justify-between gap-4">
              <div>
                <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
                  ŞU AN ÇALIYOR
                </div>
                <div className="font-serif-editorial text-2xl text-[#ECE9E1] mt-0.5">
                  {nowPlaying.title} — {nowPlaying.artist}
                </div>
                <div className="text-xs text-[#9A968C]">
                  {nowPlaying.user.name} istedi
                </div>
              </div>
              {nowPlaying.spotifyUrl && (
                <a
                  href={nowPlaying.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-chrome text-xs py-2 px-4 shrink-0"
                >
                  Dinle <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          <form onSubmit={handleAddSong} className="club-card p-5 space-y-4">
            <h2 className="font-display font-bold text-base text-[#ECE9E1]">
              {language === "tr" ? "Kabine parça bırak" : "Request a track"}
            </h2>
            <div className="grid sm:grid-cols-4 gap-3">
              <input
                type="text"
                value={songTitle}
                onChange={(e) => setSongTitle(e.target.value)}
                placeholder={language === "tr" ? "Şarkı" : "Track"}
                className="input-club text-sm"
                required
              />
              <input
                type="text"
                value={songArtist}
                onChange={(e) => setSongArtist(e.target.value)}
                placeholder={language === "tr" ? "Sanatçı" : "Artist"}
                className="input-club text-sm"
                required
              />
              <input
                type="url"
                value={spotifyUrl}
                onChange={(e) => setSpotifyUrl(e.target.value)}
                placeholder="Spotify / YouTube linki"
                className="input-club text-sm"
              />
              <div className="flex gap-2">
                <select
                  value={vibeTag}
                  onChange={(e) => setVibeTag(e.target.value)}
                  className="input-club text-sm"
                >
                  <option value="club">Club</option>
                  <option value="rap">Rap / Trap</option>
                  <option value="throwback">2000ler</option>
                  <option value="chill">Chill</option>
                </select>
                <button type="submit" disabled={addingSong} className="btn-chrome px-4 shrink-0">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>

          <div className="border-t border-[#ECE9E1]/15">
            {songs.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#9A968C]">
                {language === "tr"
                  ? "Sıra henüz boş. İlk şarkıyı sen yaz."
                  : "Queue is empty."}
              </div>
            ) : (
              songs.map((song, idx) => (
                <div
                  key={song.id}
                  className={`py-4 border-b border-[#ECE9E1]/15 flex items-center justify-between gap-4 ${
                    song.status === "PLAYED" ? "opacity-45" : ""
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <button
                      onClick={() => handleVoteSong(song.id)}
                      className={`px-2.5 py-1.5 border flex items-center gap-1 font-mono-code text-xs cursor-pointer shrink-0 ${
                        song.votedByMe
                          ? "bg-[#E52E2D] border-[#E52E2D] text-white"
                          : "border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1]"
                      }`}
                    >
                      <ArrowBigUp className="w-3.5 h-3.5" />
                      {song.voteCount}
                    </button>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono-code text-xs text-[#9A968C]">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="font-semibold text-[#ECE9E1] truncate">
                          {song.title}
                        </span>
                        <span className="font-mono-code text-[10px] uppercase px-1.5 py-0.5 border border-[#ECE9E1]/15 text-[#9A968C]">
                          {song.vibeTag}
                        </span>
                      </div>
                      <div className="text-xs text-[#9A968C] truncate">
                        {song.artist} · {song.user.name}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {song.spotifyUrl && (
                      <a
                        href={song.spotifyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 text-[#9A968C] hover:text-[#ECE9E1]"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                    {session.user.isAdmin && (
                      <button
                        onClick={() => handleSongStatus(song.id, "PLAYING")}
                        className="p-2 text-[#9A968C] hover:text-[#E52E2D] cursor-pointer"
                        title="Çalıyor olarak işaretle"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                    )}
                    {(song.user.id === session.user.id ||
                      session.user.isAdmin) && (
                      <button
                        onClick={() => handleDeleteSong(song.id)}
                        className="p-2 text-[#9A968C] hover:text-[#E52E2D] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function LineupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="spinner" />
        </div>
      }
    >
      <LineupContent />
    </Suspense>
  );
}
