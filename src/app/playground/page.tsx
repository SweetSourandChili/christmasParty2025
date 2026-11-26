"use client";

import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { AtSign, Check, Gift, Plus, Trash2 } from "lucide-react";
import Avatar from "@/components/Avatar";
import { useLanguage } from "@/components/LanguageProvider";

interface SantaState {
  drawn: boolean;
  budget: string;
  participantCount: number;
  myEntry: {
    optedIn: boolean;
    wishlist: string;
    dislikes: string;
    revealedAt: string | null;
    assignedTo: {
      id: string;
      name: string;
      avatarUrl: string | null;
      bio: string | null;
      instagram: string | null;
      wishlist: string;
      dislikes: string;
    } | null;
  } | null;
}

interface PollItem {
  id: string;
  question: string;
  totalVotes: number;
  myOptionId: string | null;
  options: { id: string; label: string; votes: number }[];
}

interface AwardsPayload {
  awardsVotingEnabled: boolean;
  categories: {
    id: string;
    title: string;
    description: string | null;
    emoji: string;
    totalVotes: number;
    myNomineeId: string | null;
    leaderboard: { id: string; name: string; avatarUrl: string | null; count: number }[];
  }[];
  guests: { id: string; name: string; avatarUrl: string | null }[];
}

interface CarpoolItem {
  id: string;
  departureArea: string;
  departureTime: string;
  totalSeats: number;
  notes: string | null;
  driver: { id: string; name: string; avatarUrl: string | null };
  passengers: { user: { id: string; name: string; avatarUrl: string | null } }[];
}

interface ContributionItem {
  id: string;
  item: string;
  category: string;
  quantity: string | null;
  user: { id: string; name: string; avatarUrl: string | null };
}

function PlaygroundContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const qTab = searchParams.get("tab");
  const initialTab =
    qTab === "polls" || qTab === "logistics" || qTab === "santa"
      ? qTab
      : "santa";

  const { language, t26 } = useLanguage();
  const [tab, setTab] = useState<"santa" | "polls" | "logistics">(initialTab);
  const [loading, setLoading] = useState(true);

  const [santa, setSanta] = useState<SantaState | null>(null);
  const [optedIn, setOptedIn] = useState(true);
  const [wishlist, setWishlist] = useState("");
  const [dislikes, setDislikes] = useState("");
  const [santaMsg, setSantaMsg] = useState("");

  const [polls, setPolls] = useState<PollItem[]>([]);
  const [awards, setAwards] = useState<AwardsPayload | null>(null);

  const [rides, setRides] = useState<CarpoolItem[]>([]);
  const [contributions, setContributions] = useState<ContributionItem[]>([]);
  const [rideArea, setRideArea] = useState("");
  const [rideTime, setRideTime] = useState("");
  const [rideSeats, setRideSeats] = useState(3);
  const [rideNotes, setRideNotes] = useState("");
  const [contribItem, setContribItem] = useState("");
  const [contribCategory, setContribCategory] = useState("DRINKS");
  const [contribQty, setContribQty] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/playground");
    }
  }, [status, router]);

  const fetchAll = async () => {
    try {
      const [sRes, pRes, aRes, cRes, kRes] = await Promise.all([
        fetch("/api/secret-santa"),
        fetch("/api/polls"),
        fetch("/api/awards"),
        fetch("/api/carpool"),
        fetch("/api/contributions"),
      ]);

      if (sRes.ok) {
        const sData: SantaState = await sRes.json();
        setSanta(sData);
        if (sData.myEntry) {
          setOptedIn(sData.myEntry.optedIn);
          setWishlist(sData.myEntry.wishlist);
          setDislikes(sData.myEntry.dislikes);
        }
      }
      if (pRes.ok) setPolls(await pRes.json());
      if (aRes.ok) setAwards(await aRes.json());
      if (cRes.ok) setRides(await cRes.json());
      if (kRes.ok) setContributions(await kRes.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.id) fetchAll();
  }, [session?.user?.id]);

  const saveSanta = async (e: React.FormEvent) => {
    e.preventDefault();
    setSantaMsg("");
    const res = await fetch("/api/secret-santa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optedIn, wishlist, dislikes }),
    });
    const d = await res.json();
    if (!res.ok) {
      setSantaMsg(d.error || "Hata");
      return;
    }
    setSantaMsg(language === "tr" ? "Kaydedildi." : "Saved.");
    fetchAll();
  };

  const revealSanta = async () => {
    await fetch("/api/secret-santa/reveal", { method: "POST" });
    fetchAll();
  };

  const votePoll = async (pollId: string, optionId: string) => {
    await fetch(`/api/polls/${pollId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId }),
    });
    fetchAll();
  };

  const voteAward = async (categoryId: string, nomineeId: string) => {
    if (!nomineeId) return;
    await fetch(`/api/awards/${categoryId}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nomineeId }),
    });
    fetchAll();
  };

  const createRide = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/carpool", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        departureArea: rideArea,
        departureTime: rideTime,
        totalSeats: rideSeats,
        notes: rideNotes,
      }),
    });
    if (res.ok) {
      setRideArea("");
      setRideTime("");
      setRideNotes("");
      fetchAll();
    }
  };

  const toggleRideSeat = async (rideId: string) => {
    const res = await fetch(`/api/carpool/${rideId}/join`, { method: "POST" });
    if (!res.ok) {
      const d = await res.json();
      alert(d.error || "İşlem başarısız");
    } else {
      fetchAll();
    }
  };

  const addContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/contributions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        item: contribItem,
        category: contribCategory,
        quantity: contribQty,
      }),
    });
    if (res.ok) {
      setContribItem("");
      setContribQty("");
      fetchAll();
    }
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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ECE9E1]/15 pb-5">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span>
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] mt-1">
            {tab === "santa"
              ? t26("secretSantaTitle")
              : tab === "polls"
              ? t26("pollsAwardsTitle")
              : t26("carpoolLogisticsTitle")}
          </h1>
        </div>

        <div className="flex border border-[#ECE9E1]/20 divide-x divide-[#ECE9E1]/20">
          <button
            onClick={() => setTab("santa")}
            className={`px-3.5 py-2 text-xs font-mono-code cursor-pointer ${
              tab === "santa"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1]"
            }`}
          >
            {t26("secretSantaTitle")}
          </button>
          <button
            onClick={() => setTab("polls")}
            className={`px-3.5 py-2 text-xs font-mono-code cursor-pointer ${
              tab === "polls"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1]"
            }`}
          >
            {t26("pollsAwardsTitle")}
          </button>
          <button
            onClick={() => setTab("logistics")}
            className={`px-3.5 py-2 text-xs font-mono-code cursor-pointer ${
              tab === "logistics"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1]"
            }`}
          >
            {t26("carpoolLogisticsTitle")}
          </button>
        </div>
      </div>

      {/* SECRET SANTA */}
      {tab === "santa" && santa && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={saveSanta} className="lg:col-span-6 club-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
                {language === "tr" ? "Çekiliş notların" : "Your preferences"}
              </h2>
              <span className="font-mono-code text-xs px-2 py-0.5 border border-[#ECE9E1]/20 text-[#ECE9E1]">
                Bütçe: {santa.budget}
              </span>
            </div>

            <p className="text-xs font-mono-code text-[#9A968C]">
              {santa.participantCount}{" "}
              {language === "tr" ? "kişi çekilişte" : "people in"}
            </p>

            <label className="flex items-center gap-2.5 p-3 border border-[#ECE9E1]/15 bg-[#0E0E0D] cursor-pointer">
              <input
                type="checkbox"
                checked={optedIn}
                onChange={(e) => setOptedIn(e.target.checked)}
                disabled={santa.drawn}
                className="w-4 h-4 accent-[#E52E2D]"
              />
              <span className="text-sm text-[#ECE9E1]">
                {language === "tr"
                  ? "Yılbaşı hediye çekilişine katılıyorum"
                  : "Count me in for Secret Santa"}
              </span>
            </label>

            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                {language === "tr" ? "Nelerden hoşlanırsın / ipucu" : "Wishlist / hints"}
              </label>
              <textarea
                value={wishlist}
                onChange={(e) => setWishlist(e.target.value)}
                rows={3}
                placeholder="Plak, kahve, ilginç çoraplar..."
                className="input-club resize-none"
              />
            </div>

            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                {language === "tr" ? "Kesinlikle olmasın dediklerin" : "Avoid"}
              </label>
              <input
                type="text"
                value={dislikes}
                onChange={(e) => setDislikes(e.target.value)}
                placeholder="Parfüm, fıstıklı şeyler..."
                className="input-club"
              />
            </div>

            {santaMsg && (
              <div className="text-xs font-mono-code text-emerald-300">{santaMsg}</div>
            )}

            <button type="submit" className="btn-chrome w-full text-sm">
              {language === "tr" ? "Kaydet" : "Save"}
            </button>
          </form>

          <div className="lg:col-span-6 club-card-crimson p-6 flex flex-col items-center justify-center text-center min-h-[300px]">
            {!santa.drawn ? (
              <div className="space-y-3 max-w-xs">
                <Gift className="w-8 h-8 text-[#E52E2D] mx-auto" />
                <h3 className="font-serif-editorial text-3xl text-[#ECE9E1]">
                  {language === "tr" ? "Çekiliş henüz yapılmadı" : "Not drawn yet"}
                </h3>
                <p className="text-xs text-[#9A968C]">
                  {language === "tr"
                    ? "Kura çekildiğinde kime hediye alacağını burada göreceksin."
                    : "Once everyone’s in and the draw runs, your match appears here."}
                </p>
              </div>
            ) : !santa.myEntry?.assignedTo ? (
              <p className="text-sm text-[#9A968C]">
                {language === "tr"
                  ? "Bu çekilişte yer almıyorsun."
                  : "You didn’t join this draw."}
              </p>
            ) : !santa.myEntry.revealedAt ? (
              <div className="space-y-5">
                <h3 className="font-serif-editorial italic text-4xl text-[#ECE9E1]">
                  {language === "tr" ? "Kura çekildi." : "Match ready."}
                </h3>
                <button onClick={revealSanta} className="btn-neon px-7 py-3 text-sm">
                  {language === "tr" ? "Kime çıktığımı gör" : "Open match"}
                </button>
              </div>
            ) : (
              <div className="w-full space-y-4 text-left">
                <div className="text-center font-mono-code text-[10px] uppercase tracking-widest text-[#E52E2D]">
                  HEDİYE ALACAĞIN KİŞİ
                </div>
                <div className="flex items-center gap-3.5 justify-center">
                  <Avatar
                    name={santa.myEntry.assignedTo.name}
                    avatarUrl={santa.myEntry.assignedTo.avatarUrl}
                    size="lg"
                  />
                  <div>
                    <div className="font-serif-editorial text-3xl text-[#ECE9E1]">
                      {santa.myEntry.assignedTo.name}
                    </div>
                    {santa.myEntry.assignedTo.instagram && (
                      <div className="text-xs text-[#9A968C] flex items-center gap-1">
                        <AtSign className="w-3 h-3" />
                        {santa.myEntry.assignedTo.instagram}
                      </div>
                    )}
                  </div>
                </div>

                <div className="p-4 bg-[#0E0E0D] border border-[#ECE9E1]/15 space-y-2 text-xs">
                  <div>
                    <span className="font-mono-code text-[#9A968C] uppercase">
                      İpucu:
                    </span>
                    <p className="text-[#ECE9E1] mt-0.5">
                      {santa.myEntry.assignedTo.wishlist || "Not bırakmamış."}
                    </p>
                  </div>
                  {santa.myEntry.assignedTo.dislikes && (
                    <div>
                      <span className="font-mono-code text-[#E52E2D] uppercase">
                        Olmaması gereken:
                      </span>
                      <p className="text-[#9A968C] mt-0.5">
                        {santa.myEntry.assignedTo.dislikes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* POLLS & AWARDS */}
      {tab === "polls" && (
        <div className="space-y-10">
          <div className="space-y-4">
            <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
              {language === "tr" ? "Anketler" : "Polls"}
            </h2>
            {polls.length === 0 ? (
              <div className="club-card p-6 text-sm text-[#9A968C]">
                Henüz anket yok.
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-4">
                {polls.map((poll) => (
                  <div key={poll.id} className="club-card p-5 space-y-3">
                    <h3 className="font-semibold text-[#ECE9E1]">{poll.question}</h3>
                    <div className="space-y-2">
                      {poll.options.map((opt) => {
                        const pct =
                          poll.totalVotes > 0
                            ? Math.round((opt.votes / poll.totalVotes) * 100)
                            : 0;
                        const picked = poll.myOptionId === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => votePoll(poll.id, opt.id)}
                            className={`w-full relative overflow-hidden p-3 border text-left transition cursor-pointer ${
                              picked
                                ? "border-[#E52E2D]"
                                : "border-[#ECE9E1]/15 hover:border-[#ECE9E1]/35"
                            }`}
                          >
                            <div
                              className="absolute inset-y-0 left-0 bg-[#ECE9E1]/10 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                            <div className="relative z-10 flex items-center justify-between text-xs">
                              <span className="text-[#ECE9E1] flex items-center gap-1.5">
                                {picked && <Check className="w-3.5 h-3.5 text-[#E52E2D]" />}
                                {opt.label}
                              </span>
                              <span className="font-mono-code text-[#9A968C]">
                                {pct}% ({opt.votes})
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {awards && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
                  {language === "tr" ? "Gecenin ödülleri" : "Party awards"}
                </h2>
                {!awards.awardsVotingEnabled && (
                  <span className="font-mono-code text-[11px] text-[#9A968C]">
                    Oylama parti gecesi açılır
                  </span>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {awards.categories.map((cat) => (
                  <div key={cat.id} className="club-card p-5 space-y-3">
                    <div>
                      <h3 className="font-display font-bold text-lg text-[#ECE9E1]">
                        {cat.title}
                      </h3>
                      {cat.description && (
                        <p className="text-xs text-[#9A968C]">{cat.description}</p>
                      )}
                    </div>

                    {(awards.awardsVotingEnabled || session.user.isAdmin) && (
                      <select
                        value={cat.myNomineeId || ""}
                        onChange={(e) => voteAward(cat.id, e.target.value)}
                        className="input-club text-xs"
                      >
                        <option value="">
                          {language === "tr" ? "Oy vereceğin kişiyi seç..." : "Pick a guest..."}
                        </option>
                        {awards.guests.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.name}
                          </option>
                        ))}
                      </select>
                    )}

                    {cat.leaderboard.length > 0 && (
                      <div className="space-y-1.5 pt-2 border-t border-[#ECE9E1]/10">
                        {cat.leaderboard.slice(0, 3).map((leader, i) => (
                          <div
                            key={leader.id}
                            className="flex items-center justify-between text-xs"
                          >
                            <span className="text-[#ECE9E1]">
                              {i + 1}. {leader.name}
                            </span>
                            <span className="font-mono-code text-[#9A968C]">
                              {leader.count} oy
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CARPOOL & CONTRIBUTIONS */}
      {tab === "logistics" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <form onSubmit={createRide} className="club-card p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-[#ECE9E1]">
                {language === "tr" ? "Arabayla gelen var mı?" : "Offer a ride"}
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={rideArea}
                  onChange={(e) => setRideArea(e.target.value)}
                  placeholder="Kadıköy / Beşiktaş..."
                  className="input-club text-xs"
                  required
                />
                <input
                  type="text"
                  value={rideTime}
                  onChange={(e) => setRideTime(e.target.value)}
                  placeholder="19:15"
                  className="input-club text-xs"
                  required
                />
              </div>
              <div className="flex gap-2.5">
                <input
                  type="number"
                  min={1}
                  max={8}
                  value={rideSeats}
                  onChange={(e) => setRideSeats(Number(e.target.value))}
                  className="input-club text-xs w-20"
                />
                <input
                  type="text"
                  value={rideNotes}
                  onChange={(e) => setRideNotes(e.target.value)}
                  placeholder="Not..."
                  className="input-club text-xs flex-1"
                />
                <button type="submit" className="btn-chrome px-4 text-xs">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>

            <div className="space-y-2.5">
              {rides.map((r) => {
                const isDriver = r.driver.id === session.user.id;
                const amPassenger = r.passengers.some(
                  (p) => p.user.id === session.user.id
                );
                const openSeats = r.totalSeats - r.passengers.length;
                return (
                  <div key={r.id} className="club-card p-4 space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="font-semibold text-[#ECE9E1] text-sm">
                          {r.departureArea} ·{" "}
                          <span className="font-mono-code text-[#9A968C]">
                            {r.departureTime}
                          </span>
                        </div>
                        <div className="text-xs text-[#9A968C]">
                          Sürücü: {r.driver.name}
                        </div>
                      </div>
                      <span className="font-mono-code text-xs text-[#ECE9E1]">
                        {openSeats}/{r.totalSeats} boş
                      </span>
                    </div>
                    {r.notes && <p className="text-xs text-[#9A968C]">{r.notes}</p>}
                    <div className="flex items-center justify-between pt-2 border-t border-[#ECE9E1]/10">
                      <div className="text-xs text-[#9A968C]">
                        {r.passengers.map((p) => p.user.name).join(", ") ||
                          "Henüz yolcu yok"}
                      </div>
                      {isDriver ? (
                        <button
                          onClick={async () => {
                            await fetch(`/api/carpool/${r.id}`, {
                              method: "DELETE",
                            });
                            fetchAll();
                          }}
                          className="text-xs text-[#E52E2D] hover:underline"
                        >
                          Sil
                        </button>
                      ) : (
                        <button
                          onClick={() => toggleRideSeat(r.id)}
                          className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                            amPassenger
                              ? "border border-emerald-400/50 text-emerald-300"
                              : "btn-chrome py-1 px-3 text-xs"
                          }`}
                        >
                          {amPassenger ? "Yerimi bırak" : "Koltuk kap"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <form onSubmit={addContribution} className="club-card p-5 space-y-3">
              <h2 className="font-display font-bold text-base text-[#ECE9E1]">
                {language === "tr" ? "Ben şunu getiriyorum" : "I’m bringing"}
              </h2>
              <input
                type="text"
                value={contribItem}
                onChange={(e) => setContribItem(e.target.value)}
                placeholder="Buz, cips, polaroid film, hoparlör..."
                className="input-club text-xs"
                required
              />
              <div className="flex gap-2.5">
                <select
                  value={contribCategory}
                  onChange={(e) => setContribCategory(e.target.value)}
                  className="input-club text-xs"
                >
                  <option value="DRINKS">İçecek</option>
                  <option value="FOOD">Yiyecek</option>
                  <option value="GEAR">Ses / Ekipman</option>
                  <option value="DECOR">Oyun / Süs</option>
                  <option value="OTHER">Diğer</option>
                </select>
                <input
                  type="text"
                  value={contribQty}
                  onChange={(e) => setContribQty(e.target.value)}
                  placeholder="Miktar"
                  className="input-club text-xs w-28"
                />
                <button type="submit" className="btn-chrome px-4 text-xs">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {contributions.map((c) => (
                <div
                  key={c.id}
                  className="club-card p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code text-[10px] px-1.5 py-0.5 border border-[#ECE9E1]/20 text-[#9A968C]">
                        {c.category}
                      </span>
                      <span className="text-sm text-[#ECE9E1]">
                        {c.item}
                        {c.quantity ? ` (${c.quantity})` : ""}
                      </span>
                    </div>
                    <div className="text-xs text-[#9A968C] mt-0.5">
                      {c.user.name}
                    </div>
                  </div>
                  {(c.user.id === session.user.id || session.user.isAdmin) && (
                    <button
                      onClick={async () => {
                        await fetch(`/api/contributions/${c.id}`, {
                          method: "DELETE",
                        });
                        fetchAll();
                      }}
                      className="text-[#9A968C] hover:text-[#E52E2D] p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PlaygroundPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="spinner" />
        </div>
      }
    >
      <PlaygroundContent />
    </Suspense>
  );
}
