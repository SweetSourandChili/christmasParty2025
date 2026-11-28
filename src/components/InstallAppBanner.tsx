"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Download, PlusSquare, Share, Smartphone, X } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "kiki27_install_dismissed";

export default function InstallAppBanner() {
  const pathname = usePathname();
  const { language } = useLanguage();

  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isIosSafari, setIsIosSafari] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showBanner, setShowBanner] = useState(false);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as unknown as { standalone?: boolean }).standalone
      );
    setIsStandalone(standalone);
    if (standalone) return;

    const ua = navigator.userAgent || "";
    const ios = /iPhone|iPad|iPod/i.test(ua);
    const mobile = ios || /Android|Mobile/i.test(ua);
    setIsIosSafari(ios);

    const dismissed = localStorage.getItem(DISMISS_KEY) === "1";

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (!dismissed && mobile) {
        setShowBanner(true);
      }
    };

    const handleManualOpen = () => {
      if (deferredPrompt) {
        deferredPrompt.prompt().catch(() => {});
        return;
      }
      setShowIosGuide(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("kiki:open-install", handleManualOpen);

    let timer: ReturnType<typeof setTimeout> | null = null;
    if (ios && !dismissed) {
      timer = setTimeout(() => setShowBanner(true), 4500);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("kiki:open-install", handleManualOpen);
      if (timer) clearTimeout(timer);
    };
  }, [deferredPrompt]);

  if (
    isStandalone ||
    !pathname ||
    pathname.startsWith("/2025") ||
    pathname.startsWith("/live-screen")
  ) {
    return null;
  }

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // silent
    }
    setShowBanner(false);
  };

  const triggerInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setShowBanner(false);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowIosGuide(true);
  };

  return (
    <>
      {showBanner && (isIosSafari || deferredPrompt) && (
        <div className="xl:hidden border-b border-[#ECE9E1]/15 bg-[#151513] px-3 py-2.5">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Smartphone className="w-4 h-4 text-[var(--ink-vermilion)] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#ECE9E1] truncate">
                  {language === "tr"
                    ? "KIKI ’27'yi telefonuna uygulama gibi kur"
                    : "Install KIKI ’27 on your phone"}
                </div>
                <div className="text-[10px] text-[#9A968C] truncate">
                  {isIosSafari
                    ? language === "tr"
                      ? "Bildirimler ve tam ekran için: Paylaş → Ana Ekrana Ekle"
                      : "For notifications & full-screen: Share → Add to Home Screen"
                    : language === "tr"
                    ? "Play Store'suz tek tık kurulum & push bildirimler"
                    : "1-tap install & push notifications"}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={triggerInstall}
                className="px-2.5 py-1.5 bg-[var(--ink-vermilion)] text-[var(--btn-accent-ink,#f9f7f2)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                {language === "tr"
                  ? isIosSafari
                    ? "Nasıl?"
                    : "Kur"
                  : isIosSafari
                  ? "How?"
                  : "Install"}
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="p-1 text-[#9A968C] hover:text-white cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {showIosGuide && (
        <div
          className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="w-full max-w-md bg-[#111110] text-[#F4F1EA] border border-white/25 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/15 pb-3">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#E52E2D]">
                  <span lang="en">KIKI ’27</span> · MOBİL KURULUM
                </div>
                <h3 className="font-serif text-2xl text-white mt-0.5">
                  {language === "tr"
                    ? "Ana Ekrana Uygulama Olarak Ekle"
                    : "Add to Home Screen"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="p-1.5 text-[#A5A198] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-[#F4F1EA]/90 leading-relaxed">
              <div className="p-3 bg-white/[0.04] border border-white/15 flex items-start gap-3">
                <Share className="w-5 h-5 text-[#E52E2D] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    {language === "tr"
                      ? "1. iPhone (Safari) / Android (Chrome) Menü"
                      : "1. Open Browser Share / Menu"}
                  </div>
                  <p className="text-[#A5A198] mt-0.5">
                    {language === "tr"
                      ? "iPhone'da Safari'nin altındaki Paylaş (yukarı ok) butonuna, Android Chrome'da sağ üstteki üç nokta (⋮) menüsüne dokun."
                      : "In Safari on iPhone tap the Share icon at the bottom; in Android Chrome tap the top-right ⋮ menu."}
                  </p>
                </div>
              </div>

              <div className="p-3 bg-white/[0.04] border border-white/15 flex items-start gap-3">
                <PlusSquare className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-white">
                    {language === "tr"
                      ? "2. \"Ana Ekrana Ekle\" (Add to Home Screen)"
                      : "2. Tap \"Add to Home Screen\" / \"Install app\""}
                  </div>
                  <p className="text-[#A5A198] mt-0.5">
                    {language === "tr"
                      ? "Store olmadan telefonuna tam ekran uygulama olarak iner ve tüm güncellemeleri doğrudan canlı backend'den otomatik alır."
                      : "Installs cleanly on your home screen with zero App Store hoops and stays 100% synced with the live backend."}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setShowIosGuide(false);
                dismiss();
              }}
              className="w-full py-2.5 bg-[#ECE9E1] text-[#0E0E0D] font-semibold text-xs cursor-pointer"
            >
              {language === "tr" ? "Anladım" : "Got it"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
