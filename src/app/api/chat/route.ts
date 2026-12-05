import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { computeBreakdownForUser, getPricingContext } from "@/lib/edition2026";
import { getDisplayEnrolledCount } from "@/lib/guestCount";
import { parseStayTiers } from "@/lib/pricing2026";
import {
  checkAndConsumeChatLimit,
  isGeminiInCooldown,
  markGeminiQuotaCooldown,
} from "@/lib/chatRateLimit";
import { askKikiConcierge, ConciergeContext } from "@/lib/kikiConcierge";
import { THEMES_2026, ThemeId } from "@/lib/themes2026";

const VALID_THEME_IDS = new Set<string>(THEMES_2026.map((t) => t.id));
const VALID_ROUTES = new Set<string>([
  "/",
  "/enroll",
  "/dashboard",
  "/games",
  "/games?tab=casino",
  "/games?tab=predictions",
  "/fortune",
  "/lineup",
  "/lineup?tab=dj",
  "/social",
  "/playground",
  "/playground?tab=logistics",
  "/ticket",
  "/live-screen",
  "/messages",
  "/profile",
  "/2025",
  "/admin",
  "/login",
]);

function isSafeRoute(href: unknown): href is string {
  if (typeof href !== "string") return false;
  return VALID_ROUTES.has(href);
}

interface GeminiJsonResponse {
  reply?: string;
  action?: {
    type?: "none" | "open_theme_studio" | "set_theme" | "toggle_bg" | "navigate";
    themeId?: string;
    bgEnabled?: boolean;
    href?: string;
  };
  links?: Array<{ label?: string; href?: string }>;
  followUps?: string[];
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
    if (!rawMessage) {
      return NextResponse.json({ error: "Empty message" }, { status: 400 });
    }
    const message = rawMessage.slice(0, 400);
    const language: "tr" | "en" = body.language === "en" ? "en" : "tr";
    const currentThemeId: ThemeId = VALID_THEME_IDS.has(body.currentThemeId)
      ? body.currentThemeId
      : "obsidian";
    const lastIntent =
      typeof body.lastIntent === "string" ? body.lastIntent : null;
    const turnIndex = typeof body.turnIndex === "number" ? body.turnIndex : 0;

    const session = await getServerSession(authOptions);
    const pricingCtx = await getPricingContext();

    let enrolled: boolean | null = null;
    let totalAmount: number | null = null;
    let ticketStatus: string | null = null;
    let userKikiPoints: number | null = null;

    if (session?.user?.id) {
      const [userRecord, enrRecord, regs] = await Promise.all([
        prisma.user.findUnique({
          where: { id: session.user.id },
          select: { kikiPoints: true },
        }),
        prisma.enrollment2026.findUnique({
          where: { userId: session.user.id },
        }),
        prisma.event2026Registration.findMany({
          where: { userId: session.user.id, joining: true },
          select: { eventId: true },
        }),
      ]);

      userKikiPoints = userRecord?.kikiPoints ?? 1000;
      enrolled = Boolean(enrRecord?.completed);
      ticketStatus = enrRecord?.ticketStatus ?? "NOT_ACTIVATED";

      if (enrRecord) {
        const tiers = parseStayTiers(pricingCtx.settings.stayTiersJson);
        const breakdown = computeBreakdownForUser({
          settings: pricingCtx.settings,
          eventInputs: pricingCtx.eventInputs,
          selectedEventIds: regs.map((r) => r.eventId),
          stayTierId: enrRecord.stayTierId || tiers[0]?.id || "overnight",
          totalEnrolledCount: pricingCtx.totalEnrolledCount,
          tierCounts: pricingCtx.tierCounts,
        });
        totalAmount = breakdown.totalAmount;
      }
    }

    const displayEnrolled = getDisplayEnrolledCount(
      pricingCtx.totalEnrolledCount
    );
    const activeEventTitles = pricingCtx.events
      .filter((e) => e.isActive)
      .map((e) => e.title);

