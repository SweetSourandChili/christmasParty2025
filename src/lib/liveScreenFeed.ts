export interface WallMessageInput {
  id: string;
  content: string;
  tag?: string | null;
  isPinned?: boolean;
  hasPhoto?: boolean;
  authorName: string;
  createdAt: string;
}

export interface BoardNoteInput {
  id: string;
  content: string;
  color?: string;
  sticker?: string | null;
  authorName: string;
  createdAt?: string;
}

export interface LiveFeedMessage {
  id: string;
  source: "wall" | "board";
  content: string;
  authorName: string;
  createdAt: string;
  tag?: string | null;
  isPinned?: boolean;
  hasPhoto?: boolean;
  isUrgent: boolean;
  isRecent: boolean;
}

const URGENT_KEYWORDS = [
  "kırıldı",
  "kirildi",
  "döküldü",
  "dokuldu",
  "acil",
  "uyarı",
  "uyari",
  "dikkat",
  "yardım",
  "yardim",
  "peçete",
  "pecete",
  "süpürge",
  "supurge",
  "çağır",
  "cagir",
  "nerede",
  "kapı",
  "kapi",
  "buz",
  "bardak",
  "gel",
];

/**
 * Detects urgent party-night alerts, spills, or callouts from Wall/Board copy
 * or explicit announcement/live tags so they stand out on the TV Live Screen.
 */
export function isUrgentWallMessage(
  content: string,
  tag?: string | null
): boolean {
  const cleanTag = (tag || "").trim().toLowerCase();
  if (cleanTag === "announcement" || cleanTag === "live") {
    return true;
  }

  const lower = (content || "").toLocaleLowerCase("tr-TR").trim();
  if (!lower) return false;

  for (const kw of URGENT_KEYWORDS) {
    if (kw === "gel") {
      // Match standalone "gel", "gelin", "gelsin" without matching unrelated substrings like "eğlence"
      if (/(^|[^\p{L}])gel(in|sin|ir|di)?([^\p{L}]|$)/u.test(lower)) {
        return true;
      }
      continue;
    }
    if (lower.includes(kw)) {
      return true;
    }
  }

  return false;
}

/**
 * Merges Social Wall messages and Bulletin Board notes chronologically (newest first),
 * marking recent items (<= 10 min) and urgent house callouts.
 */
export function mergeLiveMessages(
  wallMessages: WallMessageInput[],
  boardNotes: BoardNoteInput[],
  nowMs: number = Date.now()
): LiveFeedMessage[] {
  const recentWindowMs = 10 * 60 * 1000;

  const parseTs = (iso?: string) => {
    if (!iso) return 0;
    const ms = Date.parse(iso);
    return Number.isFinite(ms) ? ms : 0;
  };

  const merged: LiveFeedMessage[] = [
    ...wallMessages
      .filter((m) => m.content && m.content.trim().length > 0)
      .map((m) => {
        const ts = parseTs(m.createdAt);
        return {
          id: `wall:${m.id}`,
          source: "wall" as const,
          content: m.content.trim(),
          authorName: m.authorName || "Misafir",
          createdAt: m.createdAt,
          tag: m.tag ?? null,
          isPinned: Boolean(m.isPinned),
          hasPhoto: Boolean(m.hasPhoto),
          isUrgent: isUrgentWallMessage(m.content, m.tag),
          isRecent: ts > 0 && nowMs - ts >= -60_000 && nowMs - ts <= recentWindowMs,
        };
      }),
    ...boardNotes
      .filter((n) => n.content && n.content.trim().length > 0)
      .map((n) => {
        const iso = n.createdAt || new Date(0).toISOString();
        const ts = parseTs(iso);
        return {
          id: `board:${n.id}`,
          source: "board" as const,
          content: n.content.trim(),
          authorName: n.authorName || "Misafir",
          createdAt: iso,
          tag: null,
          isPinned: false,
          hasPhoto: false,
          isUrgent: isUrgentWallMessage(n.content, null),
          isRecent: ts > 0 && nowMs - ts >= -60_000 && nowMs - ts <= recentWindowMs,
        };
      }),
  ];

  merged.sort((a, b) => parseTs(b.createdAt) - parseTs(a.createdAt));
  return merged;
}
