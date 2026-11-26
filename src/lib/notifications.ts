import prisma from "@/lib/prisma";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";

export async function createNotification({
  recipientId,
  actorId,
  type,
  title,
  body,
  linkUrl,
}: {
  recipientId: string;
  actorId?: string | null;
  type: "MENTION" | "COMMENT" | "REPLY" | "REACTION" | "DM" | "SANTA" | "TICKET" | "ANNOUNCEMENT" | "MISSION" | "PREDICTION";
  title: string;
  body: string;
  linkUrl?: string | null;
}) {
  if (actorId && actorId === recipientId) return null;
  try {
    return await prisma.notification.create({
      data: {
        recipientId,
        actorId: actorId || null,
        type,
        title,
        body: body.slice(0, 240),
        linkUrl: linkUrl || null,
      },
    });
  } catch (err) {
    console.error("Failed to create notification:", err);
    return null;
  }
}

export async function extractMentionedUsers(text: string) {
  const matches = text.match(/@([a-zA-Z0-9_çğıöşüÇĞİÖŞÜ.-]+)/g);
  if (!matches || matches.length === 0) return [];

  const tokens = Array.from(
    new Set(matches.map((m) => m.slice(1).toLowerCase()))
  );

  const users = await prisma.user.findMany({
    where: ACTIVE_2026_USER_WHERE,
    select: { id: true, name: true },
  });

  return users.filter((u) => {
    const lower = u.name.toLowerCase();
    const firstWord = lower.split(/\s+/)[0];
    const compact = lower.replace(/\s+/g, "");
    return tokens.some(
      (t) => t === lower || t === firstWord || t === compact
    );
  });
}
