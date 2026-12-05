"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Bell,
  CheckCheck,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  User,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import Avatar from "./Avatar";
import ThemeSwitcher from "./ThemeSwitcher";
import { useTheme2026 } from "./ThemeProvider";
import { isSoundEnabled, setSoundEnabled } from "@/lib/soundFx";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  linkUrl: string | null;
  read: boolean;
  createdAt: string;
}

export default function Navbar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { language, setLanguage, t26 } = useLanguage();
  const { themeId, setThemeId, bgEnabled, activeTheme, setPickerOpen } = useTheme2026();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [unreadDms, setUnreadDms] = useState(0);
  const [enrolled, setEnrolled] = useState<boolean | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const logoClicksRef = useRef<{ count: number; timer: ReturnType<typeof setTimeout> | null }>({
    count: 0,
    timer: null,
  });

  useEffect(() => {
    setSoundOn(isSoundEnabled());
  }, []);

  useEffect(() => {
    setNotifOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!notifOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [notifOpen]);

  useEffect(() => {
    if (!session?.user?.id) return;

    const loadBadges = async () => {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      try {
        const [notifRes, dmRes, enrRes] = await Promise.all([
          fetch("/api/notifications"),
          fetch("/api/messages"),
          fetch("/api/2026/enrollment"),
        ]);

        if (notifRes.ok) {
          const nData = await notifRes.json();
          setNotifications(nData.notifications || []);
          setUnreadNotifs(nData.unreadCount || 0);
        }
        if (dmRes.ok) {
          const dData = await dmRes.json();
          setUnreadDms(dData.totalUnread || 0);
        }
        if (enrRes.ok) {
          const eData = await enrRes.json();
          setEnrolled(Boolean(eData.enrollment?.completed));
        }
      } catch {
        // silent
      }
    };

    const onVis = () => {
      if (document.visibilityState === "visible") loadBadges();
    };
    loadBadges();
    const timer = setInterval(loadBadges, 30000);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [session?.user?.id]);

  const markAllRead = async () => {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      setUnreadNotifs(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch {
      // silent
    }
  };

  const markSingleRead = async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    setUnreadNotifs((c) => Math.max(0, c - 1));
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  };

  const deleteNotification = async (id: string) => {
    const target = notifications.find((n) => n.id === id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    if (target && !target.read) {
      setUnreadNotifs((c) => Math.max(0, c - 1));
    }
    await fetch(`/api/notifications?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  const clearAllNotifications = async () => {
    setNotifications([]);
    setUnreadNotifs(0);
    await fetch("/api/notifications", { method: "DELETE" }).catch(() => {});
  };

  if (pathname?.startsWith("/2025") || pathname?.startsWith("/live-screen")) {
    return null;
  }

  const navItems = session
    ? [
        { href: "/dashboard", label: t26("navHub") },
        { href: "/enroll", label: t26("navEnroll"), pulse: enrolled === false },
        { href: "/lineup", label: t26("navLineup") },
        { href: "/games", label: language === "tr" ? "Oyunlar" : "Games" },
        { href: "/social", label: t26("navSocial") },
        { href: "/playground", label: t26("navPlayground") },
        { href: "/fortune", label: language === "tr" ? "2027 Mesajım" : "2027 Message" },
        { href: "/ticket", label: t26("navVipPass") },
        { href: "/live-screen", label: language === "tr" ? "Canlı Ekran" : "TV Screen" },
        { href: "/2025", label: t26("navArchive2025") },
        ...(session.user.isAdmin
          ? [{ href: "/admin", label: t26("navAdmin") }]
          : []),
      ]
    : [
        { href: "/", label: "2027" },
        { href: "/live-screen", label: language === "tr" ? "Canlı Ekran" : "TV Screen" },
        { href: "/2025", label: t26("navArchive2025") },
      ];

  return (
    <header className="sticky top-0 z-40 pt-[env(safe-area-inset-top)] bg-[var(--bg-ink)]/95 backdrop-blur-sm border-b border-[#ECE9E1]/15">
      <div className="max-w-7xl mx-auto px-3 sm:px-5">
        <div className="flex items-center justify-between h-14 gap-2 sm:gap-3">
          {/* Typographic Wordmark + Active Universe Pill */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href={session ? "/dashboard" : "/"}
              onClick={(e) => {
                logoClicksRef.current.count += 1;
                if (logoClicksRef.current.timer) {
                  clearTimeout(logoClicksRef.current.timer);
                }
                if (logoClicksRef.current.count >= 3) {
                  e.preventDefault();
                  logoClicksRef.current.count = 0;
                  window.dispatchEvent(new CustomEvent("kiki27:logo-secret"));
                  return;
                }
                logoClicksRef.current.timer = setTimeout(() => {
                  logoClicksRef.current.count = 0;
                }, 850);
              }}
              className="flex items-baseline gap-1 shrink-0"
            >
              <span className="font-display font-bold tracking-tight text-xl text-[#ECE9E1]">
                kiki
              </span>
              <span className="font-serif-editorial italic text-xl text-[#E52E2D]">
                ’27
              </span>
            </Link>
            {bgEnabled && themeId !== "obsidian" && (
              <button
                type="button"
                lang="en"
                onClick={() => setPickerOpen(true)}
                className="hidden 2xl:inline-flex px-1.5 py-0.5 text-[9px] font-mono-code tracking-widest border border-[var(--ink-vermilion)]/50 text-[var(--ink-vermilion)] hover:bg-[var(--ink-vermilion)]/15 transition cursor-pointer shrink-0"
                title={language === "tr" ? "Aktif tema — değiştir" : "Active theme — switch"}
              >
                {activeTheme.badgeLabel}
              </button>
            )}
          </div>

          {/* Desktop Navigation (evenly balanced pills without pushing right controls off-screen) */}
          <nav className="hidden xl:flex items-center gap-1 2xl:gap-1.5 min-w-0 flex-1 justify-center overflow-x-auto no-scrollbar px-1">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative px-2.5 py-1.5 text-xs tracking-wide whitespace-nowrap shrink-0 transition ${
                    active
                      ? "bg-[#ECE9E1]/10 text-[#ECE9E1] font-semibold border-b-2 border-[#E52E2D]"
                      : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
                  }`}
                >
                  {item.label}
                  {item.pulse && (
                    <span
                      className="ml-1 inline-block w-1.5 h-1.5 rounded-full bg-[#E52E2D] align-middle"
                      title="Kayıt bekliyor"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right Controls (never compressed or pushed off-screen) */}
          <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
            {session ? (
              <>
                <Link
                  href="/messages"
                  className="relative p-2 text-[#9A968C] hover:text-[#ECE9E1] transition"
                  title={t26("navMessages")}
                >
                  <MessageSquare className="w-4 h-4" />
                  {unreadDms > 0 && (
                    <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 bg-[#E52E2D] text-[9px] font-mono-code font-bold text-white flex items-center justify-center">
                      {unreadDms}
                    </span>
                  )}
                </Link>

                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => {
                      setMobileOpen(false);
                      setNotifOpen((v) => !v);
                    }}
                    className="relative p-2 text-[#9A968C] hover:text-[#ECE9E1] transition cursor-pointer"
                    aria-label="Bildirimler"
                  >
                    <Bell className="w-4 h-4" />
                    {unreadNotifs > 0 && (
                      <span className="absolute top-0.5 right-0.5 min-w-[15px] h-[15px] px-1 bg-[#E52E2D] text-[9px] font-mono-code font-bold text-white flex items-center justify-center">
                        {unreadNotifs}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[calc(3.75rem+env(safe-area-inset-top))] sm:top-auto sm:mt-2 sm:w-96 club-card p-3 z-50 shadow-2xl">
                      <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#ECE9E1]/10">
                        <span className="font-mono-code text-xs uppercase tracking-wider text-[#ECE9E1]">
                          {language === "tr" ? "Bildirimler" : "Notifications"}
                        </span>
                        <div className="flex items-center gap-2.5">
                          {notifications.length > 0 && (
                            <>
                              <button
                                onClick={markAllRead}
                                className="text-[11px] text-[#E52E2D] hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCheck className="w-3.5 h-3.5" />
                                {language === "tr" ? "Okundu" : "Mark read"}
                              </button>
                              <button
                                onClick={clearAllNotifications}
                                className="text-[11px] text-[#9A968C] hover:text-[#ECE9E1] flex items-center gap-1 cursor-pointer"
                                title={language === "tr" ? "Tümünü sil" : "Clear all"}
                              >
                                <Trash2 className="w-3 h-3" />
                                {language === "tr" ? "Temizle" : "Clear"}
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="max-h-72 overflow-y-auto overscroll-contain space-y-1.5">
                        {notifications.length === 0 ? (
                          <p className="text-xs text-[#9A968C] py-4 text-center">
                            {language === "tr" ? "Henüz bildirim yok" : "Nothing new yet"}
                          </p>
                        ) : (
                          notifications.map((n) => (
                            <div
                              key={n.id}
                              className={`flex items-start justify-between gap-2 p-2.5 border transition ${
                                n.read
                                  ? "border-[#ECE9E1]/10 text-[#9A968C]"
                                  : "border-[#E52E2D]/50 bg-[#E52E2D]/10 text-[#ECE9E1]"
                              }`}
                            >
                              <Link
                                href={n.linkUrl || "/messages"}
                                onClick={() => {
                                  if (!n.read) markSingleRead(n.id);
                                  setNotifOpen(false);
                                }}
                                className="flex-1 min-w-0"
                              >
                                <div className="text-xs font-semibold">{n.title}</div>
                                <div className="text-xs opacity-80 line-clamp-2 mt-0.5">
                                  {n.body}
                                </div>
                              </Link>
                              <button
                                type="button"
                                onClick={() => deleteNotification(n.id)}
                                className="p-1 text-[#9A968C] hover:text-[#E52E2D] shrink-0 cursor-pointer"
                                aria-label="Bildirimi sil"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                      <Link
                        href="/messages?tab=notifications"
                        onClick={() => setNotifOpen(false)}
                        className="block text-center text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] pt-2 mt-2 border-t border-[#ECE9E1]/10"
                      >
                        {language === "tr" ? "Bildirim geçmişini aç →" : "Open inbox →"}
                      </Link>
                    </div>
                  )}
                </div>

                <Link
                  href="/profile"
                  className="hidden sm:flex items-center gap-2 pl-1.5 pr-2.5 py-1 border border-[#ECE9E1]/15 hover:border-[#ECE9E1]/35 transition"
                >
                  <Avatar
                    name={session.user.name}
                    avatarUrl={session.user.avatarUrl}
                    size="xs"
                    is2025Member={session.user.is2025Member}
                  />
                  <span className="text-xs text-[#ECE9E1] max-w-[90px] truncate">
                    {session.user.name}
                  </span>
                </Link>
              </>
            ) : (
              <div className="hidden sm:flex items-center gap-3">
                <Link
                  href="/login"
                  className="text-xs text-[#9A968C] hover:text-[#ECE9E1] transition"
                >
                  {language === "tr" ? "Giriş" : "Sign in"}
                </Link>
                <Link href="/enroll" className="btn-chrome text-xs py-1.5 px-3.5">
                  {t26("navEnroll")}
                </Link>
              </div>
            )}

            <ThemeSwitcher />

            <button
              type="button"
              onClick={() =>
                setThemeId(themeId === "daylight" ? "obsidian" : "daylight")
              }
              className="p-1.5 text-[#9A968C] hover:text-[#ECE9E1] transition cursor-pointer"
              title={
                themeId === "daylight"
                  ? language === "tr"
                    ? "Gece Moduna Geç"
                    : "Dark Mode"
                  : language === "tr"
                  ? "Aydınlık Moda Geç"
                  : "Light Mode"
              }
              aria-label="Aydınlık / Gece Modu"
            >
              {themeId === "daylight" ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4" />
              )}
            </button>

            <button
              onClick={() => {
                const next = !soundOn;
                setSoundOn(next);
                setSoundEnabled(next);
              }}
              className="hidden sm:inline-flex p-1.5 text-[#9A968C] hover:text-[#ECE9E1] transition cursor-pointer"
              title={soundOn ? "Sesleri sustur" : "Sesleri aç"}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              onClick={() => setLanguage(language === "en" ? "tr" : "en")}
              className="px-2 py-1 border border-[#ECE9E1]/15 hover:border-[#ECE9E1]/35 text-[11px] font-mono-code text-[#9A968C] hover:text-[#ECE9E1] transition cursor-pointer"
            >
              {language === "en" ? "EN" : "TR"}
            </button>

            {session && (
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="hidden xl:inline-flex p-2 text-[#9A968C] hover:text-[#E52E2D] transition cursor-pointer"
                title={language === "tr" ? "Çıkış" : "Sign out"}
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={() => {
                setNotifOpen(false);
                setMobileOpen((v) => !v);
              }}
              className="xl:hidden p-2 text-[#ECE9E1]"
              aria-label="Menü"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="xl:hidden border-t border-[#ECE9E1]/15 bg-[var(--bg-ink)] px-4 py-4 space-y-1 max-h-[calc(100dvh-3.5rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3 py-2.5 text-sm border-b border-[#ECE9E1]/5 ${
                pathname === item.href
                  ? "text-[#ECE9E1] font-semibold"
                  : "text-[#9A968C]"
              }`}
            >
              <span>{item.label}</span>
              {item.pulse && (
                <span className="font-mono-code text-[10px] text-[#E52E2D]">
                  BEKLİYOR
                </span>
              )}
            </Link>
          ))}

          {session ? (
            <div className="pt-3 space-y-1">
              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-[#9A968C]"
              >
                <User className="w-4 h-4" />
                {t26("navProfile")}
              </Link>
              <Link
                href="/messages"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-[#9A968C]"
              >
                <MessageSquare className="w-4 h-4" />
                {t26("navMessages")}
              </Link>
              <button
                type="button"
                onClick={() => {
                  const next = !soundOn;
                  setSoundOn(next);
                  setSoundEnabled(next);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#9A968C]"
              >
                {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                {soundOn
                  ? language === "tr"
                    ? "Ses Efektleri: Açık"
                    : "Sound FX: On"
                  : language === "tr"
                  ? "Ses Efektleri: Kapalı"
                  : "Sound FX: Off"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  window.dispatchEvent(new Event("kiki:open-install"));
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#ECE9E1]"
              >
                <Smartphone className="w-4 h-4 text-[var(--ink-vermilion)]" />
                {language === "tr" ? "Telefona Uygulama Olarak Ekle" : "Install Mobile App"}
              </button>
              <button
                onClick={() => {
                  setMobileOpen(false);
                  signOut({ callbackUrl: "/" });
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#E52E2D]"
              >
                <LogOut className="w-4 h-4" />
                {language === "tr" ? "Çıkış Yap" : "Sign out"}
              </button>
            </div>
          ) : (
            <div className="pt-3 space-y-2">
              <button
                type="button"
                onClick={() => {
                  const next = !soundOn;
                  setSoundOn(next);
                  setSoundEnabled(next);
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#9A968C]"
              >
                {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                {soundOn
                  ? language === "tr"
                    ? "Ses Efektleri: Açık"
                    : "Sound FX: On"
                  : language === "tr"
                  ? "Ses Efektleri: Kapalı"
                  : "Sound FX: Off"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  window.dispatchEvent(new Event("kiki:open-install"));
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#ECE9E1] border border-[#ECE9E1]/15"
              >
                <Smartphone className="w-4 h-4 text-[var(--ink-vermilion)]" />
                {language === "tr" ? "Telefona Uygulama Olarak Ekle" : "Install Mobile App"}
              </button>
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="btn-ghost flex-1 text-xs"
                >
                  {language === "tr" ? "Giriş Yap" : "Sign in"}
                </Link>
                <Link
                  href="/enroll"
                  onClick={() => setMobileOpen(false)}
                  className="btn-chrome flex-1 text-xs"
                >
                  {t26("navEnroll")}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
