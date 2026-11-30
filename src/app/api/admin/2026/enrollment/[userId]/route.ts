import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { logAction } from "@/lib/serverLogger";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { userId } = await params;
    const { ticketStatus, stayTierId } = await request.json();

    const validStatuses = [
      "NOT_ACTIVATED",
      "ENROLLED",
      "PAYMENT_PENDING",
      "ACTIVATED",
    ];
    if (ticketStatus && !validStatuses.includes(ticketStatus)) {
      return NextResponse.json(
        { error: "Invalid ticket status" },
        { status: 400 }
      );
    }

    const existing = await prisma.enrollment2026.findUnique({
      where: { userId },
    });

    let vipNumber = existing?.vipNumber || null;
    if (!vipNumber) {
      const highest = await prisma.enrollment2026.findFirst({
        where: { vipNumber: { not: null } },
        orderBy: { vipNumber: "desc" },
        select: { vipNumber: true },
      });
      vipNumber = (highest?.vipNumber || 0) + 1;
    }

    const updated = await prisma.enrollment2026.upsert({
      where: { userId },
      update: {
        ...(ticketStatus ? { ticketStatus } : {}),
        ...(stayTierId ? { stayTierId } : {}),
        ...(ticketStatus === "ACTIVATED"
          ? { paymentConfirmedAt: new Date(), completed: true }
          : {}),
        vipNumber,
      },
      create: {
        userId,
        ticketStatus: ticketStatus || "NOT_ACTIVATED",
        stayTierId: stayTierId || "overnight",
        completed: ticketStatus === "ACTIVATED",
        paymentConfirmedAt: ticketStatus === "ACTIVATED" ? new Date() : null,
        vipNumber,
      },
    });

    if (ticketStatus === "ACTIVATED") {
      await createNotification({
        recipientId: userId,
        actorId: session.user.id,
        type: "TICKET",
        title: "Katılım Kartın Onaylandı! 🏠⚡",
        body: `No. ${String(vipNumber).padStart(3, "0")} hazır — Ankara evinin açık adresi ve giriş QR kodun Katılımım ekranında açıldı.`,
        linkUrl: "/ticket",
      });
    }

    await logAction(
      session.user.id,
      "ADMIN_UPDATE_ENROLLMENT_2026",
      `Updated 2026 ticket status for user ${userId} to ${updated.ticketStatus}`
    ).catch(() => {});

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT admin enrollment error:", error);
    return NextResponse.json(
      { error: "Failed to update guest enrollment" },
      { status: 500 }
    );
  }
}
