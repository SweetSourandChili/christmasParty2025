"use client";

import { useState, useEffect, Suspense } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { mapAuthError } from "@/lib/authErrors";

interface ProviderStatus {
  google: boolean;
  discord: boolean;
  github: boolean;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered");
  const rawNext =
    searchParams.get("next") || searchParams.get("callbackUrl") || "/";
  const nextUrl =
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.startsWith("/login")
      ? rawNext
      : "/";
  const callbackError = searchParams.get("error");
  const { language, t26 } = useLanguage();
  const { data: session, status } = useSession();

  const [providers, setProviders] = useState<ProviderStatus>({
    google: false,
    discord: false,
    github: false,
  });
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && session?.user) {
      router.replace(nextUrl);
    }
  }, [status, session, nextUrl, router]);

  useEffect(() => {
    fetch("/api/auth/providers-status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setProviders(d))
      .catch(() => {});
  }, []);

  const handleCredentialsLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result = await signIn("credentials", {
        identifier,
        password,
        redirect: false,
      });
      if (!result || result.error || result.ok === false) {
        setError(mapAuthError(result?.error || "CredentialsSignin", language));
        setLoading(false);
        return;
      }
      setIdentifier("");
      setPassword("");
      window.location.assign(nextUrl);
    } catch (err: unknown) {
      setError(
        mapAuthError(err instanceof Error ? err.message : null, language)
      );
      setLoading(false);
    }
  };

  return (
    <div className="club-card w-full max-w-md p-6 sm:p-9">
      <div className="mb-7">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span>
          </span>
          <Link
            href="/"
            className="text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] transition"
          >
            ← {language === "tr" ? "Ana sayfaya dön" : "Back home"}
          </Link>
        </div>
        <h1 className="font-serif-editorial italic text-4xl text-[#ECE9E1]">
          {language === "tr" ? "İçeri gir." : "Step inside."}
        </h1>
        <p className="text-sm text-[#9A968C] mt-1.5">
          {language === "tr"
            ? "kiki ’27 hesabınla veya Google ile giriş yap. Bu yıl herkes sıfırdan yeni hesap açıyor."
            : "Sign in with your kiki ’27 credentials or Google. Everyone creates a fresh account this year."}
        </p>
      </div>

      {registered && (
        <div className="mb-5 p-3 border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 text-xs">
          {language === "tr"
            ? "Hesabın açıldı. Giriş yapıp listeye adını yazdırabilirsin."
            : "Account ready. Sign in to complete your spot."}
        </div>
      )}

      {(error || callbackError) && (
        <div className="mb-5 p-3 border border-[#E52E2D]/50 bg-[#E52E2D]/10 text-[#f7a8a8] text-xs leading-relaxed">
          {error || mapAuthError(callbackError, language)}
        </div>
      )}

      {/* OAuth */}
      {(providers.google || providers.discord || providers.github) && (
        <>
          <div className="space-y-2.5 mb-6">
            {providers.google && (
              <button
                type="button"
                onClick={() => signIn("google", { callbackUrl: nextUrl })}
                className="w-full py-2.5 px-4 bg-[#ECE9E1] hover:bg-white text-[#0E0E0D] font-semibold text-sm flex items-center justify-center gap-2.5 transition cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                {t26("continueWithGoogle")}
              </button>
            )}

            {providers.discord && (
              <button
                type="button"
                onClick={() => signIn("discord", { callbackUrl: nextUrl })}
                className="w-full py-2.5 px-4 bg-[#5865F2] text-white font-semibold text-sm cursor-pointer"
              >
                {t26("continueWithDiscord")}
              </button>
            )}

            {providers.github && (
              <button
                type="button"
                onClick={() => signIn("github", { callbackUrl: nextUrl })}
                className="w-full py-2.5 px-4 border border-[#ECE9E1]/20 text-[#ECE9E1] font-semibold text-sm cursor-pointer"
              >
                {t26("continueWithGitHub")}
              </button>
            )}
          </div>

          <div className="relative flex items-center justify-center my-5">
            <div className="border-t border-[#ECE9E1]/15 w-full" />
            <span className="px-3 text-[10px] font-mono-code uppercase text-[#9A968C] bg-[#151513] whitespace-nowrap">
              {t26("orUseCredentials")}
            </span>
            <div className="border-t border-[#ECE9E1]/15 w-full" />
          </div>
        </>
      )}

      <form onSubmit={handleCredentialsLogin} className="space-y-4">
        <div>
          <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
            {t26("emailOrPhone")}
          </label>
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="isim@ornek.com veya 555... / 0555... / +90555..."
            className="input-club"
            required
          />
        </div>

        <div>
          <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
            {language === "tr" ? "Şifre" : "Password"}
          </label>
          <div className="relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-club pr-10"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
              aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-neon w-full py-3 text-sm">
          <span>
            {loading
              ? language === "tr"
                ? "Giriliyor..."
                : "Signing in..."
              : language === "tr"
              ? "Giriş Yap"
              : "Sign in"}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <div className="mt-5 p-3 border border-[#ECE9E1]/15 bg-[#0E0E0D] text-xs text-[#9A968C]">
        {language === "tr"
          ? "Geçen seneki hesaplar arşivde saklı kalır. Bu yıl tüm arkadaşlar aynı e-posta ve telefonla yeni hesap açabilir."
          : "Last year’s accounts stay safely in the archive. Everyone creates a fresh kiki ’27 account this year."}
      </div>

      <div className="mt-6 pt-5 border-t border-[#ECE9E1]/10 text-center text-sm text-[#9A968C]">
        {language === "tr" ? "İlk defa mı geliyorsun?" : "First time here?"}{" "}
        <Link
          href={`/register${nextUrl ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
          className="text-[#ECE9E1] hover:text-[#E52E2D] underline underline-offset-4"
        >
          {language === "tr" ? "Hesap oluştur" : "Create account"}
        </Link>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 pb-24 xl:pb-12">
      <Suspense
        fallback={
          <div className="flex justify-center py-12">
            <div className="spinner" />
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </div>
  );
}
