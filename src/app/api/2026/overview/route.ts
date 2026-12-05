import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { parseStayTiers } from "@/lib/pricing2026";
import { getDisplayEnrolledCount } from "@/lib/guestCount";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";

export async function GET() {
  try {
    const [
      settings,
      events,
      enrolledCount,
      totalUsers,
      recentPhotos,
      enrolledGuests,
    ] = await Promise.all([
      getOrCreateEditionSettings(),
      prisma.event2026.findMany({
        where: { isActive: true },
        include: {
          registrations: {
            where: { joining: true },
            select: { userId: true },
          },
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.enrollment2026.count({
        where: { completed: true, user: ACTIVE_2026_USER_WHERE },
      }),
      prisma.user.count({ where: ACTIVE_2026_USER_WHERE }),
      prisma.socialPost.findMany({
        where: { imageUrl: { not: null } },
        take: 6,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          content: true,
          imageUrl: true,
          polaroidFrame: true,
          polaroidCaption: true,
          createdAt: true,
          author: {
            select: { id: true, name: true, avatarUrl: true },
          },
        },
      }),
      prisma.enrollment2026.findMany({
        where: {
          completed: true,
          user: { AND: [ACTIVE_2026_USER_WHERE, { isAdmin: false }] },
        },
        take: 10,
        orderBy: { updatedAt: "desc" },
        select: {
          user: {
            select: { id: true, name: true, avatarUrl: true },
          },
        },
      }),
    ]);

    const stayTiers = parseStayTiers(settings.stayTiersJson);

    return NextResponse.json({
      settings: {
        eventTitle: settings.eventTitle,
        eventDate: settings.eventDate,
        venueTitle: settings.venueTitle,
        venueTeaser: settings.venueTeaser,
        baseExpensePrice: settings.baseExpensePrice,
        baseExpensePricingMode: settings.baseExpensePricingMode,
        baseExpenseTotalPool: settings.baseExpenseTotalPool,
        housePricingMode: settings.housePricingMode,
        houseFixedPrice: settings.houseFixedPrice,
        houseTotalPool: settings.houseTotalPool,
        stayTiers,
        partyNightMode: settings.partyNightMode,
        liveAnnouncement: settings.liveAnnouncement,
        awardsVotingEnabled: settings.awardsVotingEnabled,
        secretSantaBudget: settings.secretSantaBudget,
        calledEventId: settings.calledEventId,
        calledEventTitle: settings.calledEventTitle,
        calledEventIcon: settings.calledEventIcon,
        calledEventNote: settings.calledEventNote,
        calledEventStartsAt: settings.calledEventStartsAt,
      },
      events: events.map((ev) => ({
        id: ev.id,
        title: ev.title,
        description: ev.description,
        category: ev.category,
        icon: ev.icon,
        coverImageUrl: ev.coverImageUrl,
        startTime: ev.startTime,
        endTime: ev.endTime,
        pricingMode: ev.pricingMode,
        price: ev.price,
        capacity: ev.capacity,
        isMandatory: ev.isMandatory,
        isFeatured: ev.isFeatured,
        joiningCount: ev.isMandatory
          ? getDisplayEnrolledCount(Math.max(ev.registrations.length, enrolledCount))
          : ev.registrations.length,
      })),
      enrolledCount: getDisplayEnrolledCount(enrolledCount),
      totalUsers,
      recentPhotos,
      attendeePreviews: enrolledGuests.map((g) => ({
        id: g.user.id,
        name: g.user.name,
        avatarUrl: g.user.avatarUrl,
      })),
    });
  } catch (error) {
    console.error("2026 overview error:", error);
    return NextResponse.json(
      { error: "Failed to load 2026 overview" },
      { status: 500 }
    );
  }
}
