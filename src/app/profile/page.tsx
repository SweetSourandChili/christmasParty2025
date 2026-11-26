"use client";

import { useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Camera, CheckCircle2, Save } from "lucide-react";
import Avatar from "@/components/Avatar";
import Link2025Widget from "@/components/Link2025Widget";
import { compressImageFile } from "@/lib/imageUpload";
import { useLanguage } from "@/components/LanguageProvider";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatarUrl: string | null;
  bio: string | null;
  instagram: string | null;
  language: string;
  is2025Member: boolean;
  oauthAccounts: { id: string; provider: string; providerEmail: string | null }[];
}

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();
  const { language, setLanguage } = useLanguage();

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [providers, setProviders] = useState({
    google: false,
    discord: false,
    github: false,
  });
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [instagram, setInstagram] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/profile");
    }
  }, [status, router]);

  const fetchProfile = async () => {
    const [pRes, sRes] = await Promise.all([
      fetch("/api/profile"),
      fetch("/api/auth/providers-status"),
    ]);
    if (pRes.ok) {
      const p: ProfileData = await pRes.json();
      setProfile(p);
      setName(p.name || "");
      setPhone(p.phone || "");
      setBio(p.bio || "");
      setInstagram(p.instagram || "");
      setAvatarUrl(p.avatarUrl || null);
    }
    if (sRes.ok) {
      setProviders(await sRes.json());
    }
  };

  useEffect(() => {
    if (session?.user?.id) fetchProfile();
  }, [session?.user?.id]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressImageFile(file, 512, 0.8);
    setAvatarUrl(compressed);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg("");
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          bio,
          instagram,
          avatarUrl,
          language,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Hata");
      await update({});
      setMsg(language === "tr" ? "Kaydedildi." : "Saved.");
      fetchProfile();
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : "Hata");
    } finally {
      setSaving(false);
    }
  };

  const handleConnectProvider = async (provider: "google" | "discord" | "github") => {
    await fetch("/api/auth/link-intent", { method: "POST" });
    await signIn(provider, { callbackUrl: "/profile" });
  };

  if (status === "loading" || !profile) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  const connectedSet = new Set(profile.oauthAccounts.map((a) => a.provider));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-24 space-y-6">
      <div className="border-b border-[#ECE9E1]/15 pb-5">
        <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
          <span lang="en">KIKI ’27</span> · hesap
        </div>
        <h1 className="font-serif-editorial text-4xl text-[#ECE9E1] mt-1">
          {language === "tr" ? "Profil & Bağlı Hesaplar" : "Profile & Accounts"}
        </h1>
      </div>

      <form onSubmit={handleSave} className="club-card p-6 space-y-5">
        <div className="flex items-center gap-4">
          <Avatar
            name={name || profile.name}
            avatarUrl={avatarUrl}
            size="xl"
            is2025Member={profile.is2025Member}
          />
          <div className="space-y-2">
            <label className="btn-ghost text-xs py-1.5 px-3.5 cursor-pointer inline-flex">
              <Camera className="w-4 h-4" />
              <span>{language === "tr" ? "Fotoğraf değiştir" : "Change photo"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            <div className="font-mono-code text-xs text-[#9A968C]">{profile.email}</div>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
              {language === "tr" ? "Ad Soyad" : "Name"}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-club"
              required
            />
          </div>
          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
              {language === "tr" ? "Telefon" : "Phone"}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="input-club"
            />
          </div>
          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
              Instagram
            </label>
            <input
              type="text"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="kullaniciadi"
              className="input-club"
            />
          </div>
          <div>
            <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
              Dil / Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value === "en" ? "en" : "tr")}
              className="input-club"
            >
              <option value="tr">Türkçe</option>
              <option value="en">English</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block font-mono-code text-[11px] uppercase text-[#9A968C] mb-1.5">
            Kısa not
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={2}
            className="input-club resize-none"
          />
        </div>

        {msg && <div className="text-xs font-mono-code text-emerald-300">{msg}</div>}

        <button type="submit" disabled={saving} className="btn-chrome text-sm">
          <Save className="w-4 h-4" />
          <span>{saving ? "..." : language === "tr" ? "Kaydet" : "Save"}</span>
        </button>
      </form>

      <div className="club-card p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
          {language === "tr" ? "Bağlı giriş yöntemleri" : "Connected sign-in"}
        </h2>

        <div className="space-y-2">
          {(["google", "discord", "github"] as const).map((prov) => {
            const connected = connectedSet.has(prov);
            const enabled = providers[prov];
            return (
              <div
                key={prov}
                className="flex items-center justify-between p-3.5 bg-[#0E0E0D] border border-[#ECE9E1]/15"
              >
                <div className="capitalize font-medium text-sm text-[#ECE9E1] flex items-center gap-2">
                  <span>{prov}</span>
                  {connected && (
                    <span className="text-xs text-emerald-300 flex items-center gap-1 font-mono-code">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Bağlı
                    </span>
                  )}
                </div>
                {!connected &&
                  (enabled ? (
                    <button
                      type="button"
                      onClick={() => handleConnectProvider(prov)}
                      className="btn-ghost text-xs py-1.5 px-3"
                    >
                      Bağla
                    </button>
                  ) : (
                    <span className="text-[11px] font-mono-code text-[#9A968C]">
                      .env bekleniyor
                    </span>
                  ))}
              </div>
            );
          })}
        </div>

        <Link2025Widget
          is2025Member={profile.is2025Member}
          onLinked={fetchProfile}
        />

        <div className="pt-2 flex items-center justify-between text-xs text-[#9A968C]">
          <span>
            {language === "tr"
              ? "Site rehberi ipuçlarını tekrar görmek istersen sıfırlayabilirsin."
              : "Reset onboarding guide tips."}
          </span>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem("kiki26_guide_v1");
              setMsg(
                language === "tr"
                  ? "Rehber ipuçları sıfırlandı."
                  : "Guide tips reset."
              );
            }}
            className="btn-ghost text-xs py-1.5 px-3"
          >
            {language === "tr" ? "Rehberi sıfırla" : "Reset guide"}
          </button>
        </div>
      </div>
    </div>
  );
}
