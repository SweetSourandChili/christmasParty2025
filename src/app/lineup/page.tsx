"use client";

import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowBigUp, Check, ExternalLink, Plus, Radio, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import Avatar from "@/components/Avatar";
import KpGamesInfoTooltip from "@/components/KpGamesInfoTooltip";
import { isKpPrizeEvent } from "@/lib/pricing2026";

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
  const [vibeTag, setVibeTag] = useState("turkce-pop");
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

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 sm:pb-24 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ECE9E1]/15 pb-5">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · 31 aralık → 2027
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] mt-1">
            {tab === "timeline" ? t26("nightTimelineTitle") : t26("djQueueTitle")}
          </h1>
        </div>

        <div className="grid grid-cols-2 w-full sm:w-[340px] border border-[#ECE9E1]/20 bg-[#151513] p-1 gap-1">
          <button
            onClick={() => setTab("timeline")}
            className={`w-full px-3 py-2 min-h-[42px] text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
              tab === "timeline"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
            }`}
          >
            {t26("nightTimelineTitle")}
          </button>
          <button
            onClick={() => setTab("dj")}
            className={`w-full px-3 py-2 min-h-[42px] text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
              tab === "dj"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
            }`}
          >
            {t26("djQueueTitle")} ({songs.length})
          </button>
        </div>
      </div>

      {tab === "timeline" ? (
        <div className="space-y-4">
          <div className="p-3.5 border border-[#ECE9E1]/15 bg-[#151513] flex items-start gap-2.5 text-xs text-[#9A968C]">
            <Radio className="w-4 h-4 text-[#E52E2D] shrink-0 mt-0.5" />
            <span>
              {language === "tr"
                ? "Etkinlikler henüz netleşmedikçe sırayla şekilleniyor — yeni etkinlikler belli oldukça buraya eklenecektir. Saat saat katı akış yok; sırası gelince canlı çağrılır."
                : "New activities will be added here as the night plan comes together. No rigid hourly timetable — events are called live."}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9A968C] pb-2">
            <span>
              {language === "tr"
                ? "Katılmak istediklerini buradan seçip açıp kapatabilirsin."
                : "Toggle the activities you want in on anytime."}
            </span>
            <Link href="/ticket" className="font-mono-code text-[#ECE9E1] hover:text-[#E52E2D] underline underline-offset-4">
              {language === "tr" ? "katılım kartıma bak →" : "view my card →"}
            </Link>
          </div>

          <div className="border-t border-[#ECE9E1]/15">
            {events.map((ev, idx) => {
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
                  <div className="md:col-span-2 font-mono-code text-xs text-[#9A968C] flex items-center gap-2">
                    <span className="text-base leading-none">{ev.icon || "✦"}</span>
                    <span>{String(idx + 1).padStart(2, "0")}</span>
                    <span className="text-[10px] opacity-70">
                      · {language === "tr" ? "canlı çağrılır" : "called live"}
                    </span>
                  </div>

                  <div className="md:col-span-6">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
                        {ev.title}
                      </h2>
                      <span className="font-mono-code text-[10px] uppercase px-1.5 py-0.5 border border-[#ECE9E1]/20 text-[#9A968C]">
                        {ev.category}
                      </span>
                      {isKpPrizeEvent(ev) && (
                        <KpGamesInfoTooltip language={language} />
                      )}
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
          <div className="club-card p-4 sm:p-5 flex items-start gap-3 border border-[#ECE9E1]/15">
            <Radio className="w-4 h-4 text-[#E52E2D] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-[#9A968C] leading-relaxed">
              {language === "tr"
                ? "DJ İstek Panosu: Çalınan parçalar DJ seti (Rekordbox) üzerinden canlı yönetilir — buradan anlık çalan şarkı takip edilmez. İstediğin şarkıyı bırak, en çok oy alanlar DJ'in önüne çıkar."
                : "DJ Request Board: Live decks are controlled on Rekordbox — add tracks you want to hear and upvote favorites to push them to the top for the DJ."}
            </p>
          </div>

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
                  <option value="turkce-pop">Türkçe Pop</option>
                  <option value="throwback">2000’ler / Nostalji</option>
                  <option value="pop">Yabancı Pop</option>
                  <option value="rap">Türkçe Rap / Hip-Hop</option>
                  <option value="foreign-rap">Yabancı Rap / Trap</option>
                  <option value="club">House / Elektronik</option>
                  <option value="rock">Rock / Alternatif</option>
                  <option value="rnb">R&amp;B / Funk / Disco</option>
                  <option value="chill">Indie / Chill</option>
                  <option value="chaos">Oyun Havası / Parti Kaosu</option>
                  <option value="other">Diğer</option>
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
                        onClick={() =>
                          handleSongStatus(
                            song.id,
                            song.status === "PLAYED" ? "QUEUED" : "PLAYED"
                          )
                        }
                        className={`p-2 cursor-pointer ${
                          song.status === "PLAYED"
                            ? "text-emerald-400"
                            : "text-[#9A968C] hover:text-emerald-300"
                        }`}
                        title={
                          song.status === "PLAYED"
                            ? "Tekrar istek sırasına al"
                            : "DJ çaldı olarak işaretle"
                        }
                      >
                        <Check className="w-4 h-4" />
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
