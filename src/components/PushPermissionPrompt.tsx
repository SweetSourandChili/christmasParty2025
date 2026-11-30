"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import { Bell, BellRing, Loader2, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

const BROWSER_DISMISS_KEY = "kiki27_push_prompt_dismissed";
const STANDALONE_DISMISS_KEY = "kiki27_push_standalone_dismissed";

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeBrowserToPush(publicKey: string): Promise<boolean> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    return false;
  }

  await navigator.serviceWorker.register("/sw.js").catch(() => {});
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(publicKey),
    });
  }

  const res = await fetch("/api/push/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(sub.toJSON()),
  });
  return res.ok;
}

export default function PushPermissionPrompt() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const { language } = useLanguage();

  const [visible, setVisible] = useState(false);
  const [publicKey, setPublicKey] = useState("");
  const [isStandalone, setIsStandalone] = useState(false);
  const [permState, setPermState] = useState<"default" | "denied" | "granted">("default");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (status !== "authenticated" || !session?.user?.id) return;
    if (
      !pathname ||
      pathname.startsWith("/2025") ||
      pathname.startsWith("/live-screen") ||
      pathname.startsWith("/verify")
    ) {
      return;
    }
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
    setIsStandalone(standalone);

    const ua = navigator.userAgent || "";
    const isIos = /iPhone|iPad|iPod/i.test(ua);
    const pushSupported =
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window;

    // On iPhone/iPad Safari tab, iOS restricts Web Push until added to Home Screen
    if (isIos && !standalone) return;
    if (!pushSupported) return;

    let cancelled = false;

    fetch("/api/push/subscribe", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then(async (d) => {
        if (cancelled || !d?.configured || !d?.publicKey) return;
        setPublicKey(d.publicKey);

        setPermState(Notification.permission);

        if (Notification.permission === "granted") {
          if (!d.subscribed) {
            await subscribeBrowserToPush(d.publicKey).catch(() => {});
          }
          return;
        }

        if (Notification.permission === "default") {
          const dismissKey = standalone
            ? STANDALONE_DISMISS_KEY
            : BROWSER_DISMISS_KEY;
          if (localStorage.getItem(dismissKey) !== "1") {
            setVisible(true);
          }
        } else if (Notification.permission === "denied" && standalone) {
          if (localStorage.getItem(STANDALONE_DISMISS_KEY) !== "1") {
            setVisible(true);
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [status, session?.user?.id, pathname]);

  if (!visible) return null;

  const tr = language === "tr";

  const dismiss = () => {
    try {
      localStorage.setItem(
        isStandalone ? STANDALONE_DISMISS_KEY : BROWSER_DISMISS_KEY,
        "1"
      );
    } catch {
      // ignore
    }
    setVisible(false);
  };

  const handleEnable = async () => {
    if (!publicKey) return;
    setLoading(true);
    setFeedback("");
    try {
      const perm = await Notification.requestPermission();
      setPermState(perm);
      if (perm !== "granted") {
        setFeedback(
          tr
            ? "Bildirim izni verilmedi — telefon ayarlarından açabilirsin."
            : "Permission declined — you can enable it in device settings."
        );
        return;
      }
      const ok = await subscribeBrowserToPush(publicKey);
      if (ok) {
        setVisible(false);
      } else {
        setFeedback(
          tr ? "Cihaz kaydedilemedi, tekrar dene." : "Failed to register device."
        );
      }
    } catch {
      setFeedback(
        tr ? "Tarayıcı push bildirimini başlatamadı." : "Push activation failed."
      );
    } finally {
      setLoading(false);
    }
  };

  if (isStandalone && permState === "default") {
    return (
      <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="club-card w-full max-w-md border-[#FACC15]/50 p-6 space-y-4 shadow-2xl">
          <div className="flex items-start justify-between gap-3">
            <div className="w-11 h-11 rounded-full bg-[#FACC15]/15 border border-[#FACC15]/50 flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5 text-[#FACC15] animate-pulse" />
            </div>
            <button
              type="button"
              onClick={dismiss}
              className="p-1.5 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
              aria-label="Kapat"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="font-mono-code text-[10px] uppercase tracking-widest text-[#FACC15]">
              KIKI ’27 · UYGULAMA BİLDİRİMLERİ
            </div>
            <h2 className="font-serif-editorial italic text-2xl sm:text-3xl text-[#ECE9E1]">
              {tr
                ? "Uygulama hazır — bildirimleri aç!"
                : "App ready — allow notifications!"}
            </h2>
            <p className="text-sm text-[#9A968C] leading-relaxed">
              {tr
                ? "Gece boyunca çıkacak 10 dakikalık Flaş Görevleri, anlık duyuruları ve arkadaş mesajlarını kilit ekranında görmek için bildirim izni gerekiyor."
                : "Allow notifications so you don’t miss 10-minute Flash Missions, live house announcements, and friend messages on your lock screen."}
            </p>
          </div>

          {feedback && (
            <div className="p-2.5 border border-[#E52E2D]/40 bg-[#E52E2D]/10 text-xs text-[#f7a8a8]">
              {feedback}
            </div>
          )}

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              disabled={loading}
              onClick={handleEnable}
              className="w-full py-3 px-4 bg-[#FACC15] hover:bg-[#fde047] text-[#0E0E0D] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 transition"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Bell className="w-4 h-4" />
              )}
              <span>
                {loading
                  ? tr
                    ? "İzin isteniyor..."
                    : "Requesting permission..."
                  : tr
                  ? "Bildirimlere İzin Ver 🔔"
                  : "Allow Notifications 🔔"}
              </span>
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="w-full py-2 text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
            >
              {tr ? "Şimdilik geç" : "Not now"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="border-b border-[#FACC15]/30 bg-[#181611] px-3 py-2.5 relative z-30">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <BellRing className="w-4 h-4 text-[#FACC15] shrink-0 animate-pulse" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#ECE9E1] leading-snug">
              {isStandalone && permState === "denied"
                ? tr
                  ? "Bildirim izni kapalı görünüyor. Telefonundan Ayarlar → Bildirimler → kiki ’27 yolundan açabilirsin."
                  : "Notifications are blocked. You can turn them on from Settings → Notifications → kiki ’27."
                : tr
                ? "Anlık Flaş Görevler, mesajlar ve duyurular için bildirimleri aç."
                : "Turn on notifications for Flash Missions, DMs, and announcements."}
            </div>
            {feedback && (
              <div className="text-[10px] text-[#f7a8a8] mt-0.5">{feedback}</div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {permState !== "denied" && (
            <button
              type="button"
              disabled={loading}
              onClick={handleEnable}
              className="px-3 py-1.5 bg-[#FACC15] hover:bg-[#fde047] text-[#0E0E0D] text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              <span>
                {loading
                  ? tr
                    ? "Açılıyor..."
                    : "Enabling..."
                  : tr
                  ? "Bildirimleri Aç"
                  : "Allow Notifications"}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={dismiss}
            className="p-1.5 text-[#9A968C] hover:text-white cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
