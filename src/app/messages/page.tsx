"use client";

import { useEffect, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCheck, Search, Send, Trash2, X } from "lucide-react";
import Avatar from "@/components/Avatar";
import { useLanguage } from "@/components/LanguageProvider";

interface Guest {
  id: string;
  name: string;
  avatarUrl: string | null;
  is2025Member: boolean;
}

interface Thread {
  user: { id: string; name: string; avatarUrl: string | null };
  lastMessage: string;
  lastAt: string;
  unreadCount: number;
}

interface ChatMsg {
  id: string;
  senderId: string;
  recipientId: string;
  content: string;
  createdAt: string;
}

interface Notif {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  read: boolean;
  createdAt: string;
}

function MessagesContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialWith = searchParams.get("with");
  const initialTab =
    searchParams.get("tab") === "notifications" ? "notifications" : "dms";
  const { language, t26 } = useLanguage();

  const [tab, setTab] = useState<"dms" | "notifications">(initialTab);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [activeUserId, setActiveUserId] = useState<string | null>(initialWith);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [notifications, setNotifications] = useState<Notif[]>([]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/messages");
    }
  }, [status, router]);

  const loadOverview = async () => {
    const [mRes, gRes, nRes] = await Promise.all([
      fetch("/api/messages"),
      fetch("/api/social/guests?includeAdmins=1"),
      fetch("/api/notifications"),
    ]);
    if (mRes.ok) {
      const md = await mRes.json();
      setThreads(md.threads || []);
    }
    if (gRes.ok) setGuests(await gRes.json());
    if (nRes.ok) {
      const nd = await nRes.json();
      setNotifications(nd.notifications || []);
    }
  };

  const loadChat = async (withId: string) => {
    const res = await fetch(`/api/messages?withUserId=${withId}`);
    if (res.ok) {
      const d = await res.json();
      setMessages(d.messages || []);
    }
  };

  useEffect(() => {
    if (session?.user?.id) loadOverview();
  }, [session?.user?.id]);

  useEffect(() => {
    if (!session?.user?.id || !activeUserId) return;
    loadChat(activeUserId);
    const id = setInterval(() => loadChat(activeUserId), 8000);
    return () => clearInterval(id);
  }, [session?.user?.id, activeUserId]);

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUserId || !draft.trim()) return;
    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipientId: activeUserId, content: draft }),
    });
    if (res.ok) {
      setDraft("");
      await Promise.all([loadChat(activeUserId), loadOverview()]);
    }
  };

  const markAllRead = async () => {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    loadOverview();
  };

  const deleteNotif = async (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const clearAllNotifs = async () => {
    setNotifications([]);
    await fetch("/api/notifications", { method: "DELETE" }).catch(() => {});
  };

  if (status === "loading" || !session) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  const activeGuest = guests.find((g) => g.id === activeUserId);
  const filteredGuests = guests.filter(
    (g) =>
      g.id !== session.user.id &&
      g.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 xl:pb-20 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ECE9E1]/15 pb-5">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span>
          </div>
          <h1 className="font-serif-editorial text-4xl text-[#ECE9E1] mt-1">
            {t26("navMessages")}
          </h1>
        </div>
        <div className="grid grid-cols-2 w-full sm:w-[300px] border border-[#ECE9E1]/20 bg-[#151513] p-1 gap-1 shrink-0">
          <button
            onClick={() => setTab("dms")}
            className={`w-full px-3 py-2 min-h-[40px] text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
              tab === "dms"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
            }`}
          >
            {language === "tr" ? "Sohbetler" : "Direct Messages"}
          </button>
          <button
            onClick={() => setTab("notifications")}
            className={`w-full px-3 py-2 min-h-[40px] text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
              tab === "notifications"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
            }`}
          >
            {language === "tr" ? "Bildirimler" : "Notifications"}
          </button>
        </div>
      </div>

      {tab === "dms" ? (
        <div className="grid md:grid-cols-12 gap-4 min-h-[480px]">
          <div
            className={`${
              activeUserId ? "hidden md:flex" : "flex"
            } md:col-span-4 club-card p-4 space-y-3 flex-col`}
          >
            <div className="relative">
              <Search className="w-4 h-4 text-[#9A968C] absolute left-3 top-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={language === "tr" ? "Kişi ara..." : "Search..."}
                className="input-club pl-9 py-2 text-xs"
              />
            </div>

            {threads.length > 0 && !search && (
              <div className="space-y-1">
                <div className="font-mono-code text-[10px] uppercase text-[#9A968C] px-1">
                  Son sohbetler
                </div>
                {threads.map((t) => (
                  <button
                    key={t.user.id}
                    onClick={() => setActiveUserId(t.user.id)}
                    className={`w-full flex items-center justify-between gap-2 p-2.5 text-left transition cursor-pointer ${
                      activeUserId === t.user.id
                        ? "bg-[#1C1C19] border border-[#ECE9E1]/30"
                        : "hover:bg-[#1C1C19]/50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={t.user.name} avatarUrl={t.user.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#ECE9E1] truncate">
                          {t.user.name}
                        </div>
                        <div className="text-[11px] text-[#9A968C] truncate">
                          {t.lastMessage}
                        </div>
                      </div>
                    </div>
                    {t.unreadCount > 0 && (
                      <span className="px-1.5 py-0.5 bg-[#E52E2D] text-[10px] text-white font-mono-code">
                        {t.unreadCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-1 overflow-y-auto max-h-72 pt-2 border-t border-[#ECE9E1]/10">
              <div className="font-mono-code text-[10px] uppercase text-[#9A968C] px-1">
                Herkes
              </div>
              {filteredGuests.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setActiveUserId(g.id)}
                  className={`w-full flex items-center gap-2.5 p-2 text-left transition cursor-pointer ${
                    activeUserId === g.id ? "bg-[#1C1C19]" : "hover:bg-[#1C1C19]/50"
                  }`}
                >
                  <Avatar
                    name={g.name}
                    avatarUrl={g.avatarUrl}
                    size="xs"
                    is2025Member={g.is2025Member}
                  />
                  <span className="text-xs text-[#ECE9E1] truncate">{g.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div
            className={`${
              !activeUserId ? "hidden md:flex" : "flex"
            } md:col-span-8 club-card p-4 sm:p-5 flex-col justify-between`}
          >
            {!activeUserId ? (
              <div className="flex-1 flex items-center justify-center text-sm text-[#9A968C]">
                {language === "tr"
                  ? "Mesajlaşmak için soldan birini seç."
                  : "Pick someone from the list to chat."}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 pb-3 mb-3 border-b border-[#ECE9E1]/10">
                  <button
                    type="button"
                    onClick={() => setActiveUserId(null)}
                    className="md:hidden px-2 py-1 text-xs font-mono-code border border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1]"
                  >
                    ← {language === "tr" ? "Kişiler" : "List"}
                  </button>
                  <Avatar
                    name={activeGuest?.name || "Misafir"}
                    avatarUrl={activeGuest?.avatarUrl}
                    size="sm"
                  />
                  <div className="font-semibold text-[#ECE9E1]">
                    {activeGuest?.name || "Sohbet"}
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[360px] pr-1 mb-4">
                  {messages.length === 0 ? (
                    <p className="text-xs text-[#9A968C] text-center py-8">
                      İlk mesajı gönder.
                    </p>
                  ) : (
                    messages.map((m) => {
                      const mine = m.senderId === session.user.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex ${mine ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[78%] px-3.5 py-2.5 text-xs ${
                              mine
                                ? "bg-[#ECE9E1] text-[#0E0E0D]"
                                : "bg-[#0E0E0D] border border-[#ECE9E1]/15 text-[#ECE9E1]"
                            }`}
                          >
                            <div>{m.content}</div>
                            <div className="text-[10px] opacity-60 mt-1 font-mono-code">
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={sendMessage} className="flex gap-2">
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={
                      language === "tr" ? "Mesaj yaz..." : "Write a message..."
                    }
                    className="input-club text-sm min-w-0 flex-1"
                  />
                  <button type="submit" className="btn-chrome px-4">
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="club-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
              {language === "tr" ? "Son bildirimler" : "Recent notifications"}
            </h2>
            {notifications.length > 0 && (
              <div className="flex items-center gap-3">
                <button
                  onClick={markAllRead}
                  className="text-xs font-mono-code text-[#E52E2D] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-4 h-4" />
                  {language === "tr" ? "Hepsini okundu say" : "Mark all read"}
                </button>
                <button
                  onClick={clearAllNotifs}
                  className="text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {language === "tr" ? "Tümünü sil" : "Clear all"}
                </button>
              </div>
            )}
          </div>
          <div className="space-y-2">
            {notifications.length === 0 ? (
              <p className="text-sm text-[#9A968C]">Bildirim yok.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex items-start justify-between gap-3 p-3.5 border transition ${
                    n.read
                      ? "border-[#ECE9E1]/10 text-[#9A968C]"
                      : "border-[#E52E2D]/50 bg-[#E52E2D]/10 text-[#ECE9E1]"
                  }`}
                >
                  <Link
                    href={n.linkUrl || "/dashboard"}
                    onClick={() => {
                      if (!n.read) {
                        fetch("/api/notifications", {
                          method: "PATCH",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ id: n.id }),
                        }).catch(() => {});
                      }
                    }}
                    className="flex-1 min-w-0"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold">{n.title}</span>
                      <span className="font-mono-code text-[10px] text-[#9A968C]">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-xs opacity-80 mt-1">{n.body}</p>
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteNotif(n.id)}
                    className="p-1.5 text-[#9A968C] hover:text-[#E52E2D] shrink-0 cursor-pointer"
                    aria-label="Bildirimi sil"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="spinner" />
        </div>
      }
    >
      <MessagesContent />
    </Suspense>
  );
}
