"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { useLanguage } from "./LanguageProvider";
import { playCoinTick } from "@/lib/soundFx";

export interface BoardNoteItem {
  id: string;
  authorId: string;
  content: string;
  color: "cream" | "vermilion" | "ink" | "kraft";
  sticker: string | null;
  posX: number;
  posY: number;
  rotation: number;
  createdAt: string;
  author: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

const NOTE_STYLES: Record<string, string> = {
  cream: "bg-[#F2EFE9] text-[#141412] border border-black/20",
  vermilion: "bg-[#E52E2D] text-[#F9F7F2] border border-black/25",
  ink: "bg-[#1C1C19] text-[#ECE9E1] border border-[#ECE9E1]/35",
  kraft: "bg-[#D8C7A6] text-[#1E1A14] border border-black/20",
};

const STICKERS = ["", "★ 2027", "DİKKAT", "KABİN", "SABAHÇI", "ÖDÜL"];

export default function BulletinBoard() {
  const { data: session } = useSession();
  const { language } = useLanguage();
  const boardRef = useRef<HTMLDivElement | null>(null);

  const [notes, setNotes] = useState<BoardNoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [composing, setComposing] = useState(false);
  const [content, setContent] = useState("");
  const [color, setColor] = useState<"cream" | "vermilion" | "ink" | "kraft">("cream");
  const [sticker, setSticker] = useState("★ 2027");
  const [posting, setPosting] = useState(false);
  const [bonusToast, setBonusToast] = useState("");

  // Drag state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const dragOffset = useRef({ dx: 0, dy: 0 });

  const fetchNotes = async () => {
    try {
      const res = await fetch("/api/board");
      if (res.ok) setNotes(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const handlePinNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/board", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, color, sticker }),
      });
      const json = await res.json();
      if (res.ok) {
        playCoinTick();
        setContent("");
        setComposing(false);
        if (json.bonusAwarded > 0) {
          setBonusToast(`İlk pano notun! +${json.bonusAwarded} KP kazandın.`);
          setTimeout(() => setBonusToast(""), 4000);
        }
        await fetchNotes();
      }
    } finally {
      setPosting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/board/${id}`, { method: "DELETE" });
    if (res.ok) setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const canDrag = (note: BoardNoteItem) =>
    Boolean(session?.user?.id) &&
    (note.authorId === session?.user?.id || session?.user?.isAdmin);

  const onPointerDownNote = (
    e: React.PointerEvent<HTMLDivElement>,
    note: BoardNoteItem
  ) => {
    if (!canDrag(note) || !boardRef.current) return;
    if ((e.target as HTMLElement).closest("button")) return;
    const rect = boardRef.current.getBoundingClientRect();
    const noteLeftPx = (note.posX / 100) * rect.width;
    const noteTopPx = (note.posY / 100) * rect.height;
    dragOffset.current = {
      dx: e.clientX - rect.left - noteLeftPx,
      dy: e.clientY - rect.top - noteTopPx,
    };
    setDraggingId(note.id);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onPointerMoveNote = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingId || !boardRef.current) return;
    const rect = boardRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left - dragOffset.current.dx) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top - dragOffset.current.dy) / rect.height) * 100;

    setNotes((prev) =>
      prev.map((n) =>
        n.id === draggingId
          ? {
              ...n,
              posX: Math.max(0, Math.min(76, xPct)),
              posY: Math.max(0, Math.min(72, yPct)),
            }
          : n
      )
    );
  };

  const onPointerUpNote = async () => {
    if (!draggingId) return;
    const target = notes.find((n) => n.id === draggingId);
    setDraggingId(null);
    if (!target) return;
    await fetch(`/api/board/${target.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ posX: target.posX, posY: target.posY }),
    }).catch(() => {});
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="font-mono-code text-[11px] uppercase tracking-widest text-[#E52E2D]">
            {language === "tr" ? "EVİN İLAN PANOSU" : "HOUSE BULLETIN BOARD"}
          </div>
          <h2 className="font-serif-editorial text-3xl sm:text-4xl text-[#ECE9E1] mt-0.5">
            {language === "tr"
              ? "Buzdolabı üstü notlar"
              : "Notes pinned before the night"}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          {bonusToast && (
            <span className="font-mono-code text-xs text-emerald-300">
              {bonusToast}
            </span>
          )}
          {session ? (
            <button
              type="button"
              onClick={() => setComposing((v) => !v)}
              className="btn-chrome text-xs py-2 px-4"
            >
              <Plus className="w-3.5 h-3.5" />
              {composing
                ? language === "tr"
                  ? "Vazgeç"
                  : "Close"
                : language === "tr"
                ? "Not yapıştır"
                : "Pin a note"}
            </button>
          ) : (
            <Link href="/login?next=/" className="btn-ghost text-xs py-2 px-4">
              {language === "tr" ? "Not bırakmak için gir" : "Sign in to pin"}
            </Link>
          )}
        </div>
      </div>

      {composing && session && (
        <form onSubmit={handlePinNote} className="club-card p-4 space-y-3">
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={160}
            rows={2}
            placeholder={
              language === "tr"
                ? "İddia at, malzeme iste, ya da geceye mesaj bırak (max 160 karakter)..."
                : "Leave a prediction, a reminder, or talk trash..."
            }
            className="input-club text-sm resize-none"
            required
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(["cream", "vermilion", "kraft", "ink"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-6 h-6 border cursor-pointer ${
                    c === "cream"
                      ? "bg-[#F2EFE9]"
                      : c === "vermilion"
                      ? "bg-[#E52E2D]"
                      : c === "kraft"
                      ? "bg-[#D8C7A6]"
                      : "bg-[#1C1C19]"
                  } ${color === c ? "ring-2 ring-[#ECE9E1]" : "border-white/20"}`}
                  aria-label={c}
                />
              ))}

              <select
                value={sticker}
                onChange={(e) => setSticker(e.target.value)}
                className="bg-[#0E0E0D] border border-[#ECE9E1]/20 px-2 py-1 text-[11px] font-mono-code text-[#ECE9E1]"
              >
                {STICKERS.map((s) => (
                  <option key={s || "none"} value={s}>
                    {s || "Damgasız"}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={posting}
              className="btn-neon text-xs py-2 px-4"
            >
              {posting ? "..." : language === "tr" ? "Panoya as" : "Pin it"}
            </button>
          </div>
        </form>
      )}

      {/* Desktop Interactive Cork/Matte Board */}
      <div
        ref={boardRef}
        className="hidden md:block relative h-[430px] border border-[#ECE9E1]/20 bg-[#121210] overflow-hidden"
        style={{
          backgroundImage:
            "radial-gradient(rgba(236,233,225,0.08) 1px, transparent 1px)",
          backgroundSize: "18px 18px",
        }}
      >
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="spinner" />
          </div>
        ) : notes.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-[#9A968C]">
            Pano boş — ilk notu sen as.
          </div>
        ) : (
          notes.slice(0, 18).map((note, idx, arr) => {
            const draggable = canDrag(note);
            const isRecent = idx < 2;
            const zBase = 10 + (arr.length - idx);
            const fadeOpacity = Math.max(0.56, 1 - idx * 0.045);
            return (
              <div
                key={note.id}
                onPointerDown={(e) => onPointerDownNote(e, note)}
                onPointerMove={onPointerMoveNote}
                onPointerUp={onPointerUpNote}
                style={{
                  left: `${note.posX}%`,
                  top: `${note.posY}%`,
                  transform: `rotate(${note.rotation}deg)${isRecent ? " scale(1.03)" : ""}`,
                  zIndex: draggingId === note.id ? 50 : zBase,
                  opacity: draggingId === note.id ? 1 : fadeOpacity,
                }}
                className={`absolute w-56 p-3.5 shadow-xl select-none transition-all hover:opacity-100 hover:z-40 ${
                  NOTE_STYLES[note.color] || NOTE_STYLES.cream
                } ${isRecent ? "ring-1 ring-[#FACC15]/75 shadow-2xl" : ""} ${
                  draggable ? "cursor-grab active:cursor-grabbing" : ""
                } ${draggingId === note.id ? "shadow-2xl scale-[1.05]" : ""}`}
              >
                {/* Pin tack */}
                <div className="w-2.5 h-2.5 rounded-full bg-[#E52E2D] border border-black/40 mx-auto -mt-5 mb-2 shadow" />

                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-1">
                    {isRecent && (
                      <span className="font-mono-code text-[8px] font-bold uppercase px-1.5 py-0.5 bg-[#E52E2D] text-white">
                        YENİ
                      </span>
                    )}
                    {note.sticker && (
                      <span className="font-mono-code text-[9px] font-bold uppercase px-1.5 py-0.5 border border-current opacity-85">
                        {note.sticker}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {draggable && (
                      <>
                        <GripVertical className="w-3 h-3 opacity-50" />
                        <button
                          type="button"
                          onClick={() => handleDelete(note.id)}
                          className="opacity-60 hover:opacity-100 cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <p className="text-xs leading-relaxed font-medium">
                  {note.content}
                </p>

                <div className="mt-2.5 pt-1.5 border-t border-current/15 font-mono-code text-[10px] opacity-75">
                  — {note.author.name}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Mobile Clean Grid Fallback */}
      <div className="grid sm:grid-cols-2 gap-3 md:hidden">
        {notes.slice(0, 14).map((note, idx) => (
          <div
            key={note.id}
            style={{ opacity: Math.max(0.62, 1 - idx * 0.04) }}
            className={`p-4 ${NOTE_STYLES[note.color] || NOTE_STYLES.cream} ${
              idx < 2 ? "ring-1 ring-[#FACC15]/70" : ""
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1">
                {idx < 2 && (
                  <span className="font-mono-code text-[8px] font-bold uppercase px-1.5 py-0.5 bg-[#E52E2D] text-white">
                    YENİ
                  </span>
                )}
                {note.sticker && (
                  <span className="font-mono-code text-[9px] font-bold uppercase px-1.5 py-0.5 border border-current">
                    {note.sticker}
                  </span>
                )}
              </div>
              {canDrag(note) && (
                <button
                  type="button"
                  onClick={() => handleDelete(note.id)}
                  className="opacity-70 hover:opacity-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <p className="text-xs leading-relaxed font-medium">{note.content}</p>
            <div className="mt-2 font-mono-code text-[10px] opacity-75">
              — {note.author.name}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
