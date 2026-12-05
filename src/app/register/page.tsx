"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { mapAuthError } from "@/lib/authErrors";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/enroll";
  const nextUrl =
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.startsWith("/register") &&
    !rawNext.startsWith("/login")
      ? rawNext
      : "/enroll";
  const { language, t26 } = useLanguage();

  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [step, setStep] = useState<"details" | "verification">("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [error, setError] = useState("");
  const [resendInfo, setResendInfo] = useState("");
  const [resending, setResending] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/providers-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setGoogleEnabled(Boolean(d.google)))
      .catch(() => {});
  }, []);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPassword) {
      setError(
        language === "tr" ? "Şifreler eşleşmiyor" : "Passwords do not match"
      );
      return;
    }
    if (password.length < 6) {
      setError(
        language === "tr"
          ? "Şifre en az 6 karakter olmalı"
          : "Password must be at least 6 characters"
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(mapAuthError(data.error, language));
        return;
      }
      setStep("verification");
    } catch {
      setError(mapAuthError(null, language));
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError("");
    setResendInfo("");
    setResending(true);
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(mapAuthError(data.error, language));
        return;
      }
      setResendInfo(
        language === "tr"
          ? "Yeni doğrulama kodu e-postana gönderildi."
          : "A new verification code was sent to your email."
      );
    } catch {
      setError(mapAuthError(null, language));
    } finally {
      setResending(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          verificationCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(mapAuthError(data.error, language));
        setLoading(false);
        return;
      }

      const signInRes = await signIn("credentials", {
        identifier: email,
        password,
        redirect: false,
      });

      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setConfirmPassword("");
      setVerificationCode("");

      try {
        localStorage.setItem("kiki27_just_registered", "1");
        localStorage.setItem("kiki2027_welcome_seen_v1", "1");
      } catch {
        // ignore storage errors
      }

      if (signInRes?.ok) {
        window.location.assign(nextUrl);
      } else {
        router.push("/login?registered=true");
      }
    } catch {
      setError(mapAuthError(null, language));
      setLoading(false);
    }
  };

  return (
    <div className="club-card w-full max-w-md p-6 sm:p-9">
      <div className="mb-7">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · yeni kayıt
          </span>
          <Link
            href="/"
            className="text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] transition"
          >
            ← {language === "tr" ? "Ana sayfaya dön" : "Back home"}
          </Link>
        </div>
        <h1 className="font-serif-editorial italic text-4xl text-[#ECE9E1]">
          {language === "tr" ? "Adını yazdır." : "Put your name down."}
        </h1>
        <p className="text-sm text-[#9A968C] mt-1.5">
          {language === "tr"
            ? "Kayıttan sonra doğrudan konaklama ve gece planı seçimine geçeceksin."
            : "Right after this you’ll choose your stay and night events."}
        </p>
      </div>

      {googleEnabled && step === "details" && (
        <div className="mb-5">
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: nextUrl })}
            className="w-full py-2.5 px-4 bg-[#ECE9E1] hover:bg-white text-[#0E0E0D] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            {t26("continueWithGoogle")}
          </button>
          <div className="relative flex items-center justify-center my-5">
            <div className="border-t border-[#ECE9E1]/15 w-full" />
            <span className="px-3 text-[10px] font-mono-code uppercase text-[#9A968C] bg-[#151513]">
              veya
            </span>
            <div className="border-t border-[#ECE9E1]/15 w-full" />
          </div>
        </div>
      )}

      {error && (
        <div className="mb-5 p-3 border border-[#E52E2D]/50 bg-[#E52E2D]/10 text-[#f7a8a8] text-xs">
          {error}
        </div>
      )}

      {step === "details" ? (
        <form onSubmit={handleSendCode} className="space-y-4">
          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
              {language === "tr" ? "Ad Soyad" : "Full Name"}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Deniz Yılmaz"
              className="input-club"
              required
            />
          </div>

          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
              E-posta
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="deniz@ornek.com"
              className="input-club"
              required
            />
          </div>

          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
              {language === "tr" ? "Telefon (isteğe bağlı)" : "Phone (optional)"}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+90 555 123 4567"
              className="input-club"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                {language === "tr" ? "Şifre" : "Password"}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="input-club pr-9"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
                  aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                >
                  {showPassword ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
            <div>
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
                {language === "tr" ? "Tekrar" : "Confirm"}
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••"
                className="input-club"
                required
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-neon w-full py-3 text-sm">
            <span>
              {loading
                ? language === "tr"
                  ? "Bekle..."
                  : "Please wait..."
                : language === "tr"
                ? "Devam Et"
                : "Continue"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleRegister} className="space-y-4">
          <div className="p-3.5 border border-[#ECE9E1]/20 bg-[#0E0E0D] text-xs text-[#ECE9E1]">
            <div className="font-semibold">{email}</div>
            <div className="text-[#9A968C] mt-1 leading-relaxed">
              {language === "tr"
                ? "E-posta adresine 6 haneli bir doğrulama kodu gönderdik. Gelen kutunda göremezsen Spam / Gereksiz klasörüne de göz at."
                : "We sent a 6-digit verification code to your email. If it’s not in your inbox after a minute, check Spam / Junk."}
            </div>
            {resendInfo && (
              <div className="text-emerald-400 mt-1.5 font-mono-code text-[11px]">
                ✓ {resendInfo}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-mono-code text-[11px] uppercase text-[#9A968C]">
                {language === "tr" ? "Doğrulama Kodu" : "Verification Code"}
              </label>
              <button
                type="button"
                onClick={handleResendCode}
                disabled={resending || loading}
                className="text-[11px] font-mono-code text-[#ECE9E1] hover:text-[#E52E2D] underline underline-offset-4 cursor-pointer disabled:opacity-50"
              >
                {resending
                  ? language === "tr"
                    ? "Gönderiliyor..."
                    : "Sending..."
                  : language === "tr"
                  ? "Kodu tekrar gönder"
                  : "Resend code"}
              </button>
            </div>
            <input
              type="text"
              inputMode="numeric"
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value)}
              placeholder="123456"
              className="input-club text-center font-mono-code text-xl tracking-[0.35em]"
              maxLength={6}
              required
            />
          </div>

          <button type="submit" disabled={loading} className="btn-neon w-full py-3 text-sm">
            {loading
              ? language === "tr"
                ? "Oluşturuluyor..."
                : "Creating..."
              : language === "tr"
              ? "Kaydı bitir ve devam et →"
              : "Finish & continue →"}
          </button>

          <button
            type="button"
            onClick={() => setStep("details")}
            className="w-full text-xs text-[#9A968C] hover:text-[#ECE9E1] py-1 cursor-pointer"
          >
            ← {language === "tr" ? "Bilgilere dön" : "Back"}
          </button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-[#ECE9E1]/10 text-center text-sm text-[#9A968C]">
        {language === "tr" ? "Zaten hesabın var mı?" : "Already have an account?"}{" "}
        <Link href="/login" className="text-[#ECE9E1] hover:text-[#E52E2D] underline underline-offset-4">
          {language === "tr" ? "Giriş Yap" : "Sign in"}
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 pb-24 xl:pb-12">
      <Suspense
        fallback={
          <div className="flex justify-center py-12">
            <div className="spinner" />
          </div>
        }
      >
        <RegisterForm />
      </Suspense>
    </div>
  );
}
