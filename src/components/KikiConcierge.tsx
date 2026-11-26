"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ArrowUpRight,
  MessageCircle,
  Palette,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme2026 } from "@/components/ThemeProvider";
import {
  ConciergeReply,
  QUICK_PROMPTS_EN,
  QUICK_PROMPTS_TR,
} from "@/lib/kikiConcierge";
import { ThemeId } from "@/lib/themes2026";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  links?: ConciergeReply["links"];
  followUps?: string[];
  hasThemeButton?: boolean;
}

interface ChatApiResponse {
  reply: string;
  intentId?: string;
  links?: { label: string; href: string }[];
  followUps?: string[];
  themeAction?:
    | { type: "open_picker" }
    | { type: "open_theme_studio" }
    | { type: "set_theme"; themeId: ThemeId }
    | { type: "toggle_bg"; enabled: boolean }
    | null;
  mode: "gemini" | "local";
  rateLimited?: boolean;
  remainingToday?: number;
}

function renderFormattedText(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold text-[var(--ink-bone)]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={idx} className="italic text-[var(--ink-vermilion)]">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export default function KikiConcierge() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { language } = useLanguage();
  const { themeId, bgEnabled, setThemeId, setBgEnabled, setPickerOpen } =
    useTheme2026();

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [lastIntent, setLastIntent] = useState<string | null>(null);
  const [turnIndex, setTurnIndex] = useState(0);
  const [botMode, setBotMode] = useState<"gemini" | "local">("local");
  const [remainingToday, setRemainingToday] = useState<number | null>(null);

  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome",
          role: "bot",
          text:
            language === "tr"
              ? "Selam! Ben **kiki ’27** rehberi. Kayıt, hesap, Gizli Görevler, İddia Borsası ya da arka plan temaları hakkında ne merak ediyorsan sor — istersen doğrudan *\"Dune yap\"* veya *\"Pixel tema aç\"* de diyebilirsin."
              : "Hey! I'm the **kiki ’27** guide. Ask about enrollment, pricing, Games, or tell me to switch themes (like *\"Switch to Dune\"*).",
          followUps: language === "tr" ? QUICK_PROMPTS_TR : QUICK_PROMPTS_EN,
        },
      ]);
    }
  }, [language, messages.length]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, sending, open]);

  if (
    !pathname ||
    pathname.startsWith("/2025") ||
    pathname.startsWith("/live-screen") ||
    pathname.startsWith("/verify")
  ) {
    return null;
  }

  const sendQuery = async (raw: string) => {
    const q = raw.trim();
    if (!q || sending) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text: q,
    };

    const historySnapshot = messages
      .filter((m) => m.id !== "welcome")
      .slice(-6)
      .map((m) => ({ role: m.role, text: m.text }));

    setInput("");
    setSending(true);
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: q,
          history: historySnapshot,
          language,
          currentThemeId: themeId,
          bgEnabled,
          lastIntent,
          turnIndex,
        }),
      });

      const data: ChatApiResponse | null = res.ok ? await res.json() : null;
      if (!data) {
        throw new Error("Chat error");
      }

      if (data.intentId) setLastIntent(data.intentId);
      setTurnIndex((v) => v + 1);
      setBotMode(data.mode);
      if (typeof data.remainingToday === "number") {
        setRemainingToday(data.remainingToday);
      }

      if (data.themeAction) {
        if (data.themeAction.type === "set_theme") {
          setThemeId(data.themeAction.themeId);
        } else if (data.themeAction.type === "toggle_bg") {
          setBgEnabled(data.themeAction.enabled);
        }
      }

      const botMsg: ChatMessage = {
        id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        role: "bot",
        text: data.reply,
        links: data.links,
        followUps: data.followUps,
        hasThemeButton:
          data.themeAction?.type === "open_picker" ||
          data.themeAction?.type === "open_theme_studio",
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "bot",
          text:
            language === "tr"
              ? "Bağlantıda anlık bir aksaklık oldu — tekrar dener misin?"
              : "Connection hiccup — please try again!",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const resetChat = () => {
    setLastIntent(null);
    setTurnIndex(0);
    setMessages([
      {
        id: `welcome_${Date.now()}`,
        role: "bot",
        text:
          language === "tr"
            ? "Sohbet sıfırlandı. KIKI ’27 hakkında ne öğrenmek istersin?"
            : "Conversation reset. What would you like to know about KIKI ’27?",
        followUps: language === "tr" ? QUICK_PROMPTS_TR : QUICK_PROMPTS_EN,
      },
    ]);
  };

  const subtitle =
    botMode === "gemini"
      ? language === "tr"
        ? `AI asistan · ücretsiz kota${remainingToday !== null ? ` (${remainingToday} hak)` : ""}`
        : `AI guide · free tier${remainingToday !== null ? ` (${remainingToday} left)` : ""}`
      : language === "tr"
      ? session?.user?.id
        ? "akıllı lokal asistan · $0"
        : "akıllı asistan · $0"
      : "smart local guide · $0";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-[4.75rem] xl:bottom-4 right-3 sm:right-4 z-40 flex items-center gap-2 px-3.5 py-2.5 bg-[var(--ink-vermilion)] text-[var(--btn-accent-ink,#f9f7f2)] border border-white/20 shadow-2xl font-mono-code text-xs font-semibold hover:opacity-95 transition cursor-pointer"
        aria-label="KIKI Asistan"
      >
        {open ? (
          <>
            <X className="w-4 h-4" />
            <span>{language === "tr" ? "Kapat" : "Close"}</span>
          </>
        ) : (
          <>
            <MessageCircle className="w-4 h-4" />
            <span>{language === "tr" ? "kiki asistan" : "kiki guide"}</span>
          </>
        )}
      </button>

      {open && (
        <div className="fixed bottom-[8.25rem] xl:bottom-16 right-3 sm:right-4 left-3 sm:left-auto sm:w-96 max-h-[64vh] xl:max-h-[72vh] z-50 club-card flex flex-col shadow-2xl border border-[#ECE9E1]/25">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#ECE9E1]/15 bg-black/35">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--ink-vermilion)]" />
              <div>
                <div className="font-display font-bold text-sm text-[#ECE9E1]">
                  kiki ’27 rehber
                </div>
                <div className="font-mono-code text-[10px] text-[#9A968C]">
                  {subtitle}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={resetChat}
                className="p-1.5 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
                title={language === "tr" ? "Sohbeti sıfırla" : "Reset chat"}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
                aria-label="Kapat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${
                  m.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[88%] px-3 py-2.5 whitespace-pre-line leading-relaxed border ${
                    m.role === "user"
                      ? "bg-[var(--ink-vermilion)] text-[var(--btn-accent-ink,#f9f7f2)] border-transparent font-medium"
                      : "bg-black/40 text-[#ECE9E1]/90 border-[#ECE9E1]/15"
                  }`}
                >
                  {renderFormattedText(m.text)}
                </div>

                {m.hasThemeButton && (
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#ECE9E1] text-[#0E0E0D] font-mono-code text-[11px] font-semibold hover:opacity-90 cursor-pointer"
                  >
                    <Palette className="w-3 h-3" />
                    {language === "tr" ? "Tema Stüdyosunu Aç" : "Open Theme Studio"}
                  </button>
                )}

                {m.links && m.links.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.links.map((lnk) => (
                      <Link
                        key={lnk.href}
                        href={lnk.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[var(--ink-vermilion)]/60 text-[#ECE9E1] hover:bg-[var(--ink-vermilion)] hover:text-[var(--btn-accent-ink,#f9f7f2)] font-mono-code text-[11px] transition"
                      >
                        <span>{lnk.label}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                )}

                {m.followUps && m.followUps.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {m.followUps.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => sendQuery(chip)}
                        className="px-2 py-1 text-[11px] border border-[#ECE9E1]/20 text-[#9A968C] hover:text-[#ECE9E1] hover:border-[#ECE9E1]/50 bg-black/25 transition cursor-pointer"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-start">
                <div className="px-3 py-2 bg-black/40 border border-[#ECE9E1]/15 text-[#9A968C] font-mono-code text-[11px]">
                  {language === "tr" ? "düşünüyor..." : "thinking..."}
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuery(input);
            }}
            className="p-2.5 border-t border-[#ECE9E1]/15 bg-black/35 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder={
                language === "tr"
                  ? "Bir şey sor veya 'Dune yap' yaz..."
                  : "Ask anything or say 'Dune'..."
              }
              className="input-club text-xs py-2"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="btn-neon px-3 py-2 shrink-0"
              aria-label="Gönder"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
