import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { ACTIVE_GUEST_2026_WHERE } from "@/lib/activeUsers2026";
import { syncPartyMissionWave } from "@/lib/missionWaveServer";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const action = String(body.action || "");

    // 1. COMPLETE MISSION
    if (action === "complete") {
      const assignmentId = String(body.assignmentId || "");
      const proofNote = body.proofNote
        ? String(body.proofNote).trim().slice(0, 200)
        : null;

      const assignment = await prisma.missionAssignment.findUnique({
        where: { id: assignmentId },
        include: { template: true },
      });

      if (!assignment || assignment.userId !== session.user.id) {
        return NextResponse.json({ error: "Görev bulunamadı" }, { status: 404 });
      }
      if (assignment.status !== "ACTIVE") {
        return NextResponse.json(
          { error: "Bu görev zaten kapanmış" },
          { status: 400 }
        );
      }

      const pts = assignment.template.points;
      await prisma.missionAssignment.update({
        where: { id: assignment.id },
        data: {
          status: "COMPLETED",
          proofNote,
          pointsAwarded: pts,
          completedAt: new Date(),
        },
      });

      const updatedUser = await prisma.user.update({
        where: { id: session.user.id },
        data: { kikiPoints: { increment: pts } },
        select: { kikiPoints: true },
      });

      // Royalty for guest who suggested this mission
      if (
        assignment.template.createdById &&
        assignment.template.createdById !== session.user.id
      ) {
        await prisma.user.update({
          where: { id: assignment.template.createdById },
          data: { kikiPoints: { increment: 50 } },
        });
        await createNotification({
          recipientId: assignment.template.createdById,
          actorId: session.user.id,
          type: "MISSION",
          title: "Önerdiğin görev tamamlandı (+50 KP)",
          body: `${session.user.name}, "${assignment.template.title}" görevini tamamladı.`,
          linkUrl: "/games",
        });
      }

      if (assignment.template.phase === "PARTY") {
        await syncPartyMissionWave(session.user.id);
      }

      return NextResponse.json({
        ok: true,
        pointsAdded: pts,
        myPoints: updatedUser.kikiPoints,
      });
    }

    // 2. SKIP MISSION (max 2 skips)
    if (action === "skip") {
      const assignmentId = String(body.assignmentId || "");
      const assignment = await prisma.missionAssignment.findUnique({
        where: { id: assignmentId },
        include: { template: true },
      });
      if (!assignment || assignment.userId !== session.user.id) {
        return NextResponse.json({ error: "Görev bulunamadı" }, { status: 404 });
      }
      if (assignment.status !== "ACTIVE") {
        return NextResponse.json({ error: "Aktif değil" }, { status: 400 });
      }

      const skipsSoFar = await prisma.missionAssignment.count({
        where: { userId: session.user.id, status: "SKIPPED" },
      });
      if (skipsSoFar >= 2 && !session.user.isAdmin) {
        return NextResponse.json(
          { error: "En fazla 2 görev pas geçebilirsin" },
          { status: 400 }
        );
      }

      await prisma.missionAssignment.update({
        where: { id: assignment.id },
        data: { status: "SKIPPED" },
      });

      const usedIds = (
        await prisma.missionAssignment.findMany({
          where: { userId: session.user.id },
          select: { templateId: true },
        })
      ).map((a) => a.templateId);

      const pool = await prisma.missionTemplate.findMany({
        where: {
          phase: assignment.template.phase,
          isApproved: true,
          id: { notIn: usedIds },
        },
      });

      if (assignment.template.phase === "PARTY") {
        await syncPartyMissionWave(session.user.id);
        return NextResponse.json({ ok: true });
      }

      if (pool.length > 0) {
        const picked = pool[Math.floor(Math.random() * pool.length)];
        const others = await prisma.user.findMany({
          where: {
            AND: [ACTIVE_GUEST_2026_WHERE, { id: { not: session.user.id } }],
          },
          select: { id: true },
        });
        const targetId =
          picked.needsTarget && others.length > 0
            ? others[Math.floor(Math.random() * others.length)].id
            : null;
        await prisma.missionAssignment.create({
          data: {
            userId: session.user.id,
            templateId: picked.id,
            targetUserId: targetId,
            status: "ACTIVE",
          },
        });
      }

      return NextResponse.json({ ok: true });
    }

    // 3. BUST SOMEONE DOING A SECRET MISSION
    if (action === "bust") {
      const suspectUserId = String(body.suspectUserId || "");
      if (!suspectUserId || suspectUserId === session.user.id) {
        return NextResponse.json(
          { error: "Geçerli bir kişi seç" },
          { status: 400 }
        );
      }

      // Prefer a PARTY mission targeting the caller, otherwise any active PARTY mission
      const suspectMissions = await prisma.missionAssignment.findMany({
        where: {
          userId: suspectUserId,
          status: "ACTIVE",
          template: { phase: "PARTY" },
        },
        include: { template: true, user: { select: { name: true, kikiPoints: true } } },
      });

      const targetMatch =
        suspectMissions.find((m) => m.targetUserId === session.user.id) ||
        suspectMissions[0];

      if (targetMatch) {
        await prisma.missionAssignment.update({
          where: { id: targetMatch.id },
          data: {
            status: "BUSTED",
            bustedById: session.user.id,
            pointsAwarded: -100,
          },
        });

        const newSuspectPts = Math.max(
          0,
          (targetMatch.user.kikiPoints ?? 1000) - 100
        );
        await prisma.user.update({
          where: { id: suspectUserId },
          data: { kikiPoints: newSuspectPts },
        });

        const me = await prisma.user.update({
          where: { id: session.user.id },
          data: { kikiPoints: { increment: 150 } },
          select: { kikiPoints: true },
        });

        await createNotification({
          recipientId: suspectUserId,
          actorId: session.user.id,
          type: "MISSION",
          title: "Yakalandın! (-100 KP)",
          body: `${session.user.name} senin "${targetMatch.template.title}" görevini fark etti.`,
          linkUrl: "/games",
        });

        await syncPartyMissionWave(session.user.id);

        return NextResponse.json({
          busted: true,
          message: `Tam isabet! ${targetMatch.user.name} "${targetMatch.template.title}" görevini yaparken yakalandı. +150 KP senin.`,
          myPoints: me.kikiPoints,
        });
      }

      // Wrong accusation penalty
      const currentMe = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { kikiPoints: true },
      });
      const penalized = Math.max(0, (currentMe?.kikiPoints ?? 1000) - 30);
      await prisma.user.update({
        where: { id: session.user.id },
        data: { kikiPoints: penalized },
      });

      return NextResponse.json({
        busted: false,
        message: "Yanlış ihbar! Şu an üstünde aktif gece görevi yokmuş (-30 KP).",
        myPoints: penalized,
      });
    }

    // 4. SUGGEST A NEW MISSION
    if (action === "suggest") {
      const title = String(body.title || "").trim().slice(0, 80);
      const description = String(body.description || "").trim().slice(0, 220);
      const difficulty = ["EASY", "MEDIUM", "CHAOS"].includes(body.difficulty)
        ? body.difficulty
        : "MEDIUM";
      const points =
        difficulty === "EASY" ? 120 : difficulty === "CHAOS" ? 260 : 180;
      const needsTarget = body.needsTarget !== false;

      if (!title || !description) {
        return NextResponse.json(
          { error: "Başlık ve açıklama gerekli" },
          { status: 400 }
        );
      }

      const tpl = await prisma.missionTemplate.create({
        data: {
          title,
          description,
          difficulty,
          points,
          phase: "PARTY",
          needsTarget,
          isApproved: Boolean(session.user.isAdmin),
          createdById: session.user.id,
        },
      });

      return NextResponse.json({ ok: true, template: tpl }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("POST mission action error:", error);
    return NextResponse.json(
      { error: "İşlem tamamlanamadı" },
      { status: 500 }
    );
  }
}
