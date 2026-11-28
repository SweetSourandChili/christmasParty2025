import * as webpush from "web-push";
import prisma from "@/lib/prisma";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";

export function getPublicVapidKey(): string {
  return (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "").trim();
}

export function isWebPushConfigured(): boolean {
  return Boolean(
    getPublicVapidKey() && (process.env.VAPID_PRIVATE_KEY || "").trim()
  );
}

let vapidInitialized = false;

function ensureVapidConfigured(): boolean {
  const pub = getPublicVapidKey();
  const priv = (process.env.VAPID_PRIVATE_KEY || "").trim();
  if (!pub || !priv) return false;
  if (!vapidInitialized) {
    const subject =
      (process.env.VAPID_SUBJECT || "").trim() ||
      "mailto:merhaba@kikichristmas.club";
    webpush.setVapidDetails(subject, pub, priv);
    vapidInitialized = true;
  }
  return true;
}

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

export async function sendWebPushToUsers(
  userIds: string[],
  payload: WebPushPayload
): Promise<{ sent: number; failed: number; cleaned: number }> {
  if (!ensureVapidConfigured() || userIds.length === 0) {
    return { sent: 0, failed: 0, cleaned: 0 };
  }

  const subs = await prisma.pushSubscription.findMany({
    where: { userId: { in: Array.from(new Set(userIds)) } },
  });

  if (subs.length === 0) {
    return { sent: 0, failed: 0, cleaned: 0 };
  }

  const jsonBody = JSON.stringify({
    title: payload.title.slice(0, 100),
    body: payload.body.slice(0, 200),
    url: payload.url || "/",
    tag: payload.tag || "kiki27",
  });

  const expiredIds: string[] = [];
  let sent = 0;
  let failed = 0;

  await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          jsonBody
        );
        sent += 1;
      } catch (err: unknown) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err !== null && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredIds.push(sub.id);
        }
      }
    })
  );

  if (expiredIds.length > 0) {
    await prisma.pushSubscription
      .deleteMany({ where: { id: { in: expiredIds } } })
      .catch(() => {});
  }

  return { sent, failed, cleaned: expiredIds.length };
}

export async function sendWebPushToAllActiveGuests(
  payload: WebPushPayload
): Promise<{ sent: number; failed: number; cleaned: number }> {
  const users = await prisma.user.findMany({
    where: ACTIVE_2026_USER_WHERE,
    select: { id: true },
  });
  return sendWebPushToUsers(
    users.map((u) => u.id),
    payload
  );
}
