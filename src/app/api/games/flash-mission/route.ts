import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";
import { createNotification } from "@/lib/notifications";
import { FlashMissionData } from "@/lib/flashMission";

function serializeFlashMission(
  m: {
    id: string;
    title: string;
    description: string;
    rewardPoints: number;
    maxWinners: number;
    startsAt: Date;
    endsAt: Date;
    isActive: boolean;
    claims: {
      id: string;
      userId: string;
      proofNote: string | null;
      pointsAwarded: number;
      createdAt: Date;
      user: { id: string; name: string; avatarUrl: string | null };
    }[];
  },
  currentUserId?: string
): FlashMissionData {
  return {
    id: m.id,
    title: m.title,
    description: m.description,
    rewardPoints: m.rewardPoints,
    maxWinners: m.maxWinners,
    startsAt: m.startsAt.toISOString(),
    endsAt: m.endsAt.toISOString(),
    isActive: m.isActive,
    claims: m.claims.map((c) => ({
      id: c.id,
      userId: c.userId,
      userName: c.user.name,
      avatarUrl: c.user.avatarUrl,
      proofNote: c.proofNote,
      pointsAwarded: c.pointsAwarded,
      createdAt: c.createdAt.toISOString(),
    })),
    claimedByMe: currentUserId
      ? m.claims.some((c) => c.userId === currentUserId)
      : false,
  };
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const now = new Date();
    const recentCutoff = new Date(now.getTime() - 2 * 60_000);

    const [activeRaw, recentRaw] = await Promise.all([
      prisma.flashMission.findFirst({
        where: {
          isActive: true,
          endsAt: { gt: recentCutoff },
        },
        include: {
          claims: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.flashMission.findMany({
        include: {
          claims: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    return NextResponse.json({
      activeMission: activeRaw
        ? serializeFlashMission(activeRaw, session?.user?.id)
        : null,
      recentMissions: recentRaw.map((m) =>
        serializeFlashMission(m, session?.user?.id)
      ),
    });
  } catch (error) {
    console.error("GET flash-mission error:", error);
    return NextResponse.json(
      { error: "Flaş görev yüklenemedi" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    }

    const body = await request.json();
    const action = String(body?.action || "");

    if (action === "launch") {
      if (!session.user.isAdmin) {
        return NextResponse.json(
          { error: "Sadece admin flaş görev başlatabilir" },
          { status: 403 }
        );
      }

      const title = String(body.title || "").trim().slice(0, 90);
      const description = String(body.description || "").trim().slice(0, 240);
      const durationMinutes = Math.max(
        1,
        Math.min(60, Math.floor(Number(body.durationMinutes) || 10))
      );
      const rewardPoints = Math.max(
        20,
        Math.min(1000, Math.floor(Number(body.rewardPoints) || 150))
      );
      const maxWinners = Math.max(
        1,
        Math.min(30, Math.floor(Number(body.maxWinners) || 3))
      );

      if (!title || !description) {
        return NextResponse.json(
          { error: "Başlık ve açıklama gerekli" },
          { status: 400 }
        );
      }

      await prisma.flashMission.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });

      const startsAt = new Date();
      const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);

      const created = await prisma.flashMission.create({
        data: {
          title,
          description,
          rewardPoints,
          maxWinners,
          startsAt,
          endsAt,
          isActive: true,
          createdById: session.user.id,
        },
        include: {
          claims: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      });

      const recipients = await prisma.user.findMany({
        where: ACTIVE_2026_USER_WHERE,
        select: { id: true },
      });

      await Promise.allSettled(
        recipients.map((u) =>
          createNotification({
            recipientId: u.id,
            actorId: session.user.id,
            type: "MISSION",
            title: `⚡ FLAŞ GÖREV BAŞLADI! (+${rewardPoints} KP)`,
            body: `${title} — ${description} (İlk ${maxWinners} kişi · ${durationMinutes} dk)`,
            linkUrl: "/games",
          })
        )
      );

      return NextResponse.json(
        { ok: true, activeMission: serializeFlashMission(created, session.user.id) },
        { status: 201 }
      );
    }

    if (action === "close") {
      if (!session.user.isAdmin) {
        return NextResponse.json({ error: "Admin yetkisi gerekli" }, { status: 403 });
      }
      await prisma.flashMission.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
      return NextResponse.json({ ok: true, activeMission: null });
    }

    if (action === "claim") {
      const missionId = String(body.missionId || "").trim();
      const proofNote = body.proofNote
        ? String(body.proofNote).trim().slice(0, 180)
        : null;

      const mission = await prisma.flashMission.findUnique({
        where: { id: missionId },
        include: {
          claims: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      });

      if (!mission || !mission.isActive) {
        return NextResponse.json(
          { error: "Aktif flaş görev bulunamadı" },
          { status: 404 }
        );
      }

      if (new Date() > mission.endsAt) {
        return NextResponse.json(
          { error: "Flaş görev süresi doldu!" },
          { status: 400 }
        );
      }

      if (mission.claims.some((c) => c.userId === session.user.id)) {
        return NextResponse.json(
          { error: "Bu flaş görevin ödülünü zaten aldın" },
          { status: 400 }
        );
      }

      if (mission.claims.length >= mission.maxWinners) {
        return NextResponse.json(
          { error: `Kontenjan doldu (${mission.maxWinners}/${mission.maxWinners} kişi kaptı)!` },
          { status: 409 }
        );
      }

      try {
        await prisma.flashMissionClaim.create({
          data: {
            missionId: mission.id,
            userId: session.user.id,
            proofNote,
            pointsAwarded: mission.rewardPoints,
          },
        });
      } catch {
        return NextResponse.json(
          { error: "Bu flaş göreve zaten katıldın" },
          { status: 400 }
        );
      }

      const updatedUser = await prisma.user.update({
        where: { id: session.user.id },
        data: { kikiPoints: { increment: mission.rewardPoints } },
        select: { kikiPoints: true },
      });

      const updatedMission = await prisma.flashMission.findUnique({
        where: { id: mission.id },
        include: {
          claims: {
            include: { user: { select: { id: true, name: true, avatarUrl: true } } },
            orderBy: { createdAt: "asc" },
          },
        },
      });

      return NextResponse.json({
        ok: true,
        pointsAdded: mission.rewardPoints,
        myPoints: updatedUser.kikiPoints,
        activeMission: updatedMission
          ? serializeFlashMission(updatedMission, session.user.id)
          : null,
      });
    }

    return NextResponse.json({ error: "Geçersiz işlem" }, { status: 400 });
  } catch (error) {
    console.error("POST flash-mission error:", error);
    return NextResponse.json(
      { error: "Flaş görev işlemi tamamlanamadı" },
      { status: 500 }
    );
  }
}
