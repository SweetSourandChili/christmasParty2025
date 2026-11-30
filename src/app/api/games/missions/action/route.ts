import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";
import { ACTIVE_GUEST_2026_WHERE } from "@/lib/activeUsers2026";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const action = String(body.action || "");

    // 0. OPT-IN DRAW FROM MISSION POOL
    if (action === "draw") {
      const settings = await getOrCreateEditionSettings();
      const activePhase = settings.missionsLiveMode ? "PARTY" : "PREPARTY";
      const maxActive = settings.missionsLiveMode ? 1 : 2;

      const myActive = await prisma.missionAssignment.findMany({
        where: {
          userId: session.user.id,
          status: "ACTIVE",
        },
        include: { template: { select: { phase: true } } },
      });

      const activeInPhase = myActive.filter(
        (a) => a.template.phase === activePhase
      );
      if (activeInPhase.length >= maxActive) {
        return NextResponse.json(
          {
            error: `Aynı anda en fazla ${maxActive} aktif görevin olabilir. Önce elindekini tamamla veya pas geç.`,
          },
          { status: 400 }
        );
      }

      const [approvedTemplates, myPastAssignments, otherGuests] =
        await Promise.all([
          prisma.missionTemplate.findMany({
            where: { phase: activePhase, isApproved: true },
          }),
          prisma.missionAssignment.findMany({
            where: { userId: session.user.id },
            select: { templateId: true, status: true },
          }),
          prisma.user.findMany({
            where: {
              AND: [ACTIVE_GUEST_2026_WHERE, { id: { not: session.user.id } }],
            },
            select: { id: true },
          }),
        ]);

      const activeTplIds = new Set(myActive.map((a) => a.templateId));
      const drawnTplIds = new Set(myPastAssignments.map((a) => a.templateId));
      const completedTplIds = new Set(
        myPastAssignments
          .filter((a) => a.status === "COMPLETED")
          .map((a) => a.templateId)
      );

      const unseenPool = approvedTemplates.filter(
        (t) => !drawnTplIds.has(t.id)
      );
      const skippedRetryPool = approvedTemplates.filter(
        (t) => !activeTplIds.has(t.id) && !completedTplIds.has(t.id)
      );
      const pool = unseenPool.length > 0 ? unseenPool : skippedRetryPool;

      if (pool.length === 0) {
        return NextResponse.json(
          {
            error:
              activePhase === "PREPARTY"
                ? "Şu anki tüm parti öncesi görevleri tamamladın! Parti gecesi görevleri 31 Aralık gecesi Gece Modu açılınca havuza gelecek."
                : "Şu an havuzdaki tüm gece görevlerini tamamladın — yeni görev eklendiğinde buradan çekebilirsin.",
          },
          { status: 400 }
        );
      }

      const picked = pool[Math.floor(Math.random() * pool.length)];
      const targetUserId =
        picked.needsTarget && otherGuests.length > 0
          ? otherGuests[Math.floor(Math.random() * otherGuests.length)].id
          : null;

      const created = await prisma.missionAssignment.create({
        data: {
          userId: session.user.id,
          templateId: picked.id,
          targetUserId,
          status: "ACTIVE",
        },
        include: {
          template: true,
          targetUser: { select: { id: true, name: true, avatarUrl: true } },
        },
      });

      return NextResponse.json({
        ok: true,
        assignment: created,
        message: `"${picked.title}" havuzdan sana atandı!`,
      });
    }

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

      return NextResponse.json({
        ok: true,
        pointsAdded: pts,
        myPoints: updatedUser.kikiPoints,
      });
    }

    // 2. SKIP MISSION (max 2 skips — returns to pool so user can opt-in draw again)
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

      return NextResponse.json({
        ok: true,
        message: "Görev pas geçildi — dilersen havuzdan yeni bir görev alabilirsin.",
      });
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
      const title = String(body.title || "").trim().slice(0, 100);
      const description = String(body.description || "").trim().slice(0, 600);
      const difficulty = ["EASY", "MEDIUM", "CHAOS"].includes(body.difficulty)
        ? body.difficulty
        : "MEDIUM";
      const points =
        difficulty === "EASY" ? 120 : difficulty === "CHAOS" ? 260 : 180;
      const phase = body.phase === "PREPARTY" ? "PREPARTY" : "PARTY";
      const needsTarget = Boolean(body.needsTarget);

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
          phase,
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
