import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { createNotification } from "@/lib/notifications";
import { logAction } from "@/lib/serverLogger";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const body = await request.json().catch(() => ({}));
    const settings = await getOrCreateEditionSettings();

    if (body.reset) {
      await prisma.secretSantaParticipant.updateMany({
        data: { assignedToId: null, revealedAt: null },
      });
      await prisma.edition2026Settings.update({
        where: { id: settings.id },
        data: { secretSantaDrawn: false },
      });
      return NextResponse.json({ reset: true });
    }

    const participants = await prisma.secretSantaParticipant.findMany({
      where: { optedIn: true },
      include: { user: { select: { id: true, name: true } } },
    });

    if (participants.length < 2) {
      return NextResponse.json(
        { error: "At least 2 opted-in participants are required for the draw" },
        { status: 400 }
      );
    }

    // Fisher-Yates shuffle into a single cyclic derangement (guaranteed no self-match!)
    const shuffled = [...participants];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    for (let i = 0; i < shuffled.length; i++) {
      const giver = shuffled[i];
      const receiver = shuffled[(i + 1) % shuffled.length];

      await prisma.secretSantaParticipant.update({
        where: { id: giver.id },
        data: {
          assignedToId: receiver.userId,
          revealedAt: null,
        },
      });

      await createNotification({
        recipientId: giver.userId,
        actorId: session.user.id,
        type: "SANTA",
        title: "Secret Santa Match Drawn! 🎁",
        body: "Your 2026 Secret Santa recipient is ready to unwrap in the Playground!",
        linkUrl: "/playground?tab=santa",
      });
    }

    await prisma.edition2026Settings.update({
      where: { id: settings.id },
      data: { secretSantaDrawn: true },
    });

    await logAction(
      session.user.id,
      "ADMIN_SECRET_SANTA_DRAW",
      `Executed Secret Santa draw for ${shuffled.length} participants`
    ).catch(() => {});

    return NextResponse.json({
      drawn: true,
      count: shuffled.length,
    });
  } catch (error) {
    console.error("Admin secret santa draw error:", error);
    return NextResponse.json(
      { error: "Failed to run Secret Santa draw" },
      { status: 500 }
    );
  }
}
