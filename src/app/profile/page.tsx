"use client";

import { useEffect, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Camera, CheckCircle2, Loader2, Palette, Save, Send, Trash2 } from "lucide-react";
import Avatar from "@/components/Avatar";
import { compressImageFile } from "@/lib/imageUpload";
import { useLanguage } from "@/components/LanguageProvider";
import { subscribeBrowserToPush } from "@/components/PushPermissionPrompt";
import { OPEN_MOOD_PROMPT_EVENT } from "@/components/MoodThemePrompt";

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
  const [myNotes, setMyNotes] = useState<
    {
      id: string;
      content: string;
      createdAt: string;
      author: { id: string; name: string; avatarUrl: string | null };
    }[]
  >([]);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [pushStatus, setPushStatus] = useState<{
    configured: boolean;
    publicKey: string;
    subscribed: boolean;
    busy: boolean;
    error: string;
    isIosTab: boolean;
  }>({
    configured: false,
    publicKey: "",
    subscribed: false,
    busy: false,
    error: "",
    isIosTab: false,
  });

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/profile");
    }
  }, [status, router]);

  const fetchProfile = async () => {
    const [pRes, sRes, nRes, pushRes] = await Promise.all([
      fetch("/api/profile"),
      fetch("/api/auth/providers-status"),
      session?.user?.id
        ? fetch(`/api/social/users/${session.user.id}`)
        : Promise.resolve(null),
      fetch("/api/push/subscribe", { cache: "no-store" }),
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
    if (nRes && nRes.ok) {
      const u = await nRes.json();
      setMyNotes(Array.isArray(u.profileNotes) ? u.profileNotes : []);
    }
    if (pushRes.ok && typeof window !== "undefined") {
      const pd = await pushRes.json();
      const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent || "");
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean((window.navigator as unknown as { standalone?: boolean }).standalone);
      setPushStatus((prev) => ({
        ...prev,
        configured: Boolean(pd.configured),
        publicKey: pd.publicKey || "",
        subscribed: Boolean(pd.subscribed),
        isIosTab: ios && !standalone,
      }));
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

  const handleAddSelfNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id || !noteDraft.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/social/users/${session.user.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: noteDraft.trim() }),
      });
      if (res.ok) {
        const d = await res.json();
        setMyNotes((prev) => [d.note, ...prev]);
        setNoteDraft("");
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!session?.user?.id) return;
    const res = await fetch(
      `/api/social/users/${session.user.id}/notes?noteId=${encodeURIComponent(
        noteId
      )}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setMyNotes((prev) => prev.filter((n) => n.id !== noteId));
    }
  };

  const handleTogglePush = async () => {
    if (!pushStatus.configured) return;
    setPushStatus((p) => ({ ...p, busy: true, error: "" }));
    try {
      if (pushStatus.subscribed) {
        const res = await fetch("/api/push/subscribe", { method: "DELETE" });
        if (res.ok) {
          setPushStatus((p) => ({ ...p, subscribed: false, busy: false }));
          return;
        }
      }
      if (!("Notification" in window) || !("PushManager" in window)) {
        setPushStatus((p) => ({
          ...p,
          busy: false,
          error:
            language === "tr"
              ? "Bu tarayıcı push bildirimini desteklemiyor."
              : "Push notifications are unsupported in this browser.",
        }));
        return;
      }
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setPushStatus((p) => ({
          ...p,
          busy: false,
          error:
            language === "tr"
              ? "İzin reddedildi — cihaz ayarlarından bildirimleri açabilirsin."
              : "Permission declined in browser/device settings.",
        }));
        return;
      }
      const ok = await subscribeBrowserToPush(pushStatus.publicKey);
      setPushStatus((p) => ({
        ...p,
        subscribed: ok,
        busy: false,
        error: ok
          ? ""
          : language === "tr"
          ? "Bildirim kaydı tamamlanamadı."
          : "Subscription failed.",
      }));
    } catch {
      setPushStatus((p) => ({
        ...p,
        busy: false,
        error: language === "tr" ? "Bağlantı hatası." : "Failed.",
      }));
    }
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
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-28 xl:pb-24 space-y-6">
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
              {language === "tr"
                ? "Telefon Bildirimleri (Push)"
                : "Phone Push Notifications"}
            </h2>
            <p className="text-xs text-[#9A968C] mt-0.5">
              {pushStatus.isIosTab
                ? language === "tr"
                  ? "iPhone’da bildirim alabilmek için önce Safari → Paylaş → Ana Ekrana Ekle yapıp uygulamayı oradan açmalısın."
                  : "On iPhone, add the app to Home Screen first (Share → Add to Home Screen) to enable push."
                : language === "tr"
                ? "Flaş Görev başladığında, direkt mesaj geldiğinde ve parti duyurularında kilit ekranına bildirim düşer."
                : "Receive lock-screen alerts when Flash Missions start, DMs arrive, or announcements go live."}
            </p>
          </div>

          {pushStatus.configured && !pushStatus.isIosTab && (
            <button
              type="button"
              disabled={pushStatus.busy}
              onClick={handleTogglePush}
              className={`text-xs px-4 py-2 font-mono-code font-bold border flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-55 ${
                pushStatus.subscribed
                  ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                  : "btn-neon"
              }`}
            >
              {pushStatus.busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : pushStatus.subscribed ? (
                <BellOff className="w-3.5 h-3.5" />
              ) : (
                <Bell className="w-3.5 h-3.5" />
              )}
              <span>
                {pushStatus.busy
                  ? "..."
                  : pushStatus.subscribed
                  ? language === "tr"
                    ? "Bildirim Açık (Kapat)"
                    : "Push On (Disable)"
                  : language === "tr"
                  ? "Bildirimleri Aç"
                  : "Enable Push"}
              </span>
            </button>
          )}
        </div>
        {pushStatus.error && (
          <div className="text-xs font-mono-code text-[#f7a8a8]">
            {pushStatus.error}
          </div>
        )}
      </div>

      <div className="club-card p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
            {language === "tr" ? "Bağlı giriş yöntemleri (Google & Şifre)" : "Connected sign-in"}
          </h2>
          <p className="text-xs text-[#9A968C] mt-1 leading-relaxed">
            {language === "tr"
              ? "E-posta ve şifreyle açtığın hesabına Google hesabını tek tıkla bağlayabilirsin; bağladıktan sonra ister şifrenle ister 'Google ile devam et' diyerek aynı hesaba girebilirsin."
              : "Link your Google account here so you can sign into this exact account with either your password or Google."}
          </p>
        </div>

        <div className="space-y-2">
          {(["google", "discord", "github"] as const)
            .filter((prov) => connectedSet.has(prov) || providers[prov])
            .map((prov) => {
              const connected = connectedSet.has(prov);
              const matchedAcct = profile.oauthAccounts.find(
                (a) => a.provider === prov
              );
              return (
                <div
                  key={prov}
                  className="flex flex-wrap items-center justify-between gap-3 p-3.5 bg-[#0E0E0D] border border-[#ECE9E1]/15"
                >
                  <div className="min-w-0">
                    <div className="capitalize font-medium text-sm text-[#ECE9E1] flex items-center gap-2">
                      <span>{prov === "google" ? "Google" : prov}</span>
                      {connected && (
                        <span className="text-xs text-emerald-300 flex items-center gap-1 font-mono-code">
                          <CheckCircle2 className="w-3.5 h-3.5" />{" "}
                          {language === "tr" ? "Bağlı" : "Linked"}
                        </span>
                      )}
                    </div>
                    {matchedAcct?.providerEmail && (
                      <div className="text-[11px] font-mono-code text-[#9A968C] truncate mt-0.5">
                        {matchedAcct.providerEmail}
                      </div>
                    )}
                  </div>
                  {!connected && (
                    <button
                      type="button"
                      onClick={() => handleConnectProvider(prov)}
                      className={
                        prov === "google"
                          ? "btn-chrome text-xs py-2 px-4"
                          : "btn-ghost text-xs py-1.5 px-3"
                      }
                    >
                      {prov === "google"
                        ? language === "tr"
                          ? "Google Hesabımı Bağla →"
                          : "Connect Google Account →"
                        : language === "tr"
                        ? "Bağla"
                        : "Connect"}
                    </button>
                  )}
                </div>
              );
            })}
          {(["google", "discord", "github"] as const).every(
            (prov) => !connectedSet.has(prov) && !providers[prov]
          ) && (
            <p className="text-xs text-[#9A968C]">
              {language === "tr"
                ? "Şu an e-posta ve şifrenle giriş yapıyorsun."
                : "Currently signed in with your email and password."}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#ECE9E1]/10 flex flex-wrap items-center justify-between gap-3 text-xs text-[#9A968C]">
          <span>
            {language === "tr"
              ? "Moduna göre tasarım önerisini veya site rehberi ipuçlarını tekrar açabilirsin."
              : "Re-open mood theme suggestions or reset onboarding guide tips."}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                window.dispatchEvent(new Event(OPEN_MOOD_PROMPT_EVENT));
              }}
              className="btn-ghost text-xs py-1.5 px-3"
            >
              <Palette className="w-3.5 h-3.5 text-[#E52E2D]" />
              <span>{language === "tr" ? "Moduma Göre Tasarım" : "Mood Theme"}</span>
            </button>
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

      {/* PROFILE GUESTBOOK NOTES */}
      <div className="club-card p-6 space-y-4">
        <div>
          <h2 className="font-display font-bold text-lg text-[#ECE9E1]">
            {language === "tr"
              ? `Profil Notlarım (${myNotes.length})`
              : `My Profile Notes (${myNotes.length})`}
          </h2>
          <p className="text-xs text-[#9A968C] mt-0.5">
            {language === "tr"
              ? "Arkadaşlarının senin profiline bıraktığı notlar — istersen sen de kendi profiline not bırakabilirsin."
              : "Notes friends left on your profile — you can also leave a note on your own."}
          </p>
        </div>

        <form onSubmit={handleAddSelfNote} className="flex gap-2">
          <input
            type="text"
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            maxLength={280}
            placeholder={
              language === "tr"
                ? "Kendi profiline bir not bırak..."
                : "Leave a note on your profile..."
            }
            className="input-club text-sm"
          />
          <button
            type="submit"
            disabled={savingNote || !noteDraft.trim()}
            className="btn-chrome px-4 text-xs shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="space-y-2">
          {myNotes.length === 0 ? (
            <p className="text-xs text-[#9A968C]">
              {language === "tr"
                ? "Henüz profilinde not yok."
                : "No profile notes yet."}
            </p>
          ) : (
            myNotes.map((n) => (
              <div
                key={n.id}
                className="p-3 bg-[#0E0E0D] border border-[#ECE9E1]/15 flex items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-[#ECE9E1]">
                    {n.author.name}
                  </div>
                  <p className="text-[#9A968C] mt-0.5 break-words">
                    {n.content}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteNote(n.id)}
                  className="text-[#9A968C] hover:text-[#E52E2D] p-1 shrink-0 cursor-pointer"
                  aria-label="Notu sil"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
