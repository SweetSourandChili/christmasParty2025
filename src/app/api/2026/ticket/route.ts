import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { computeBreakdownForUser, getPricingContext } from "@/lib/edition2026";
import { formatDisplayPhone } from "@/lib/phone";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [user, enrollment, regs, ctx, completedMissionsCount] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
          edition2025Member: true,
          kikiPoints: true,
          ticket: { select: { id: true } },
          secretSantaEntry: { select: { optedIn: true } },
        },
      }),
      prisma.enrollment2026.findUnique({
        where: { userId: session.user.id },
      }),
      prisma.event2026Registration.findMany({
        where: { userId: session.user.id, joining: true },
        select: { eventId: true },
      }),
      getPricingContext(),
      prisma.missionAssignment.count({
        where: { userId: session.user.id, status: "COMPLETED" },
      }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    let ensuredEnrollment = enrollment;
    if (!ensuredEnrollment) {
      ensuredEnrollment = await prisma.enrollment2026.create({
        data: {
          userId: session.user.id,
          completed: false,
          stayTierId: "overnight",
          ticketStatus: "NOT_ACTIVATED",
        },
      });
    }

    const breakdown = computeBreakdownForUser({
      settings: ctx.settings,
      eventInputs: ctx.eventInputs,
      selectedEventIds: regs.map((r) => r.eventId),
      stayTierId: ensuredEnrollment.stayTierId,
      totalEnrolledCount: Math.max(1, ctx.totalEnrolledCount),
      tierCounts: ctx.tierCounts,
    });

    return NextResponse.json({
      enrollment: ensuredEnrollment,
      user: {
        ...user,
        phone: formatDisplayPhone(user.phone),
        is2025Member: user.edition2025Member || Boolean(user.ticket),
        inSecretSanta: Boolean(user.secretSantaEntry?.optedIn),
        completedMissionsCount,
      },
      payment: {
        iban: ctx.settings.paymentIban,
        recipient: ctx.settings.paymentRecipient,
        note: ctx.settings.paymentNote,
        venueTitle: ctx.settings.venueTitle,
        venueAddress:
          ensuredEnrollment.completed ||
          ensuredEnrollment.ticketStatus === "ACTIVATED"
            ? ctx.settings.venueAddress
            : null,
        venueMapsUrl:
          ensuredEnrollment.completed ||
          ensuredEnrollment.ticketStatus === "ACTIVATED"
            ? ctx.settings.venueMapsUrl
            : null,
        eventTitle: ctx.settings.eventTitle,
        eventDate: ctx.settings.eventDate,
      },
      breakdown,
    });
  } catch (error) {
    console.error("GET 2026 ticket error:", error);
    return NextResponse.json(
      { error: "Failed to load VIP pass" },
      { status: 500 }
    );
  }
}
