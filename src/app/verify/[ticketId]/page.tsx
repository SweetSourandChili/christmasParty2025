"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, ShieldAlert, XCircle } from "lucide-react";

interface VerifyResponse {
  valid: boolean;
  is2026?: boolean;
  isLegacy2025?: boolean;
  message?: string;
  ticket?: {
    id: string;
    status: string;
    vipNumber?: number | null;
    stayTierName?: string;
    checkedInAt?: string | null;
    joinedEvents?: { id: string; title: string; icon: string }[];
    user: {
      name: string;
      phone: string;
    };
  };
  error?: string;
}

export default function VerifyTicketPage() {
  const params = useParams();
  const router = useRouter();
  const { data: session, status: authStatus } = useSession();
  const ticketId = params.ticketId as string;

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<VerifyResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authStatus === "unauthenticated") {
      router.push(`/login?next=/verify/${ticketId}`);
    }
  }, [authStatus, router, ticketId]);

  useEffect(() => {
    if (authStatus === "authenticated" && session?.user && ticketId) {
      if (!session.user.isBodyguard && !session.user.isAdmin) {
        setError("Sadece kapı görevlileri ve yöneticiler katılım kartı kontrolü yapabilir.");
        setLoading(false);
        return;
      }

      fetch("/api/ticket/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId }),
      })
        .then((r) => r.json())
        .then((d) => setResult(d))
        .catch(() => setError("Bilet doğrulanamadı"))
        .finally(() => setLoading(false));
    }
  }, [authStatus, session, ticketId]);

  if (authStatus === "loading" || loading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="club-card p-8 max-w-sm w-full text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#E52E2D] mx-auto" />
          <h1 className="font-serif-editorial text-3xl text-[#ECE9E1]">Erişim Yok</h1>
          <p className="text-sm text-[#9A968C]">{error}</p>
          <Link href="/dashboard" className="btn-chrome w-full text-xs">
            Ana sayfaya dön
          </Link>
        </div>
      </div>
    );
  }

  if (!result || !result.ticket) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="club-card-crimson p-8 max-w-sm w-full text-center space-y-4">
          <XCircle className="w-12 h-12 text-[#E52E2D] mx-auto" />
          <h1 className="font-serif-editorial text-3xl text-[#E52E2D]">
            GEÇERSİZ KART
          </h1>
          <p className="text-sm text-[#9A968C]">2027 listesinde böyle bir kayıt bulunamadı.</p>
        </div>
      </div>
    );
  }

  const isGranted = result.valid && result.is2026;

  return (
    <div className="min-h-[85vh] flex items-center justify-center p-4">
      <div
        className={`max-w-md w-full p-8 text-center space-y-5 border ${
          isGranted
            ? "bg-[#111914] border-emerald-400/60"
            : result.isLegacy2025
            ? "bg-[#18150E] border-amber-400/60"
            : "bg-[#1A1010] border-[#E52E2D]"
        }`}
      >
        {isGranted ? (
          <CheckCircle2 className="w-16 h-16 text-emerald-400 mx-auto" />
        ) : result.isLegacy2025 ? (
          <AlertTriangle className="w-16 h-16 text-amber-400 mx-auto" />
        ) : (
          <XCircle className="w-16 h-16 text-[#E52E2D] mx-auto" />
        )}

        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#9A968C]">
            {result.isLegacy2025 ? (
              "ESKİ 2025 QR KODU"
            ) : (
              <>
                KAPI KONTROLÜ · <span lang="en">KIKI ’27</span>
              </>
            )}
          </div>
          <h1
            className={`font-serif-editorial text-4xl mt-1 ${
              isGranted
                ? "text-emerald-300"
                : result.isLegacy2025
                ? "text-amber-300"
                : "text-[#E52E2D]"
            }`}
          >
            {isGranted
              ? "Giriş Onaylı"
              : result.isLegacy2025
              ? "2025 Arşiv Bileti"
              : "Onaysız Kart"}
          </h1>
        </div>

        <div className="p-4 bg-[#0E0E0D] border border-[#ECE9E1]/15 space-y-1">
          <div className="font-display font-bold text-2xl text-[#ECE9E1]">
            {result.ticket.user.name}
          </div>
          {result.ticket.vipNumber && (
            <div className="font-mono-code text-xs text-[#9A968C]">
              NO. {String(result.ticket.vipNumber).padStart(3, "0")} ·{" "}
              {result.ticket.stayTierName}
            </div>
          )}
          {result.ticket.user.phone && (
            <div className="font-mono-code text-xs text-[#9A968C]">
              {result.ticket.user.phone}
            </div>
          )}
        </div>

        {result.ticket.joinedEvents && result.ticket.joinedEvents.length > 0 && (
          <div className="flex flex-wrap justify-center gap-1.5">
            {result.ticket.joinedEvents.map((ev) => (
              <span
                key={ev.id}
                className="px-2 py-0.5 border border-[#ECE9E1]/15 text-xs text-[#ECE9E1]"
              >
                {ev.title}
              </span>
            ))}
          </div>
        )}

        <div className="font-mono-code text-xs text-[#9A968C]">
          {result.message}
        </div>
      </div>
    </div>
  );
}
