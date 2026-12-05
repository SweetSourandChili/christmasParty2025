"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarPlus,
  Coins,
  Dices,
  Flame,
  Gift,
  Plus,
  Radio,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  Users,
} from "lucide-react";
import Avatar from "@/components/Avatar";
import AdminGamesManager from "@/components/AdminGamesManager";
import { PricingBreakdown, StayTier } from "@/lib/pricing2026";
import { formatEventCalloutState } from "@/lib/eventCallout";

interface AdminOverview {
  settings: {
    eventTitle: string;
    eventDate: string;
    venueTitle: string;
    venueAddress: string | null;
    venueMapsUrl?: string | null;
    venueTeaser: string | null;
    baseExpensePrice: number;
    baseExpensePricingMode: string;
    baseExpenseTotalPool: number;
    housePricingMode: string;
    houseFixedPrice: number;
    houseTotalPool: number;
    stayTiers: StayTier[];
    paymentIban: string | null;
    paymentRecipient: string | null;
    paymentNote: string | null;
    partyNightMode: boolean;
    liveAnnouncement: string | null;
    awardsVotingEnabled: boolean;
    secretSantaDrawn: boolean;
    secretSantaBudget: string;
    calledEventId?: string | null;
    calledEventTitle?: string | null;
    calledEventIcon?: string | null;
    calledEventNote?: string | null;
    calledEventStartsAt?: string | null;
  };
  stats: {
    totalUsers: number;
    dormant2025Count?: number;
    enrolledGuestsCount: number;
    displayEnrolledCount: number;
    activatedCount: number;
    pendingCount: number;
    totalExpectedRevenue: number;
    totalCollectedRevenue: number;
    eventsCount: number;
    santaCount: number;
    postsCount: number;
    songsCount: number;
  };
  events: {
    id: string;
    title: string;
    description: string | null;
    category: string;
    icon: string;
    startTime: string | null;
    endTime: string | null;
    sortOrder: number;
    pricingMode: string;
    price: number;
    capacity: number | null;
    isMandatory: boolean;
    isActive: boolean;
    joiningCount: number;
    projectedRevenue: number;
    registrations: { user: { id: string; name: string } }[];
  }[];
  guests: {
    id: string;
    name: string;
    email: string;
    phone: string;
    avatarUrl: string | null;
    isAdmin: boolean;
    isBodyguard: boolean;
    is2025Member: boolean;
    providers: string[];
    enrollment: {
      completed: boolean;
      stayTierId: string;
      ticketStatus: string;
      vipNumber: number | null;
    } | null;
    breakdown: PricingBreakdown;
  }[];
  deactivatedUsers?: {
    id: string;
    name: string;
    email: string;
    phone: string;
    createdAt: string;
  }[];
}

interface PollItem {
  id: string;
  question: string;
  totalVotes: number;
}

interface AwardCat {
  id: string;
  title: string;
  emoji: string;
  totalVotes: number;
}

const CATEGORIES = [
  "DJ",
  "RAP",
  "DINNER",
  "DRINKS",
  "PERFORMANCE",
  "GAME",
  "AFTERPARTY",
  "OTHER",
];

