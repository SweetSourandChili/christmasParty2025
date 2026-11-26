import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { logAction } from "@/lib/serverLogger";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { parseStayTiers } from "@/lib/pricing2026";
import { formatDisplayPhone } from "@/lib/phone";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.isBodyguard && !session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Bodyguard or admin access required" },
        { status: 403 }
      );
    }

    const { ticketId } = await request.json();
    if (!ticketId) {
      return NextResponse.json(
        { error: "Ticket ID is required" },
        { status: 400 }
      );
    }

    // 1. Check 2026 Enrollment VIP Pass first
    const enrollment = await prisma.enrollment2026.findUnique({
      where: { id: ticketId },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            avatarUrl: true,
            event2026Registrations: {
              where: { joining: true },
              include: {
                event: {
                  select: { id: true, title: true, icon: true },
                },
              },
            },
          },
        },
      },
    });

    if (enrollment) {
      const settings = await getOrCreateEditionSettings();
      const tiers = parseStayTiers(settings.stayTiersJson);
      const tier = tiers.find((t) => t.id === enrollment.stayTierId) || tiers[0];

      const isActivated = enrollment.ticketStatus === "ACTIVATED";
      let checkedInAt = enrollment.checkedInAt;

      if (isActivated && !enrollment.checkedInAt) {
        const updated = await prisma.enrollment2026.update({
          where: { id: enrollment.id },
          data: {
            checkedInAt: new Date(),
            checkedInBy: session.user.name,
          },
        });
        checkedInAt = updated.checkedInAt;
      }

      await logAction(
        session.user.id,
        "VERIFY_TICKET_2026",
        `${isActivated ? "Verified" : "Denied"} 2026 VIP pass for ${enrollment.user.name}`,
        {
          enrollmentId: enrollment.id,
          status: enrollment.ticketStatus,
          guestUserId: enrollment.user.id,
        }
      ).catch(() => {});

      return NextResponse.json({
        valid: isActivated,
        is2026: true,
        isLegacy2025: false,
        ticket: {
          id: enrollment.id,
          status: enrollment.ticketStatus,
          vipNumber: enrollment.vipNumber,
          stayTierName: tier?.name || enrollment.stayTierId,
          checkedInAt,
          checkedInBy: enrollment.checkedInBy || session.user.name,
          joinedEvents: enrollment.user.event2026Registrations.map((r) => ({
            id: r.event.id,
            title: r.event.title,
            icon: r.event.icon,
          })),
          user: {
            id: enrollment.user.id,
            name: enrollment.user.name,
            phone: formatDisplayPhone(enrollment.user.phone),
            avatarUrl: enrollment.user.avatarUrl,
          },
        },
        message: isActivated
          ? "ENTRY GRANTED — 2026 VIP PASS ACTIVATED"
          : `ENTRY DENIED — Status is ${enrollment.ticketStatus}`,
      });
    }

    // 2. Fallback: Legacy 2025 Ticket check (flagged clearly as 2025 legacy)
    const legacyTicket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        user: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    if (!legacyTicket) {
      return NextResponse.json(
        {
          valid: false,
          error: "Ticket not found",
          status: "INVALID",
        },
        { status: 404 }
      );
    }

    await logAction(
      session.user.id,
      "VERIFY_LEGACY_2025_TICKET",
      `Scanned legacy 2025 ticket for ${legacyTicket.user.name}`,
      { ticketId: legacyTicket.id }
    ).catch(() => {});

    return NextResponse.json({
      valid: false,
      is2026: false,
      isLegacy2025: true,
      ticket: {
        id: legacyTicket.id,
        status: legacyTicket.status,
        user: {
          id: legacyTicket.user.id,
          name: legacyTicket.user.name,
          phone: formatDisplayPhone(legacyTicket.user.phone),
        },
      },
      message: "LEGACY 2025 TICKET — Guest must use their 2026 VIP Pass!",
    });
  } catch (error) {
    console.error("Verify ticket error:", error);
    return NextResponse.json(
      { error: "Failed to verify ticket" },
      { status: 500 }
    );
  }
}
