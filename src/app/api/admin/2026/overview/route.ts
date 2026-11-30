import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { computeBreakdownForUser, getPricingContext } from "@/lib/edition2026";
import { parseStayTiers } from "@/lib/pricing2026";
import { formatDisplayPhone } from "@/lib/phone";
import { getDisplayEnrolledCount } from "@/lib/guestCount";
import {
  ACTIVE_2026_USER_WHERE,
  DORMANT_2025_USER_WHERE,
  NOT_ARCHIVED_2025_WHERE,
} from "@/lib/activeUsers2026";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const [
      ctx,
      users,
      deactivatedUsers,
      dormant2025Count,
      santaCount,
      postsCount,
      songsCount,
    ] = await Promise.all([
      getPricingContext(),
      prisma.user.findMany({
        where: ACTIVE_2026_USER_WHERE,
        include: {
          ticket: { select: { id: true, status: true } },
          enrollment2026: true,
          event2026Registrations: {
            where: { joining: true },
            select: { eventId: true },
          },
          oauthAccounts: { select: { provider: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.findMany({
        where: { isDeactivated: true, ...NOT_ARCHIVED_2025_WHERE },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          createdAt: true,
        },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.user.count({ where: DORMANT_2025_USER_WHERE }),
      prisma.secretSantaParticipant.count({ where: { optedIn: true } }),
      prisma.socialPost.count(),
      prisma.songRequest.count(),
    ]);

    const stayTiers = parseStayTiers(ctx.settings.stayTiersJson);

    let totalExpectedRevenue = 0;
    let totalCollectedRevenue = 0;
    let enrolledGuestsCount = 0;
    let activatedCount = 0;
    let pendingCount = 0;

    const guestRows = users.map((u) => {
      const enr = u.enrollment2026;
      const selectedIds = u.event2026Registrations.map((r) => r.eventId);
      const stayTierId = enr?.stayTierId || stayTiers[0]?.id || "overnight";

      const breakdown = computeBreakdownForUser({
        settings: ctx.settings,
        eventInputs: ctx.eventInputs,
        selectedEventIds: selectedIds,
        stayTierId,
        totalEnrolledCount: Math.max(1, ctx.totalEnrolledCount),
        tierCounts: ctx.tierCounts,
      });

      if (enr?.completed) {
        enrolledGuestsCount += 1;
        totalExpectedRevenue += breakdown.totalAmount;
        if (enr.ticketStatus === "ACTIVATED") {
          activatedCount += 1;
          totalCollectedRevenue += breakdown.totalAmount;
        } else if (enr.ticketStatus === "PAYMENT_PENDING") {
          pendingCount += 1;
        }
      }

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: formatDisplayPhone(u.phone),
        avatarUrl: u.avatarUrl,
        isAdmin: u.isAdmin,
        isBodyguard: u.isBodyguard,
        is2025Member: u.edition2025Member || Boolean(u.ticket),
        providers: u.oauthAccounts.map((o) => o.provider),
        enrollment: enr,
        selectedEventIds: selectedIds,
        breakdown,
      };
    });

    const eventBreakdown = ctx.events.map((ev) => {
      const headcount = ev.isMandatory
        ? Math.max(ev.registrations.length, ctx.totalEnrolledCount)
        : ev.registrations.length;
      let projectedRevenue = 0;
      if (ev.pricingMode === "FIXED") projectedRevenue = ev.price * headcount;
      else if (ev.pricingMode === "SPLIT") projectedRevenue = ev.price;

      return {
        ...ev,
        joiningCount: headcount,
        projectedRevenue,
      };
    });

    return NextResponse.json({
      settings: {
        ...ctx.settings,
        stayTiers,
      },
      stats: {
        totalUsers: users.length,
        dormant2025Count,
        enrolledGuestsCount,
        displayEnrolledCount: getDisplayEnrolledCount(enrolledGuestsCount),
        activatedCount,
        pendingCount,
        totalExpectedRevenue,
        totalCollectedRevenue,
        eventsCount: ctx.events.length,
        santaCount,
        postsCount,
        songsCount,
      },
      events: eventBreakdown,
      guests: guestRows,
      deactivatedUsers: deactivatedUsers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: formatDisplayPhone(u.phone),
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    console.error("GET admin 2026 overview error:", error);
    return NextResponse.json(
      { error: "Failed to load 2026 admin overview" },
      { status: 500 }
    );
  }
}