export default function Admin2026Page() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [tab, setTab] = useState<
    "financials" | "events" | "pricing" | "guests" | "interactive" | "games" | "live"
  >("financials");
  const [data, setData] = useState<AdminOverview | null>(null);
  const [polls, setPolls] = useState<PollItem[]>([]);
  const [awards, setAwards] = useState<AwardCat[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");

  // Event Builder state
  const [evForm, setEvForm] = useState({
    title: "",
    description: "",
    category: "DJ",
    icon: "🎧",
    startTime: "23:00",
    endTime: "02:00",
    pricingMode: "FIXED",
    price: 0,
    capacity: "",
    isMandatory: false,
  });

  // Pricing & Settings form
  const [settingsForm, setSettingsForm] = useState<
    AdminOverview["settings"] | null
  >(null);
  const [notifyGuests, setNotifyGuests] = useState(false);

  // Interactive creation forms
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState("Option A, Option B, Option C");
  const [awardTitle, setAwardTitle] = useState("");
  const [awardEmoji, setAwardEmoji] = useState("🏆");

  // Live Event Callout form
  const [callEventId, setCallEventId] = useState<string>("");
  const [callCustomTitle, setCallCustomTitle] = useState("");
  const [callCustomIcon, setCallCustomIcon] = useState("⚡");
  const [callMinutes, setCallMinutes] = useState(5);
  const [callNote, setCallNote] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/admin");
    } else if (status === "authenticated" && !session?.user?.isAdmin) {
      router.push("/dashboard");
    }
  }, [status, session, router]);

  const fetchAll = async () => {
    try {
      const [ovRes, pRes, aRes] = await Promise.all([
        fetch("/api/admin/2026/overview"),
        fetch("/api/polls"),
        fetch("/api/awards"),
      ]);
      if (ovRes.ok) {
        const ov: AdminOverview = await ovRes.json();
        setData(ov);
        setSettingsForm(ov.settings);
        setCallEventId((prev) => prev || ov.events[0]?.id || "__CUSTOM__");
      }
      if (pRes.ok) setPolls(await pRes.json());
      if (aRes.ok) {
        const ad = await aRes.json();
        setAwards(ad.categories || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.isAdmin) fetchAll();
  }, [session?.user?.isAdmin]);

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(""), 3500);
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/2026/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...evForm,
        price: Number(evForm.price) || 0,
        capacity: evForm.capacity ? Number(evForm.capacity) : null,
      }),
    });
    if (res.ok) {
      setEvForm({
        title: "",
        description: "",
        category: "DJ",
        icon: "🎧",
        startTime: "23:00",
        endTime: "02:00",
        pricingMode: "FIXED",
        price: 0,
        capacity: "",
        isMandatory: false,
      });
      flash("Event added to 2026 lineup!");
      fetchAll();
    }
  };

  const handleSaveSettings = async (extra: Record<string, unknown> = {}) => {
    if (!settingsForm) return;
    const res = await fetch("/api/admin/2026/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...settingsForm,
        notifyGuests,
        ...extra,
      }),
    });
    if (res.ok) {
      flash("2026 settings saved!");
      fetchAll();
    }
  };

  const handleUpdateTicket = async (userId: string, ticketStatus: string) => {
    const res = await fetch(`/api/admin/2026/enrollment/${userId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ticketStatus }),
    });
    if (res.ok) {
      flash(`Updated pass status to ${ticketStatus}`);
      fetchAll();
    }
  };

  const handleToggleBodyguard = async (userId: string, current: boolean) => {
    const res = await fetch("/api/admin/bodyguard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, isBodyguard: !current }),
    });
    if (res.ok) {
      flash("Bodyguard role updated");
      fetchAll();
    }
  };

  const handleToggleDeactivate = async (
    userId: string,
    userName: string,
    action: "deactivate" | "reactivate"
  ) => {
    if (
      action === "deactivate" &&
      !window.confirm(
        `${userName} hesabını deaktive etmek istiyor musun? Girişi ve 2027 listelerindeki görünürlüğü kapanır; geri açılabilir.`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/admin/2026/users/${userId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    const d = await res.json().catch(() => ({}));
    if (res.ok) {
      flash(
        action === "deactivate"
          ? `${userName} deaktive edildi`
          : `${userName} tekrar aktifleştirildi`
      );
      fetchAll();
    } else {
      flash(d.error || "İşlem başarısız");
    }
  };

  if (status === "loading" || loading || !data || !settingsForm) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  const tabs = [
    { id: "financials" as const, label: "Financials", icon: BarChart3 },
    { id: "events" as const, label: "Event Builder", icon: CalendarPlus },
    { id: "pricing" as const, label: "Pricing & House", icon: Coins },
    { id: "guests" as const, label: "Guests & Passes", icon: Users },
    { id: "interactive" as const, label: "Santa & Polls", icon: Gift },
    { id: "games" as const, label: "Oyunlar & KP", icon: Dices },
    { id: "live" as const, label: "Live Party", icon: Radio },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ECE9E1]/15 pb-5">
        <div>
          <span className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · yönetim
          </span>
          <h1 className="font-serif-editorial text-4xl text-[#ECE9E1] mt-1">
            Yönetim Paneli
          </h1>
        </div>
        {feedback && (
          <div className="px-3.5 py-2 border border-emerald-400/50 bg-emerald-500/10 text-emerald-200 text-xs font-mono-code">
            ✓ {feedback}
          </div>
        )}
      </div>

      {/* Tab Bar (equal-width responsive segmented grid) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 w-full border border-[#ECE9E1]/20 bg-[#151513] p-1 gap-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`w-full px-3 py-2.5 min-h-[42px] text-xs font-mono-code flex items-center justify-center gap-1.5 text-center cursor-pointer transition ${
                tab === t.id
                  ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                  : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: FINANCIALS */}
      {tab === "financials" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="club-card p-5">
              <div className="text-xs font-mono-code text-slate-400">EXPECTED REVENUE</div>
              <div className="font-mono-code font-bold text-2xl text-white mt-1">
                {data.stats.totalExpectedRevenue.toLocaleString()} ₺
              </div>
            </div>
            <div className="club-card-crimson p-5">
              <div className="text-xs font-mono-code text-[#ff8aa8]">COLLECTED (ACTIVATED)</div>
              <div className="font-mono-code font-bold text-2xl text-white mt-1">
                {data.stats.totalCollectedRevenue.toLocaleString()} ₺
              </div>
            </div>
            <div className="club-card p-5">
              <div className="text-xs font-mono-code text-slate-400">ENROLLED / TOTAL</div>
              <div className="font-mono-code font-bold text-2xl text-white mt-1">
                {data.stats.enrolledGuestsCount} / {data.stats.totalUsers}
              </div>
              <div className="text-[11px] font-mono-code text-slate-400 mt-1">
                Public landing shows {data.stats.displayEnrolledCount}
              </div>
            </div>
            <div className="club-card p-5">
              <div className="text-xs font-mono-code text-slate-400">VIP ACTIVATED</div>
              <div className="font-mono-code font-bold text-2xl text-emerald-300 mt-1">
                {data.stats.activatedCount}{" "}
                <span className="text-xs text-amber-300">
                  ({data.stats.pendingCount} pending)
                </span>
              </div>
            </div>
          </div>

          <div className="club-card p-6 overflow-x-auto">
            <h2 className="font-display font-bold text-xl text-white mb-4">
              Per-Event Headcount & Revenue
            </h2>
            <table className="w-full min-w-[520px] text-sm text-left">
              <thead>
                <tr className="border-b border-white/10 text-xs font-mono-code text-slate-400">
                  <th className="py-2.5 pr-4">Event</th>
                  <th className="py-2.5 pr-4">Category</th>
                  <th className="py-2.5 pr-4">Mode</th>
                  <th className="py-2.5 pr-4">Joining</th>
                  <th className="py-2.5">Projected ₺</th>
                </tr>
              </thead>
              <tbody>
                {data.events.map((ev) => (
                  <tr key={ev.id} className="border-b border-white/5">
                    <td className="py-3 pr-4 font-medium text-white">
                      {ev.icon} {ev.title}
                    </td>
                    <td className="py-3 pr-4 font-mono-code text-xs text-slate-300">
                      {ev.category}
                    </td>
                    <td className="py-3 pr-4 font-mono-code text-xs text-cyan-300">
                      {ev.pricingMode}
                    </td>
                    <td className="py-3 pr-4 font-mono-code text-white">
                      {ev.joiningCount}
                    </td>
                    <td className="py-3 font-mono-code text-white">
                      {ev.projectedRevenue.toLocaleString()} ₺
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: EVENT BUILDER */}
      {tab === "events" && (
        <div className="grid lg:grid-cols-12 gap-6">
          <form onSubmit={handleCreateEvent} className="lg:col-span-5 club-card p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-white">
              Add 2026 Event / Set
            </h2>
            <input
              type="text"
              value={evForm.title}
              onChange={(e) => setEvForm({ ...evForm, title: e.target.value })}
              placeholder="DJ Performance, Rap Set, Dinner..."
              className="input-club"
              required
            />
            <textarea
              value={evForm.description}
              onChange={(e) =>
                setEvForm({ ...evForm, description: e.target.value })
              }
              rows={2}
              placeholder="Description..."
              className="input-club resize-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={evForm.category}
                onChange={(e) => setEvForm({ ...evForm, category: e.target.value })}
                className="input-club"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} className="bg-zinc-900">
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={evForm.icon}
                onChange={(e) => setEvForm({ ...evForm, icon: e.target.value })}
                placeholder="Emoji (🎧)"
                className="input-club"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                value={evForm.startTime}
                onChange={(e) =>
                  setEvForm({ ...evForm, startTime: e.target.value })
                }
                placeholder="Start (23:00)"
                className="input-club"
              />
              <input
                type="text"
                value={evForm.endTime}
                onChange={(e) => setEvForm({ ...evForm, endTime: e.target.value })}
                placeholder="End (02:00)"
                className="input-club"
              />
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              <select
                value={evForm.pricingMode}
                onChange={(e) =>
                  setEvForm({ ...evForm, pricingMode: e.target.value })
                }
                className="input-club text-xs"
              >
                <option value="FIXED" className="bg-zinc-900">FIXED</option>
                <option value="SPLIT" className="bg-zinc-900">SPLIT</option>
                <option value="FREE" className="bg-zinc-900">FREE</option>
                <option value="TBA" className="bg-zinc-900">TBA</option>
              </select>
              <input
                type="number"
                value={evForm.price}
                onChange={(e) =>
                  setEvForm({ ...evForm, price: Number(e.target.value) })
                }
                placeholder="Price ₺"
                className="input-club text-xs"
              />
              <input
                type="number"
                value={evForm.capacity}
                onChange={(e) =>
                  setEvForm({ ...evForm, capacity: e.target.value })
                }
                placeholder="Cap (opt)"
                className="input-club text-xs"
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={evForm.isMandatory}
                onChange={(e) =>
                  setEvForm({ ...evForm, isMandatory: e.target.checked })
                }
                className="accent-[#ff124f]"
              />
              Mandatory for all guests
            </label>
            <button type="submit" className="btn-neon w-full">
              <Plus className="w-4 h-4" />
              Create Event
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {data.events.map((ev) => (
              <div
                key={ev.id}
                className="club-card p-5 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{ev.icon}</span>
                    <span className="font-mono-code text-[10px] px-2 py-0.5 rounded bg-white/10 text-cyan-300">
                      {ev.category}
                    </span>
                    {ev.isMandatory && (
                      <span className="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#ff124f]/20 text-[#ff8aa8]">
                        MANDATORY
                      </span>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-lg text-white mt-1">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {ev.startTime || "--"} • {ev.pricingMode} ({ev.price} ₺) •{" "}
                    {ev.joiningCount} joining
                  </p>
                </div>
                <button
                  onClick={async () => {
                    if (!confirm("Delete event?")) return;
                    await fetch(`/api/2026/events/${ev.id}`, {
                      method: "DELETE",
                    });
                    fetchAll();
                  }}
                  className="p-2 rounded-lg text-slate-400 hover:text-[#ff124f]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PRICING & HOUSE TIERS */}
      {tab === "pricing" && (
        <div className="club-card p-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Event Title
              </label>
              <input
                type="text"
                value={settingsForm.eventTitle}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, eventTitle: e.target.value })
                }
                className="input-club"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Venue Title
              </label>
              <input
                type="text"
                value={settingsForm.venueTitle}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, venueTitle: e.target.value })
                }
                className="input-club"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Evin Açık Adresi (Onaylananlara Gösterilir)
              </label>
              <input
                type="text"
                value={settingsForm.venueAddress || ""}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, venueAddress: e.target.value })
                }
                className="input-club"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Google Maps Linki (Onaylı Biletlerde Açılır)
              </label>
              <input
                type="url"
                value={settingsForm.venueMapsUrl || ""}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, venueMapsUrl: e.target.value })
                }
                placeholder="https://maps.app.goo.gl/..."
                className="input-club"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Payment IBAN
              </label>
              <input
                type="text"
                value={settingsForm.paymentIban || ""}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, paymentIban: e.target.value })
                }
                className="input-club"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Payment Recipient Name
              </label>
              <input
                type="text"
                value={settingsForm.paymentRecipient || ""}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    paymentRecipient: e.target.value,
                  })
                }
                className="input-club"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Payment Note
              </label>
              <input
                type="text"
                value={settingsForm.paymentNote || ""}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, paymentNote: e.target.value })
                }
                className="input-club"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 grid sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Base Expense Mode
              </label>
              <select
                value={settingsForm.baseExpensePricingMode}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    baseExpensePricingMode: e.target.value,
                  })
                }
                className="input-club"
              >
                <option value="FIXED" className="bg-zinc-900">FIXED (Per Person)</option>
                <option value="SPLIT" className="bg-zinc-900">SPLIT (Total Pool)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Base Price Per Person (₺)
              </label>
              <input
                type="number"
                value={settingsForm.baseExpensePrice}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    baseExpensePrice: Number(e.target.value),
                  })
                }
                className="input-club"
              />
            </div>
            <div>
              <label className="block text-xs font-mono-code text-slate-400 mb-1">
                Base Total Pool (if SPLIT)
              </label>
              <input
                type="number"
                value={settingsForm.baseExpenseTotalPool}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    baseExpenseTotalPool: Number(e.target.value),
                  })
                }
                className="input-club"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-4">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-mono-code text-slate-400 mb-1">
                  House Pricing Mode
                </label>
                <select
                  value={settingsForm.housePricingMode}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      housePricingMode: e.target.value,
                    })
                  }
                  className="input-club"
                >
                  <option value="FREE" className="bg-zinc-900">FREE (Ücretsiz / Ev Masrafı Yok)</option>
                  <option value="TBA" className="bg-zinc-900">TBA (Kişi Sayısına Göre)</option>
                  <option value="TIERED" className="bg-zinc-900">TIERED (Stay Tiers)</option>
                  <option value="FIXED" className="bg-zinc-900">FIXED (Flat Share)</option>
                  <option value="SPLIT" className="bg-zinc-900">SPLIT (Villa Pool)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono-code text-slate-400 mb-1">
                  House Fixed Price (₺)
                </label>
                <input
                  type="number"
                  value={settingsForm.houseFixedPrice}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      houseFixedPrice: Number(e.target.value),
                    })
                  }
                  className="input-club"
                />
              </div>
              <div>
                <label className="block text-xs font-mono-code text-slate-400 mb-1">
                  House Total Pool (if SPLIT)
                </label>
                <input
                  type="number"
                  value={settingsForm.houseTotalPool}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      houseTotalPool: Number(e.target.value),
                    })
                  }
                  className="input-club"
                />
              </div>
            </div>

            {settingsForm.housePricingMode === "TIERED" && (
              <div className="space-y-3">
                <div className="text-xs font-mono-code text-cyan-300 uppercase">
                  Stay Tiers
                </div>
                {settingsForm.stayTiers.map((tier, idx) => (
                  <div
                    key={tier.id}
                    className="p-4 rounded-xl bg-white/[0.03] border border-white/10 grid sm:grid-cols-4 gap-3"
                  >
                    <input
                      type="text"
                      value={tier.name}
                      onChange={(e) => {
                        const next = [...settingsForm.stayTiers];
                        next[idx] = { ...tier, name: e.target.value };
                        setSettingsForm({ ...settingsForm, stayTiers: next });
                      }}
                      placeholder="English Name"
                      className="input-club text-xs"
                    />
                    <input
                      type="text"
                      value={tier.nameTr}
                      onChange={(e) => {
                        const next = [...settingsForm.stayTiers];
                        next[idx] = { ...tier, nameTr: e.target.value };
                        setSettingsForm({ ...settingsForm, stayTiers: next });
                      }}
                      placeholder="Turkish Name"
                      className="input-club text-xs"
                    />
                    <select
                      value={tier.pricingMode}
                      onChange={(e) => {
                        const next = [...settingsForm.stayTiers];
                        next[idx] = {
                          ...tier,
                          pricingMode: e.target.value === "SPLIT" ? "SPLIT" : "FIXED",
                        };
                        setSettingsForm({ ...settingsForm, stayTiers: next });
                      }}
                      className="input-club text-xs"
                    >
                      <option value="FIXED" className="bg-zinc-900">FIXED</option>
                      <option value="SPLIT" className="bg-zinc-900">SPLIT</option>
                    </select>
                    <input
                      type="number"
                      value={tier.pricingMode === "SPLIT" ? tier.totalPool : tier.price}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const next = [...settingsForm.stayTiers];
                        next[idx] =
                          tier.pricingMode === "SPLIT"
                            ? { ...tier, totalPool: val }
                            : { ...tier, price: val };
                        setSettingsForm({ ...settingsForm, stayTiers: next });
                      }}
                      placeholder="Amount ₺"
                      className="input-club text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => handleSaveSettings()}
            className="btn-neon"
          >
            <Save className="w-4 h-4" />
            Save All Pricing & House Config
          </button>
        </div>
      )}

      {/* TAB 4: GUESTS & TICKETS */}
      {tab === "guests" && (
        <div className="club-card p-6 overflow-x-auto space-y-4">
          {(data.stats.dormant2025Count || 0) > 0 && (
            <div className="text-xs font-mono-code text-[#9A968C] border border-[#ECE9E1]/15 bg-black/25 px-3 py-2">
              {data.stats.dormant2025Count} eski 2025 misafir hesabı /2025 arşivinde saklanıyor — bu yıl herkes yeni hesap açıyor (Admin hesabı aktif kalır).
            </div>
          )}
          <table className="w-full min-w-[600px] text-sm text-left">
            <thead>
              <tr className="border-b border-white/10 text-xs font-mono-code text-slate-400">
                <th className="py-3 pr-4">Guest</th>
                <th className="py-3 pr-4">Auth</th>
                <th className="py-3 pr-4">Stay Tier</th>
                <th className="py-3 pr-4">Owed ₺</th>
                <th className="py-3 pr-4">Katılım Durumu</th>
                <th className="py-3">Role</th>
              </tr>
            </thead>
            <tbody>
              {data.guests.map((g) => (
                <tr key={g.id} className="border-b border-white/5">
                  <td className="py-3 pr-4">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        name={g.name}
                        avatarUrl={g.avatarUrl}
                        size="sm"
                        is2025Member={g.is2025Member}
                      />
                      <div>
                        <div className="font-semibold text-white">{g.name}</div>
                        <div className="text-[11px] text-slate-400">{g.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-4 font-mono-code text-xs text-slate-300">
                    {g.providers.length > 0 ? g.providers.join(", ") : "credentials"}
                  </td>
                  <td className="py-3 pr-4 text-xs text-slate-300">
                    {g.enrollment?.completed ? g.breakdown.house.stayTierName : "Not enrolled"}
                  </td>
                  <td className="py-3 pr-4 font-mono-code font-bold text-white">
                    {g.breakdown.totalAmount.toLocaleString()} ₺
                  </td>
                  <td className="py-3 pr-4">
                    <select
                      value={g.enrollment?.ticketStatus || "NOT_ACTIVATED"}
                      onChange={(e) => handleUpdateTicket(g.id, e.target.value)}
                      className="input-club py-1.5 text-xs w-40"
                    >
                      <option value="NOT_ACTIVATED" className="bg-zinc-900">NOT_ACTIVATED</option>
                      <option value="PAYMENT_PENDING" className="bg-zinc-900">PAYMENT_PENDING</option>
                      <option value="ACTIVATED" className="bg-zinc-900">ACTIVATED</option>
                    </select>
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => handleToggleBodyguard(g.id, g.isBodyguard)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono-code cursor-pointer ${
                          g.isBodyguard
                            ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/40"
                            : "bg-white/5 text-slate-400"
                        }`}
                      >
                        <Shield className="w-3 h-3 inline mr-1" />
                        {g.isBodyguard ? "Bodyguard" : "Guest"}
                      </button>
                      {!g.isAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            handleToggleDeactivate(g.id, g.name, "deactivate")
                          }
                          className="px-2.5 py-1 rounded-lg text-xs font-mono-code bg-[#E52E2D]/15 text-[#f7a8a8] border border-[#E52E2D]/35 hover:bg-[#E52E2D]/25 cursor-pointer"
                        >
                          Deaktive Et
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {data.deactivatedUsers && data.deactivatedUsers.length > 0 && (
            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <div className="font-mono-code text-xs uppercase text-[#9A968C]">
                Deaktive Edilmiş Hesaplar ({data.deactivatedUsers.length})
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                {data.deactivatedUsers.map((du) => (
                  <div
                    key={du.id}
                    className="p-3 border border-white/10 bg-black/30 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">
                        {du.name}
                      </div>
                      <div className="text-[11px] font-mono-code text-slate-400 truncate">
                        {du.email}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleToggleDeactivate(du.id, du.name, "reactivate")
                      }
                      className="px-2.5 py-1 text-[11px] font-mono-code border border-emerald-400/40 text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 shrink-0 cursor-pointer"
                    >
                      Aktifleştir
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 5: SECRET SANTA, POLLS & AWARDS */}
      {tab === "interactive" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="club-card p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
              <Gift className="w-5 h-5 text-[#ff124f]" />
              Secret Santa Engine ({data.stats.santaCount} opted in)
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={settingsForm.secretSantaBudget}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    secretSantaBudget: e.target.value,
                  })
                }
                placeholder="400 ₺"
                className="input-club"
              />
              <button
                onClick={() => handleSaveSettings()}
                className="btn-ghost shrink-0"
              >
                Save Budget
              </button>
            </div>
            <div className="flex gap-3">
              <button
                onClick={async () => {
                  const res = await fetch("/api/admin/secret-santa/draw", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({}),
                  });
                  const d = await res.json();
                  if (!res.ok) alert(d.error);
                  else {
                    flash(`Drew matches for ${d.count} guests!`);
                    fetchAll();
                  }
                }}
                className="btn-neon flex-1"
              >
                Run Secret Santa Draw
              </button>
              <button
                onClick={async () => {
                  if (!confirm("Reset draw?")) return;
                  await fetch("/api/admin/secret-santa/draw", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ reset: true }),
                  });
                  flash("Draw reset");
                  fetchAll();
                }}
                className="btn-ghost"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="club-card p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Party Awards & Live Polls
            </h2>
            <label className="flex items-center gap-2 text-sm text-white">
              <input
                type="checkbox"
                checked={settingsForm.awardsVotingEnabled}
                onChange={(e) =>
                  handleSaveSettings({ awardsVotingEnabled: e.target.checked })
                }
                className="accent-[#ff124f]"
              />
              Enable Party Awards Voting
            </label>

            <div className="flex gap-2">
              <input
                type="text"
                value={awardEmoji}
                onChange={(e) => setAwardEmoji(e.target.value)}
                className="input-club w-16 text-center"
              />
              <input
                type="text"
                value={awardTitle}
                onChange={(e) => setAwardTitle(e.target.value)}
                placeholder="New Award Category..."
                className="input-club flex-1"
              />
              <button
                onClick={async () => {
                  if (!awardTitle.trim()) return;
                  await fetch("/api/awards", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ title: awardTitle, emoji: awardEmoji }),
                  });
                  setAwardTitle("");
                  fetchAll();
                }}
                className="btn-chrome px-4 text-xs"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {awards.map((a) => (
                <span
                  key={a.id}
                  className="px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs flex items-center gap-1.5"
                >
                  {a.emoji} {a.title} ({a.totalVotes})
                  <button
                    onClick={async () => {
                      await fetch(`/api/awards/${a.id}`, { method: "DELETE" });
                      fetchAll();
                    }}
                    className="text-slate-400 hover:text-[#ff124f]"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <div className="pt-3 border-t border-white/10 space-y-2">
              <input
                type="text"
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                placeholder="Create a Live Poll question..."
                className="input-club text-xs"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={pollOptions}
                  onChange={(e) => setPollOptions(e.target.value)}
                  placeholder="Comma-separated options"
                  className="input-club text-xs flex-1"
                />
                <button
                  onClick={async () => {
                    await fetch("/api/polls", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        question: pollQuestion,
                        options: pollOptions.split(",").map((s) => s.trim()),
                      }),
                    });
                    setPollQuestion("");
                    fetchAll();
                  }}
                  className="btn-neon px-4 text-xs"
                >
                  Add Poll
                </button>
              </div>
              {polls.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between text-xs text-slate-300 bg-white/[0.03] px-3 py-2 rounded-lg"
                >
                  <span>{p.question} ({p.totalVotes} votes)</span>
                  <button
                    onClick={async () => {
                      await fetch(`/api/polls/${p.id}`, { method: "DELETE" });
                      fetchAll();
                    }}
                    className="text-[#ff8aa8]"
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "games" && <AdminGamesManager onFlash={flash} />}

      {/* TAB 6: LIVE PARTY CONTROLS */}
      {tab === "live" && (
        <div className="club-card-crimson p-6 sm:p-8 space-y-6 max-w-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display font-bold text-2xl text-white flex items-center gap-2">
                <Flame className="w-6 h-6 text-[#ff124f]" />
                Party-Night Live Controls
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Control live tickers and trigger celebratory effects for everyone connected.
              </p>
            </div>
            <button
              onClick={() =>
                handleSaveSettings({
                  partyNightMode: !settingsForm.partyNightMode,
                })
              }
              className={`px-4 py-2 rounded-xl font-mono-code text-xs font-bold cursor-pointer ${
                settingsForm.partyNightMode
                  ? "bg-emerald-500 text-black"
                  : "bg-white/10 text-white"
              }`}
            >
              {settingsForm.partyNightMode ? "PARTY MODE: ON" : "PARTY MODE: OFF"}
            </button>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-mono-code uppercase text-slate-300">
              Live Announcement Banner (leave empty to clear)
            </label>
            <input
              type="text"
              value={settingsForm.liveAnnouncement || ""}
              onChange={(e) =>
                setSettingsForm({
                  ...settingsForm,
                  liveAnnouncement: e.target.value,
                })
              }
              placeholder="Dinner is served on the ground floor! / Midnight countdown in 5 mins!"
              className="input-club"
            />
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <input
                type="checkbox"
                checked={notifyGuests}
                onChange={(e) => setNotifyGuests(e.target.checked)}
                className="accent-[#ff124f]"
              />
              Also send in-app notification to all guests
            </label>
            <button
              onClick={() => handleSaveSettings()}
              className="btn-chrome text-sm"
            >
              Publish Announcement
            </button>
          </div>

          <div className="pt-5 border-t border-[#ECE9E1]/15 space-y-4">
            <div>
              <h3 className="font-display font-bold text-lg text-[#ECE9E1]">
                Etkinlik Çağır (Ana Ekranda Geri Sayım)
              </h3>
              <p className="text-xs text-[#9A968C] mt-0.5">
                Saat saat akış yerine sırası gelen etkinliği buradan çağır; ana ekranda, üst bantta ve canlı TV ekranında geri sayım çıkar.
              </p>
            </div>

            {(() => {
              const currentCall = formatEventCalloutState(settingsForm);
              if (!currentCall.active) return null;
              return (
                <div className="p-3.5 border border-[#E52E2D] bg-[#E52E2D]/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs">
                    <span className="font-mono-code text-[#FACC15] uppercase mr-2">
                      AKTİF ÇAĞRI:
                    </span>
                    <span className="font-semibold text-white">
                      {currentCall.icon} {currentCall.title}
                    </span>
                    <span className="font-mono-code text-[#ECE9E1]/80 ml-2">
                      ({currentCall.status === "LIVE_NOW" ? "ŞİMDİ" : currentCall.countdownLabel})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveSettings({ clearEventCall: true })}
                    className="btn-ghost text-xs py-1.5 px-3"
                  >
                    Çağrıyı Bitir
                  </button>
                </div>
              );
            })()}

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-mono-code uppercase text-[#9A968C] mb-1">
                  Etkinlik Seç
                </label>
                <select
                  value={callEventId}
                  onChange={(e) => setCallEventId(e.target.value)}
                  className="input-club text-sm"
                >
                  {data.events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.icon} {ev.title}
                    </option>
                  ))}
                  <option value="__CUSTOM__">⚡ Özel Etkinlik / Çağrı</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono-code uppercase text-[#9A968C] mb-1">
                  Kaç Dakika Sonra Başlasın?
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[0, 5, 10, 15, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setCallMinutes(m)}
                      className={`px-2.5 py-1.5 text-xs font-mono-code border cursor-pointer ${
                        callMinutes === m
                          ? "bg-[#ECE9E1] text-[#0E0E0D] border-[#ECE9E1] font-bold"
                          : "border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1]"
                      }`}
                    >
                      {m === 0 ? "Şimdi" : `${m} dk`}
                    </button>
                  ))}
                  <input
                    type="number"
                    min={0}
                    max={360}
                    value={callMinutes}
                    onChange={(e) => setCallMinutes(Math.max(0, Number(e.target.value) || 0))}
                    className="input-club w-20 text-xs py-1.5"
                    aria-label="Özel dakika"
                  />
                </div>
              </div>
            </div>

            {callEventId === "__CUSTOM__" && (
              <div className="grid sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  value={callCustomTitle}
                  onChange={(e) => setCallCustomTitle(e.target.value)}
                  placeholder="Özel etkinlik başlığı..."
                  className="input-club sm:col-span-3 text-sm"
                />
                <input
                  type="text"
                  value={callCustomIcon}
                  onChange={(e) => setCallCustomIcon(e.target.value)}
                  placeholder="İkon (⚡)"
                  className="input-club text-sm"
                />
              </div>
            )}

            <input
              type="text"
              value={callNote}
              onChange={(e) => setCallNote(e.target.value)}
              placeholder="Kısa not (ör: Salonda toplanıyoruz, içecekler hazır!)"
              className="input-club text-sm"
            />

            <button
              type="button"
              onClick={() => {
                const chosen = data.events.find((e) => e.id === callEventId);
                const title =
                  callEventId === "__CUSTOM__"
                    ? callCustomTitle.trim()
                    : chosen?.title || "";
                if (!title) {
                  flash("Lütfen çağrılacak etkinlik başlığını seç veya yaz.");
                  return;
                }
                const icon =
                  callEventId === "__CUSTOM__"
                    ? callCustomIcon.trim() || "⚡"
                    : chosen?.icon || "⚡";
                handleSaveSettings({
                  calledEventId: chosen?.id || null,
                  calledEventTitle: title,
                  calledEventIcon: icon,
                  calledEventNote: callNote.trim() || null,
                  calledEventMinutes: callMinutes,
                });
              }}
              className="btn-chrome text-sm w-full sm:w-auto"
            >
              <Radio className="w-4 h-4" />
              Etkinliği Çağır (Geri Sayım Başlat)
            </button>
          </div>

          <div className="pt-5 border-t border-[#ECE9E1]/15">
            <button
              onClick={() => handleSaveSettings({ triggerFireworks: true })}
              className="btn-neon w-full py-3.5 text-sm"
            >
              <Sparkles className="w-4 h-4" />
              Gece Yarısı Kutlamasını Tetikle
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
