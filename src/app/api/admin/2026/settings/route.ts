import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { createNotification } from "@/lib/notifications";
import { logAction } from "@/lib/serverLogger";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const current = await getOrCreateEditionSettings();

    const data: Record<string, unknown> = {};
    if (body.eventTitle !== undefined) data.eventTitle = String(body.eventTitle).trim();
    if (body.eventDate !== undefined) data.eventDate = String(body.eventDate).trim();
    if (body.venueTitle !== undefined) data.venueTitle = String(body.venueTitle).trim();
    if (body.venueAddress !== undefined)
      data.venueAddress = body.venueAddress ? String(body.venueAddress).trim() : null;
    if (body.venueTeaser !== undefined)
      data.venueTeaser = body.venueTeaser ? String(body.venueTeaser).trim() : null;

    if (body.baseExpensePrice !== undefined)
      data.baseExpensePrice = Number(body.baseExpensePrice) || 0;
    if (body.baseExpensePricingMode !== undefined)
      data.baseExpensePricingMode = String(body.baseExpensePricingMode).toUpperCase();
    if (body.baseExpenseTotalPool !== undefined)
      data.baseExpenseTotalPool = Number(body.baseExpenseTotalPool) || 0;

    if (body.housePricingMode !== undefined)
      data.housePricingMode = String(body.housePricingMode).toUpperCase();
    if (body.houseFixedPrice !== undefined)
      data.houseFixedPrice = Number(body.houseFixedPrice) || 0;
    if (body.houseTotalPool !== undefined)
      data.houseTotalPool = Number(body.houseTotalPool) || 0;
    if (body.stayTiers !== undefined)
      data.stayTiersJson = JSON.stringify(body.stayTiers);

    if (body.paymentIban !== undefined)
      data.paymentIban = body.paymentIban ? String(body.paymentIban).trim() : null;
    if (body.paymentRecipient !== undefined)
      data.paymentRecipient = body.paymentRecipient
        ? String(body.paymentRecipient).trim()
        : null;
    if (body.paymentNote !== undefined)
      data.paymentNote = body.paymentNote ? String(body.paymentNote).trim() : null;

    if (body.partyNightMode !== undefined)
      data.partyNightMode = Boolean(body.partyNightMode);
    if (body.liveAnnouncement !== undefined)
      data.liveAnnouncement = body.liveAnnouncement
        ? String(body.liveAnnouncement).trim()
        : null;
    if (body.triggerFireworks === true)
      data.fireworksTriggeredAt = new Date();
    if (body.awardsVotingEnabled !== undefined)
      data.awardsVotingEnabled = Boolean(body.awardsVotingEnabled);
    if (body.secretSantaBudget !== undefined)
      data.secretSantaBudget = String(body.secretSantaBudget).trim();
    if (body.gamesPrizeTitle !== undefined)
      data.gamesPrizeTitle = String(body.gamesPrizeTitle).trim();
    if (body.gamesPrizeDescription !== undefined)
      data.gamesPrizeDescription = body.gamesPrizeDescription
        ? String(body.gamesPrizeDescription).trim()
        : null;
    if (body.missionsLiveMode !== undefined)
      data.missionsLiveMode = Boolean(body.missionsLiveMode);

    const updated = await prisma.edition2026Settings.update({
      where: { id: current.id },
      data,
    });

    if (
      body.notifyGuests &&
      updated.liveAnnouncement &&
      updated.liveAnnouncement.trim()
    ) {
      const users = await prisma.user.findMany({
        where: ACTIVE_2026_USER_WHERE,
        select: { id: true },
      });
      for (const u of users) {
        await createNotification({
          recipientId: u.id,
          actorId: session.user.id,
          type: "ANNOUNCEMENT",
          title: "KIKI // 2026 Live Announcement ⚡",
          body: updated.liveAnnouncement,
          linkUrl: "/dashboard",
        });
      }
    }

    await logAction(
      session.user.id,
      "ADMIN_UPDATE_2026_SETTINGS",
      "Updated 2026 edition settings",
      { keys: Object.keys(data) }
    ).catch(() => {});

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT admin 2026 settings error:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
