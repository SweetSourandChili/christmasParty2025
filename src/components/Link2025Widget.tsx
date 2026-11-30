"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { CheckCircle2, Link2, ShieldAlert } from "lucide-react";
import { useLanguage } from "./LanguageProvider";

export default function Link2025Widget({
  is2025Member,
  onLinked,
}: {
  is2025Member?: boolean;
  onLinked?: () => void;
}) {
  const { update } = useSession();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [mode, setMode] = useState<"password" | "code">("password");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  if (is2025Member) {
    return (
      <div className="p-3.5 border border-amber-400/30 bg-amber-400/5 flex items-center gap-2.5 text-xs text-amber-200">
        <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          {language === "tr"
            ? "2025 hesabın bağlı — geçen seneki kaydınla eşleşmiş durumdasın."
            : "Your 2025 account is linked."}
        </span>
      </div>
    );
  }

  const handleSendCode = async () => {
    setMsg(null);
    if (!identifier.includes("@")) {
      setMsg({
        type: "err",
        text:
          language === "tr"
            ? "Kod için lütfen 2025 e-posta adresini yaz"
            : "Please enter your 2025 email address",
      });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: identifier, forLegacyLink: true }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCodeSent(true);
      setMsg({
        type: "ok",
        text:
          language === "tr"
            ? "E-posta adresine 6 haneli doğrulama kodu gönderildi."
            : "A 6-digit verification code was sent to your email.",
      });
    } catch (err: unknown) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Hata",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/link-legacy", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier,
          ...(mode === "password" ? { password } : { verificationCode: code }),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Eşleştirilemedi");

      await update({ mergedUserId: data.mergedUserId });
      setMsg({
        type: "ok",
        text:
          language === "tr"
            ? `2025 hesabın (${data.legacyUserName}) bu girişle birleştirildi.`
            : `Linked 2025 account (${data.legacyUserName}).`,
      });
      setOpen(false);
      onLinked?.();
    } catch (err: unknown) {
      setMsg({
        type: "err",
        text: err instanceof Error ? err.message : "Eşleştirilemedi",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="border border-[#ECE9E1]/15 bg-[#0E0E0D] p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link2 className="w-4 h-4 text-[#9A968C] shrink-0" />
          <div>
            <div className="text-xs font-semibold text-[#ECE9E1]">
              {language === "tr"
                ? "Geçen yılki (2025) partide var mıydın?"
                : "Were you at the 2025 party?"}
            </div>
            <div className="text-[11px] text-[#9A968C]">
              {language === "tr"
                ? "Eski hesabını eşleştirirsen bundan sonra Google ile doğrudan eski hesabına girebilirsin."
                : "Link your 2025 account so Google signs directly into it."}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn-ghost text-xs py-1.5 px-3 shrink-0"
        >
          {open
            ? language === "tr"
              ? "Gizle"
              : "Hide"
            : language === "tr"
            ? "Hesabı eşleştir"
            : "Link 2025"}
        </button>
      </div>

      {msg && (
        <div
          className={`mt-3 p-2.5 border text-xs flex items-center gap-2 ${
            msg.type === "ok"
              ? "border-emerald-400/30 text-emerald-200"
              : "border-[#E52E2D]/50 text-[#f7a8a8]"
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>{msg.text}</span>
        </div>
      )}

      {open && (
        <form
          onSubmit={handleLink}
          className="mt-4 space-y-3 pt-3 border-t border-[#ECE9E1]/10"
        >
          <div className="grid grid-cols-2 border border-[#ECE9E1]/20 divide-x divide-[#ECE9E1]/20">
            <button
              type="button"
              onClick={() => setMode("password")}
              className={`py-1.5 text-xs ${
                mode === "password"
                  ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                  : "text-[#9A968C]"
              }`}
            >
              {language === "tr" ? "2025 Şifre ile" : "With 2025 Password"}
            </button>
            <button
              type="button"
              onClick={() => setMode("code")}
              className={`py-1.5 text-xs ${
                mode === "code"
                  ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                  : "text-[#9A968C]"
              }`}
            >
              {language === "tr" ? "E-posta Kodu ile" : "With Email Code"}
            </button>
          </div>

          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={
              language === "tr"
                ? "2025 e-posta veya telefon (+90...)"
                : "2025 email or phone"
            }
            className="input-club text-sm"
            required
          />

          {mode === "password" ? (
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={language === "tr" ? "2025 şifren" : "2025 password"}
              className="input-club text-sm"
              required
            />
          ) : (
            <div className="flex gap-2">
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="123456"
                className="input-club text-sm flex-1"
                required
              />
              <button
                type="button"
                onClick={handleSendCode}
                disabled={loading}
                className="btn-ghost text-xs px-3 py-2 shrink-0"
              >
                {codeSent ? "Tekrar" : "Kod al"}
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-chrome w-full text-xs py-2.5"
          >
            {loading
              ? "..."
              : language === "tr"
              ? "Doğrula ve birleştir"
              : "Verify & merge"}
          </button>
        </form>
      )}
    </div>
  );
}