    const localCtx: ConciergeContext = {
      language,
      isAuthenticated: Boolean(session?.user?.id),
      isAdmin: Boolean(session?.user?.isAdmin),
      enrolled,
      totalAmount,
      ticketStatus,
      enrolledCount: displayEnrolled,
      eventTitles: activeEventTitles,
      gamesPrizeTitle: pricingCtx.settings.gamesPrizeTitle,
      currentThemeId,
      lastIntent,
      turnIndex,
    };

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || isGeminiInCooldown()) {
      const local = askKikiConcierge(message, localCtx);
      return NextResponse.json({
        reply: local.text,
        intentId: local.intentId,
        links: local.links,
        themeAction: local.themeAction ?? null,
        followUps: local.followUps,
        mode: "local",
      });
    }

    const forwardedFor = req.headers.get("x-forwarded-for") || "";
    const ip = forwardedFor.split(",")[0]?.trim() || "local";
    const clientKey = session?.user?.id ? `u:${session.user.id}` : `ip:${ip}`;
    const limit = checkAndConsumeChatLimit(clientKey);

    if (!limit.allowed) {
      const local = askKikiConcierge(message, localCtx);
      return NextResponse.json({
        reply: local.text,
        intentId: local.intentId,
        links: local.links,
        themeAction: local.themeAction ?? null,
        followUps: local.followUps,
        mode: "local",
      });
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
    const historyRows = Array.isArray(body.history)
      ? body.history
          .slice(-6)
          .filter(
            (h: unknown): h is { role: string; text: string } =>
              Boolean(h) &&
              typeof (h as { text?: unknown }).text === "string"
          )
          .map(
            (h: { role: string; text: string }) =>
              `${h.role === "user" ? "User" : "Assistant"}: ${h.text.slice(0, 220)}`
          )
          .join("\n")
      : "";

    const themeListStr = THEMES_2026.map(
      (t) => `${t.id} (${t.nameTr} — ${t.taglineTr})`
    ).join("; ");

    const systemPrompt = `You are "kiki ’27 rehber", the friendly, witty, concise Turkish/English guide for kiki ’27 (Dec 31, 2026 -> 2027 New Year's Eve friends' house gathering in Ankara — strictly a friend plan, NOT a commercial venue or ticket-selling event).
Respond in ${language === "tr" ? "Turkish" : "English"}. Keep replies warm, natural, sharp, and concise (2-4 short sentences max).
IMPORTANT RULE: NEVER write raw URL slash paths like "/games", "/enroll", "/ticket", "/live-screen", or "/fortune" inside the "reply" text. Always refer to pages by natural names (e.g., **Oyunlar**, **Canlı Masa**, **Katılım**, **Katılım Kartım**, **Yeni Yıl Mesajım**, **Canlı TV Ekranı**) and put the actual route ONLY inside the "links" array buttons!
Key facts:
- No stage performances, no ticket fee, and no house/market split shown on site — this is a pure friends' New Year's house invite in Gölbaşı, Ankara (1 km from Eymir East Gate). Only two completely optional activities have voluntary pool contributions if a guest chooses to join them: Yılbaşı Hediye Çekilişi (500 TRY) and KP Oyunları Büyük Ödül Havuzu (200 TRY). Guests can play all games with 0 TRY without joining the prize pool!
- Routes to use ONLY inside "links" / "action.href":
  /enroll -> Katılım (quick single-screen confirmation: profile + optional 500 TRY Gift Exchange & optional 200 TRY KP Prize Pool)
  /games -> Oyunlar (1000 KP start: Gizli Görevler pool draw, İddia Borsası dynamic odds, Canlı Masa Roulette/Blackjack/Çarkıfelek 50x). Leader at 03:00 wins the Grand Prize and Championship Trophy: "${pricingCtx.settings.gamesPrizeTitle}".
  /games?tab=casino -> Canlı Masa (TV-synced Roulette, Blackjack, Yılbaşı Çarkıfelek)
  /fortune -> 2027 Yeni Yıl Mesajım (sealed personal New Year fortune with 1-time cheeky reroll)
  /ticket -> Katılım Kartım (Festive QR pass card + stamps + IBAN + house address once confirmed)
  /lineup -> Program & DJ İstekleri (/lineup?tab=dj)
  /social -> Parti Duvarı (Polaroid photo uploads, comments, @mentions)
  / -> Ana Sayfa (Countdown + İlan Panosu +30 KP first note)
  /playground -> Etkinlik Masası (Secret Santa gift hints + live party draw info, Polls, Carpool & Bring logistics)
  /live-screen -> Salondaki Canlı TV Ekranı
  /2025 -> 2025 Arşivi. /profile -> Profil. /messages -> Mesajlar. ${session?.user?.isAdmin ? "/admin -> Admin Paneli." : ""}
- Live context right now:
  Public enrolled counter: ${displayEnrolled} people
  Active events: ${activeEventTitles.join(", ") || "TBA"}
  Current user: ${session?.user?.id ? `logged in, enrolled=${enrolled}, total=${totalAmount ?? "N/A"} TRY, ticketStatus=${ticketStatus}, balance=${userKikiPoints} KP, isAdmin=${Boolean(session.user.isAdmin)}` : "guest (not signed in)"}
  Current theme: ${currentThemeId}
- Available Theme IDs: ${themeListStr}
  Users can switch themes from the Palette button in the top-right Navbar or ask you directly.

Return STRICT JSON only:
{
  "reply": "string (markdown bold **text** allowed)",
  "action": {
    "type": "none" | "open_theme_studio" | "set_theme" | "toggle_bg" | "navigate",
    "themeId": "optional valid themeId if type=set_theme",
    "bgEnabled": true | false,
    "href": "optional internal route if type=navigate"
  },
  "links": [{ "label": "short CTA button label", "href": "valid internal route" }],
  "followUps": ["2-3 short follow-up prompt chips"]
}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    try {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }],
            },
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: historyRows
                      ? `Recent chat:\n${historyRows}\n\nLatest user message: ${message}`
                      : message,
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.55,
              maxOutputTokens: 320,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      clearTimeout(timeoutId);

      if (!geminiRes.ok) {
        if (geminiRes.status === 429) {
          markGeminiQuotaCooldown(60_000);
        }
        throw new Error(`Gemini status ${geminiRes.status}`);
      }

      const geminiPayload = await geminiRes.json();
      const rawText =
        geminiPayload?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const parsed = JSON.parse(rawText) as GeminiJsonResponse;

      if (!parsed.reply || typeof parsed.reply !== "string") {
        throw new Error("Missing reply in Gemini JSON");
      }

      let themeAction:
        | { type: "open_theme_studio" }
        | { type: "set_theme"; themeId: ThemeId }
        | { type: "toggle_bg"; enabled: boolean }
        | null = null;

      if (parsed.action?.type === "open_theme_studio") {
        themeAction = { type: "open_theme_studio" };
      } else if (
        parsed.action?.type === "set_theme" &&
        parsed.action.themeId &&
        VALID_THEME_IDS.has(parsed.action.themeId)
      ) {
        themeAction = {
          type: "set_theme",
          themeId: parsed.action.themeId as ThemeId,
        };
      } else if (parsed.action?.type === "toggle_bg") {
        themeAction = {
          type: "toggle_bg",
          enabled: Boolean(parsed.action.bgEnabled),
        };
      }

      const safeLinks = Array.isArray(parsed.links)
        ? parsed.links
            .filter(
              (l) =>
                typeof l?.label === "string" &&
                l.label.trim().length > 0 &&
                isSafeRoute(l.href)
            )
            .slice(0, 3)
            .map((l) => ({ label: l.label!.slice(0, 32), href: l.href! }))
        : [];

      if (
        parsed.action?.type === "navigate" &&
        isSafeRoute(parsed.action.href) &&
        !safeLinks.some((l) => l.href === parsed.action!.href)
      ) {
        safeLinks.unshift({
          label: language === "tr" ? "Sayfaya Git" : "Open Page",
          href: parsed.action.href,
        });
      }

      const safeFollowUps = Array.isArray(parsed.followUps)
        ? parsed.followUps
            .filter((f) => typeof f === "string" && f.trim().length > 0)
            .slice(0, 3)
        : undefined;

      return NextResponse.json({
        reply: parsed.reply.trim(),
        intentId: "gemini",
        links: safeLinks,
        themeAction,
        followUps: safeFollowUps,
        mode: "gemini",
      });
    } catch {
      clearTimeout(timeoutId);
      const local = askKikiConcierge(message, localCtx);
      return NextResponse.json({
        reply: local.text,
        intentId: local.intentId,
        links: local.links,
        themeAction: local.themeAction ?? null,
        followUps: local.followUps,
        mode: "local",
      });
    }
  } catch (error) {
    console.error("Chat route error:", error);
    return NextResponse.json(
      { error: "Failed to answer chat" },
      { status: 500 }
    );
  }
}
