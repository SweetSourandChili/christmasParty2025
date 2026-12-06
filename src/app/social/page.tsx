"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AtSign,
  Camera,
  CornerDownRight,
  MessageSquare,
  Phone,
  Pin,
  Send,
  Trash2,
  Users,
  X,
} from "lucide-react";
import Avatar from "@/components/Avatar";
import { compressImageFile } from "@/lib/imageUpload";
import { useLanguage } from "@/components/LanguageProvider";

interface Author {
  id: string;
  name: string;
  avatarUrl: string | null;
  isAdmin: boolean;
  is2025Member: boolean;
}

interface CommentItem {
  id: string;
  parentId: string | null;
  content: string;
  createdAt: string;
  author: Author;
}

interface ReactionItem {
  emoji: string;
  count: number;
  reactedByMe: boolean;
  users: string[];
}

interface PostItem {
  id: string;
  content: string;
  imageUrl: string | null;
  polaroidFrame: string;
  polaroidCaption: string | null;
  tag: string;
  isPinned: boolean;
  createdAt: string;
  author: Author;
  reactions: ReactionItem[];
  comments: CommentItem[];
}

interface GuestListItem {
  id: string;
  name: string;
  avatarUrl: string | null;
  phone: string;
  bio: string | null;
  instagram: string | null;
  enrolled: boolean;
  vipNumber: number | null;
  is2025Member: boolean;
}

interface ProfileNoteItem {
  id: string;
  content: string;
  createdAt: string;
  author: { id: string; name: string; avatarUrl: string | null };
}

interface GuestModalProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
  phone: string;
  bio: string | null;
  instagram: string | null;
  isAdmin: boolean;
  is2025Member: boolean;
  enrollment: { completed: boolean; vipNumber: number | null } | null;
  joinedEvents: { id: string; title: string; icon: string }[];
  recentPosts: { id: string; content: string; imageUrl: string | null }[];
  profileNotes: ProfileNoteItem[];
}

const REACTION_EMOJIS = ["🔥", "🥂", "⚡", "❤️", "💀"];
const POLAROID_FRAMES = [
  { id: "none", label: "Düz" },
  { id: "chrome-classic", label: "Krem Baskı" },
  { id: "neon-crimson", label: "Kırmızı Çerçeve" },
  { id: "midnight-film", label: "35mm Negatif" },
  { id: "holo-2026", label: "Damgalı Baskı" },
];

function SocialWallContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const highlightPostId = searchParams.get("post");
  const { language, t26 } = useLanguage();

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [guests, setGuests] = useState<GuestListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTag, setActiveTag] = useState("all");

  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [polaroidFrame, setPolaroidFrame] = useState("chrome-classic");
  const [polaroidCaption, setPolaroidCaption] = useState("");
  const [tag, setTag] = useState("general");
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState("");

  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [replyingTo, setReplyingTo] = useState<{
    postId: string;
    commentId: string;
    authorName: string;
  } | null>(null);

  const [guestModal, setGuestModal] = useState<GuestModalProfile | null>(null);
  const [viewMode, setViewMode] = useState<"wall" | "guests">(
    searchParams.get("tab") === "guests" ? "guests" : "wall"
  );
  const [profileNoteDraft, setProfileNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login?next=/social");
    }
  }, [status, router]);

  const fetchPosts = async (filterTag = activeTag) => {
    try {
      const res = await fetch(`/api/social/posts?tag=${filterTag}`);
      if (res.ok) setPosts(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user?.id) {
      fetchPosts(activeTag);
      fetch("/api/social/guests")
        .then((r) => (r.ok ? r.json() : []))
        .then((d) => setGuests(d))
        .catch(() => {});
    }
  }, [session?.user?.id, activeTag]);

  const mentionQuery = useMemo(() => {
    const match = content.match(/@([a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]*)$/);
    return match ? match[1].toLowerCase() : null;
  }, [content]);

  const mentionSuggestions = useMemo(() => {
    if (mentionQuery === null) return [];
    return guests
      .filter((g) => g.name.toLowerCase().includes(mentionQuery))
      .slice(0, 5);
  }, [mentionQuery, guests]);

  const applyMention = (guestName: string) => {
    const handle = guestName.split(/\s+/)[0];
    setContent((prev) =>
      prev.replace(/@([a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]*)$/, `@${handle} `)
    );
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    try {
      const compressed = await compressImageFile(file, 1280, 0.78);
      setImageUrl(compressed);
      if (tag === "general") setTag("photo");
    } catch {
      setError("Fotoğraf işlenemedi");
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() && !imageUrl) return;
    setPosting(true);
    setError("");

    try {
      const res = await fetch("/api/social/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          imageUrl,
          polaroidFrame: imageUrl ? polaroidFrame : "none",
          polaroidCaption: imageUrl ? polaroidCaption : null,
          tag,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Paylaşılamadı");
      setContent("");
      setImageUrl(null);
      setPolaroidCaption("");
      setTag("general");
      await fetchPosts(activeTag);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Hata");
    } finally {
      setPosting(false);
    }
  };

  const handleReact = async (postId: string, emoji: string) => {
    await fetch(`/api/social/posts/${postId}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emoji }),
    });
    fetchPosts(activeTag);
  };

  const handleAddComment = async (postId: string) => {
    const text = (commentInputs[postId] || "").trim();
    if (!text) return;
    const parentId =
      replyingTo?.postId === postId ? replyingTo.commentId : null;

    const res = await fetch(`/api/social/posts/${postId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text, parentId }),
    });

    if (res.ok) {
      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
      setReplyingTo(null);
      fetchPosts(activeTag);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!confirm("Bu gönderiyi silmek istediğine emin misin?")) return;
    const res = await fetch(`/api/social/posts/${postId}`, {
      method: "DELETE",
    });
    if (res.ok) fetchPosts(activeTag);
  };

  const handleTogglePin = async (postId: string, current: boolean) => {
    const res = await fetch(`/api/social/posts/${postId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPinned: !current }),
    });
    if (res.ok) fetchPosts(activeTag);
  };

  const openGuestModal = async (userId: string) => {
    setProfileNoteDraft("");
    const res = await fetch(`/api/social/users/${userId}`);
    if (res.ok) setGuestModal(await res.json());
  };

  const handleAddProfileNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestModal || !profileNoteDraft.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const res = await fetch(`/api/social/users/${guestModal.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: profileNoteDraft.trim() }),
      });
      if (res.ok) {
        const d = await res.json();
        setProfileNoteDraft("");
        setGuestModal((prev) =>
          prev
            ? { ...prev, profileNotes: [d.note, ...(prev.profileNotes || [])] }
            : prev
        );
      }
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteProfileNote = async (noteId: string) => {
    if (!guestModal) return;
    const res = await fetch(
      `/api/social/users/${guestModal.id}/notes?noteId=${encodeURIComponent(noteId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setGuestModal((prev) =>
        prev
          ? {
              ...prev,
              profileNotes: prev.profileNotes.filter((n) => n.id !== noteId),
            }
          : prev
      );
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (!session) return null;

  const filterTabs = [
    { id: "all", label: language === "tr" ? "Tümü" : "All" },
    { id: "photo", label: language === "tr" ? "Fotoğraflar" : "Photos" },
    { id: "hype", label: "Mod" },
    { id: "announcement", label: language === "tr" ? "Duyurular" : "Announcements" },
    { id: "live", label: language === "tr" ? "Geceden" : "Live" },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 pb-28 sm:pb-24 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#ECE9E1]/15 pb-5">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            <span lang="en">KIKI ’27</span> · {viewMode === "guests" ? (language === "tr" ? "katılımcılar" : "guestlist") : "duvar"}
          </div>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl text-[#ECE9E1] mt-1">
            {viewMode === "guests"
              ? language === "tr"
                ? "Kimler Geliyor?"
                : "Who’s Coming?"
              : t26("socialWallTitle")}
          </h1>
          <p className="text-sm text-[#9A968C] mt-1">
            {viewMode === "guests"
              ? language === "tr"
                ? "Gelen arkadaşlarını gör, numaralarına ulaş ve profillerine not bırak."
                : "See who’s coming, grab their number, and leave notes on their profile."
              : t26("socialWallSubtitle")}
          </p>
        </div>

        <div className="grid grid-cols-2 w-full sm:w-[320px] border border-[#ECE9E1]/20 bg-[#151513] p-1 gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode("wall")}
            className={`w-full px-3 py-2 min-h-[42px] text-xs font-mono-code flex items-center justify-center text-center transition cursor-pointer ${
              viewMode === "wall"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
            }`}
          >
            {t26("socialWallTitle")}
          </button>
          <button
            type="button"
            onClick={() => setViewMode("guests")}
            className={`w-full px-3 py-2 min-h-[42px] text-xs font-mono-code flex items-center justify-center gap-1.5 text-center transition cursor-pointer ${
              viewMode === "guests"
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1] hover:bg-white/5"
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
            <span>
              {language === "tr"
                ? `Kimler Geliyor (${guests.length})`
                : `Guests (${guests.length})`}
            </span>
          </button>
        </div>
      </div>

      {viewMode === "guests" ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {guests.map((g) => (
            <div
              key={g.id}
              className="club-card p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={g.name}
                      avatarUrl={g.avatarUrl}
                      size="md"
                      is2025Member={g.is2025Member}
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => openGuestModal(g.id)}
                        className="font-display font-bold text-base text-[#ECE9E1] hover:text-[#E52E2D] truncate block text-left cursor-pointer"
                      >
                        {g.name}
                      </button>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span
                          className={`font-mono-code text-[10px] px-1.5 py-0.5 border ${
                            g.enrolled
                              ? "border-emerald-400/50 text-emerald-300 bg-emerald-500/10"
                              : "border-[#ECE9E1]/15 text-[#9A968C]"
                          }`}
                        >
                          {g.enrolled
                            ? language === "tr"
                              ? "LİSTEDE"
                              : "IN"
                            : language === "tr"
                            ? "BEKLİYOR"
                            : "PENDING"}
                        </span>
                        {g.instagram && (
                          <span className="font-mono-code text-[11px] text-[#9A968C] truncate">
                            @{g.instagram.replace(/^@/, "")}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {g.bio && (
                  <p className="text-xs text-[#9A968C] leading-relaxed">
                    {g.bio}
                  </p>
                )}

                {g.phone && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0E0E0D] border border-[#ECE9E1]/10 text-xs font-mono-code">
                    <a
                      href={`tel:${g.phone.replace(/\s+/g, "")}`}
                      className="flex items-center gap-1.5 text-[#ECE9E1] hover:text-[#E52E2D] truncate"
                    >
                      <Phone className="w-3 h-3 text-[#E52E2D] shrink-0" />
                      <span className="truncate">{g.phone}</span>
                    </a>
                    <a
                      href={`https://wa.me/${g.phone.replace(/[^0-9]/g, "")}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[10px] text-emerald-300 hover:underline shrink-0"
                    >
                      WhatsApp ↗
                    </a>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => openGuestModal(g.id)}
                className="btn-ghost w-full text-xs py-2"
              >
                {language === "tr" ? "Profil & Not Bırak →" : "Profile & Leave Note →"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* COMPOSER */}
      <form onSubmit={handlePublish} className="club-card p-5 space-y-4">
        {error && (
          <div className="p-3 border border-[#E52E2D] bg-[#E52E2D]/10 text-xs text-[#f7a8a8]">
            {error}
          </div>
        )}

        <div className="flex items-start gap-3 relative">
          <Avatar
            name={session.user.name}
            avatarUrl={session.user.avatarUrl}
            size="md"
            is2025Member={session.user.is2025Member}
          />
          <div className="flex-1 relative">
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              placeholder={
                language === "tr"
                  ? "Ne giyiyorsun, ne getiriyorsun, bir fotoğraf bırak ya da @ ile birini etiketle..."
                  : "Drop a note, share a photo, or tag someone with @..."
              }
              className="input-club resize-none"
            />
            <p className="text-[11px] font-mono-code text-[#9A968C] mt-1.5">
              {language === "tr"
                ? "📺 Buraya yazdığın mesajlar, uyarılar ve fotoğraflar salondaki Canlı Ekran’da da anında görünür."
                : "📺 Notes, callouts, and photos posted here also appear live on the Living-Room TV Screen."}
            </p>
            {mentionSuggestions.length > 0 && (
              <div className="absolute left-0 bottom-full mb-1 w-64 club-card p-1 z-30 space-y-0.5">
                {mentionSuggestions.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => applyMention(g.name)}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-[#1C1C19] text-left text-xs text-[#ECE9E1]"
                  >
                    <Avatar name={g.name} avatarUrl={g.avatarUrl} size="xs" />
                    <span>{g.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {imageUrl && (
          <div className="space-y-3 p-4 bg-[#0E0E0D] border border-[#ECE9E1]/15">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {POLAROID_FRAMES.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPolaroidFrame(f.id)}
                    className={`px-2.5 py-1 text-[11px] font-mono-code border transition cursor-pointer ${
                      polaroidFrame === f.id
                        ? "bg-[#ECE9E1] text-[#0E0E0D] border-[#ECE9E1]"
                        : "border-[#ECE9E1]/15 text-[#9A968C] hover:text-[#ECE9E1]"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setImageUrl(null)}
                className="text-xs font-mono-code text-[#9A968C] hover:text-[#ECE9E1] flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Kaldır
              </button>
            </div>

            <div className="max-w-xs mx-auto">
              <div
                className={
                  polaroidFrame === "none"
                    ? "overflow-hidden"
                    : `polaroid-frame polaroid-${polaroidFrame}`
                }
              >
                <img
                  src={imageUrl}
                  alt="Önizleme"
                  className="w-full max-h-64 object-cover"
                />
                {polaroidFrame !== "none" && (
                  <input
                    type="text"
                    value={polaroidCaption}
                    onChange={(e) => setPolaroidCaption(e.target.value)}
                    placeholder={
                      language === "tr" ? "Alt yazı (isteğe bağlı)..." : "Caption..."
                    }
                    className={`mt-2 w-full bg-transparent text-center text-xs font-mono-code focus:outline-none ${
                      polaroidFrame === "chrome-classic" ||
                      polaroidFrame === "holo-2026"
                        ? "text-[#141412] placeholder:text-black/40"
                        : "text-[#ECE9E1] placeholder:text-[#9A968C]"
                    }`}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#ECE9E1]/10">
          <div className="flex items-center gap-2">
            <label className="btn-ghost text-xs py-1.5 px-3 cursor-pointer">
              <Camera className="w-3.5 h-3.5" />
              <span>{language === "tr" ? "Fotoğraf ekle" : "Add photo"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="hidden"
              />
            </label>

            <select
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="bg-[#0E0E0D] border border-[#ECE9E1]/20 px-2.5 py-1.5 text-xs font-mono-code text-[#ECE9E1]"
            >
              <option value="general">#genel</option>
              <option value="photo">#foto</option>
              <option value="hype">#mod</option>
              <option value="live">#canlı</option>
              {session.user.isAdmin && (
                <option value="announcement">#duyuru</option>
              )}
            </select>
          </div>

          <button
            type="submit"
            disabled={posting || (!content.trim() && !imageUrl)}
            className="btn-chrome text-xs py-2 px-5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {posting
                ? language === "tr"
                  ? "Gönderiliyor..."
                  : "Posting..."
                : language === "tr"
                ? "Paylaş"
                : "Post"}
            </span>
          </button>
        </div>
      </form>

      {/* FILTER TABS */}
      <div className="flex flex-wrap gap-2 border-b border-[#ECE9E1]/15 pb-3">
        {filterTabs.map((tItem) => (
          <button
            key={tItem.id}
            onClick={() => setActiveTag(tItem.id)}
            className={`px-3 py-1 text-xs font-mono-code transition cursor-pointer ${
              activeTag === tItem.id
                ? "bg-[#ECE9E1] text-[#0E0E0D] font-semibold"
                : "text-[#9A968C] hover:text-[#ECE9E1]"
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {/* FEED */}
      <div className="space-y-5">
        {posts.length === 0 ? (
          <div className="club-card p-10 text-center text-[#9A968C] text-sm">
            {language === "tr"
              ? "Burası şimdilik boş. İlk fotoğrafı veya notu sen bırak."
              : "Nothing here yet. Leave the first note or photo."}
          </div>
        ) : (
          posts.map((post) => {
            const topComments = post.comments.filter((c) => !c.parentId);
            const repliesByParent = new Map<string, CommentItem[]>();
            for (const c of post.comments) {
              if (c.parentId) {
                const list = repliesByParent.get(c.parentId) || [];
                list.push(c);
                repliesByParent.set(c.parentId, list);
              }
            }

            return (
              <article
                key={post.id}
                className={`club-card p-5 space-y-4 ${
                  highlightPostId === post.id ? "border-[#E52E2D]" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => openGuestModal(post.author.id)}
                    className="flex items-center gap-3 text-left group cursor-pointer min-w-0 flex-1"
                  >
                    <Avatar
                      name={post.author.name}
                      avatarUrl={post.author.avatarUrl}
                      size="md"
                      is2025Member={post.author.is2025Member}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-[#ECE9E1] group-hover:underline truncate">
                          {post.author.name}
                        </span>
                        {post.author.isAdmin && (
                          <span className="px-1.5 py-0.5 border border-[#E52E2D]/50 text-[#E52E2D] text-[9px] font-mono-code shrink-0">
                            EV SAHİBİ
                          </span>
                        )}
                        {post.isPinned && (
                          <span className="px-1.5 py-0.5 border border-amber-400/50 text-amber-300 text-[9px] font-mono-code shrink-0">
                            SABİT
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono-code text-[#9A968C] truncate">
                        #{post.tag} ·{" "}
                        {new Date(post.createdAt).toLocaleString()}
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center gap-1">
                    {session.user.isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleTogglePin(post.id, post.isPinned)}
                        className="p-1.5 text-[#9A968C] hover:text-amber-300 cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {(post.author.id === session.user.id ||
                      session.user.isAdmin) && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="p-1.5 text-[#9A968C] hover:text-[#E52E2D] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {post.content.trim() && (
                  <p className="text-sm text-[#ECE9E1] whitespace-pre-wrap leading-relaxed">
                    {post.content}
                  </p>
                )}

                {post.imageUrl && (
                  <div className="max-w-md mx-auto">
                    <div
                      className={
                        post.polaroidFrame && post.polaroidFrame !== "none"
                          ? `polaroid-frame polaroid-${post.polaroidFrame}`
                          : "border border-[#ECE9E1]/15"
                      }
                    >
                      <img
                        src={post.imageUrl}
                        alt={post.polaroidCaption || "Fotoğraf"}
                        className="w-full max-h-96 object-cover"
                      />
                      {post.polaroidCaption && (
                        <p
                          className={`mt-2 text-center font-mono-code text-xs ${
                            post.polaroidFrame === "chrome-classic" ||
                            post.polaroidFrame === "holo-2026"
                              ? "text-[#141412]"
                              : "text-[#ECE9E1]"
                          }`}
                        >
                          {post.polaroidCaption}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Reactions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#ECE9E1]/10">
                  {REACTION_EMOJIS.map((emoji) => {
                    const found = post.reactions.find((r) => r.emoji === emoji);
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleReact(post.id, emoji)}
                        className={`px-2.5 py-1 border text-xs flex items-center gap-1 transition cursor-pointer ${
                          found?.reactedByMe
                            ? "border-[#E52E2D] bg-[#E52E2D]/15 text-[#ECE9E1]"
                            : "border-[#ECE9E1]/15 text-[#9A968C] hover:border-[#ECE9E1]/35"
                        }`}
                      >
                        <span>{emoji}</span>
                        {found && found.count > 0 && (
                          <span className="font-mono-code text-[11px]">
                            {found.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Comments */}
                <div className="space-y-2 pt-1">
                  {topComments.map((c) => {
                    const childReplies = repliesByParent.get(c.id) || [];
                    return (
                      <div key={c.id} className="space-y-1.5">
                        <div className="flex items-start gap-2.5 bg-[#0E0E0D] border border-[#ECE9E1]/10 p-3">
                          <button
                            type="button"
                            onClick={() => openGuestModal(c.author.id)}
                          >
                            <Avatar
                              name={c.author.name}
                              avatarUrl={c.author.avatarUrl}
                              size="xs"
                              is2025Member={c.author.is2025Member}
                            />
                          </button>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openGuestModal(c.author.id)}
                                className="text-xs font-semibold text-[#ECE9E1] hover:underline"
                              >
                                {c.author.name}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyingTo({
                                    postId: post.id,
                                    commentId: c.id,
                                    authorName: c.author.name,
                                  })
                                }
                                className="text-[11px] font-mono-code text-[#9A968C] hover:text-[#ECE9E1]"
                              >
                                {language === "tr" ? "yanıtla" : "reply"}
                              </button>
                            </div>
                            <p className="text-xs text-[#9A968C] mt-0.5 break-words">
                              {c.content}
                            </p>
                          </div>
                        </div>

                        {childReplies.map((r) => (
                          <div
                            key={r.id}
                            className="ml-3 sm:ml-6 flex items-start gap-2 bg-[#0E0E0D] border-l-2 border-[#E52E2D] p-2.5"
                          >
                            <CornerDownRight className="w-3.5 h-3.5 text-[#9A968C] mt-0.5 shrink-0" />
                            <Avatar
                              name={r.author.name}
                              avatarUrl={r.author.avatarUrl}
                              size="xs"
                              is2025Member={r.author.is2025Member}
                            />
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-semibold text-[#ECE9E1]">
                                {r.author.name}
                              </span>
                              <p className="text-xs text-[#9A968C] mt-0.5 break-words">
                                {r.content}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}

                  {replyingTo?.postId === post.id && (
                    <div className="flex items-center justify-between text-[11px] font-mono-code text-[#E52E2D] px-1">
                      <span>{replyingTo.authorName} kişisine yanıt</span>
                      <button
                        type="button"
                        onClick={() => setReplyingTo(null)}
                        className="text-[#9A968C] hover:text-[#ECE9E1]"
                      >
                        İptal
                      </button>
                    </div>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentInputs[post.id] || ""}
                      onChange={(e) =>
                        setCommentInputs((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddComment(post.id);
                        }
                      }}
                      placeholder={
                        language === "tr"
                          ? "Yorum yaz veya @etiketle..."
                          : "Write a reply..."
                      }
                      className="input-club py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddComment(post.id)}
                      className="btn-ghost py-2 px-3.5 text-xs shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
        </>
      )}

      {/* GUEST PROFILE MODAL */}
      {guestModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setGuestModal(null)}
        >
          <div
            className="club-card max-w-md w-full max-h-[88dvh] overflow-y-auto overscroll-contain p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3.5">
                <Avatar
                  name={guestModal.name}
                  avatarUrl={guestModal.avatarUrl}
                  size="lg"
                  is2025Member={guestModal.is2025Member}
                />
                <div>
                  <h3 className="font-display font-bold text-xl text-[#ECE9E1]">
                    {guestModal.name}
                  </h3>
                  {guestModal.instagram && (
                    <a
                      href={`https://instagram.com/${guestModal.instagram}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#9A968C] hover:text-[#ECE9E1] flex items-center gap-1"
                    >
                      <AtSign className="w-3 h-3" />
                      {guestModal.instagram}
                    </a>
                  )}
                  {guestModal.enrollment?.vipNumber && (
                    <span className="inline-block mt-1 font-mono-code text-[10px] text-[#E52E2D]">
                      NO. {String(guestModal.enrollment.vipNumber).padStart(3, "0")}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setGuestModal(null)}
                className="text-[#9A968C] hover:text-[#ECE9E1] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {guestModal.phone && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0E0E0D] border border-[#ECE9E1]/15 text-xs font-mono-code">
                <a
                  href={`tel:${guestModal.phone.replace(/\s+/g, "")}`}
                  className="flex items-center gap-1.5 text-[#ECE9E1] hover:text-[#E52E2D]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#E52E2D]" />
                  <span>{guestModal.phone}</span>
                </a>
                <a
                  href={`https://wa.me/${guestModal.phone.replace(/[^0-9]/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-emerald-300 hover:underline"
                >
                  WhatsApp ↗
                </a>
              </div>
            )}

            {guestModal.bio && (
              <p className="text-sm text-[#ECE9E1] bg-[#0E0E0D] border border-[#ECE9E1]/10 p-3">
                {guestModal.bio}
              </p>
            )}

            {guestModal.joinedEvents.length > 0 && (
              <div>
                <div className="font-mono-code text-[10px] uppercase text-[#9A968C] mb-2">
                  Katıldığı kısımlar
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {guestModal.joinedEvents.map((ev) => (
                    <span
                      key={ev.id}
                      className="px-2 py-0.5 border border-[#ECE9E1]/15 text-xs text-[#ECE9E1]"
                    >
                      {ev.title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* PROFILE NOTES GUESTBOOK */}
            <div className="pt-3 border-t border-[#ECE9E1]/15 space-y-3">
              <div className="font-mono-code text-[10px] uppercase tracking-wider text-[#9A968C]">
                {language === "tr"
                  ? `PROFİL NOTLARI (${guestModal.profileNotes?.length || 0})`
                  : `PROFILE NOTES (${guestModal.profileNotes?.length || 0})`}
              </div>

              <form onSubmit={handleAddProfileNote} className="flex gap-2">
                <input
                  type="text"
                  value={profileNoteDraft}
                  onChange={(e) => setProfileNoteDraft(e.target.value)}
                  maxLength={280}
                  placeholder={
                    language === "tr"
                      ? "Bu profile kısa bir not bırak..."
                      : "Leave a note on this profile..."
                  }
                  className="input-club text-sm py-2"
                />
                <button
                  type="submit"
                  disabled={savingNote || !profileNoteDraft.trim()}
                  className="btn-chrome px-3.5 py-2 text-xs shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {!guestModal.profileNotes || guestModal.profileNotes.length === 0 ? (
                  <p className="text-xs text-[#9A968C]">
                    {language === "tr"
                      ? "Henüz not bırakılmamış — ilk notu sen yaz."
                      : "No notes yet — leave the first one."}
                  </p>
                ) : (
                  guestModal.profileNotes.map((n) => (
                    <div
                      key={n.id}
                      className="p-2.5 bg-[#0E0E0D] border border-[#ECE9E1]/10 flex items-start justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#ECE9E1]">
                          {n.author.name}
                        </div>
                        <p className="text-[#9A968C] mt-0.5 break-words">
                          {n.content}
                        </p>
                      </div>
                      {(n.author.id === session.user.id ||
                        guestModal.id === session.user.id ||
                        session.user.isAdmin) && (
                        <button
                          type="button"
                          onClick={() => handleDeleteProfileNote(n.id)}
                          className="text-[#9A968C] hover:text-[#E52E2D] p-1 shrink-0 cursor-pointer"
                          aria-label="Notu sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {guestModal.id !== session.user.id && (
              <Link
                href={`/messages?with=${guestModal.id}`}
                onClick={() => setGuestModal(null)}
                className="btn-chrome w-full text-xs"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {language === "tr" ? "Mesaj gönder" : "Send message"}
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function SocialPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <div className="spinner" />
        </div>
      }
    >
      <SocialWallContent />
    </Suspense>
  );
}
