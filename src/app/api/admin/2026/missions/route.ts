import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";
import { createNotification } from "@/lib/notifications";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const [settings, templates] = await Promise.all([
      getOrCreateEditionSettings(),
      prisma.missionTemplate.findMany({
        include: {
          createdBy: { select: { id: true, name: true } },
          _count: { select: { assignments: true } },
        },
        orderBy: [{ isApproved: "asc" }, { createdAt: "desc" }],
      }),
    ]);

    return NextResponse.json({
      missionsLiveMode: settings.missionsLiveMode,
      gamesPrizeTitle: settings.gamesPrizeTitle,
      gamesPrizeDescription: settings.gamesPrizeDescription,
      templates,
    });
  } catch (error) {
    console.error("GET admin missions error:", error);
    return NextResponse.json(
      { error: "Failed to load missions" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const body = await request.json();
    const settings = await getOrCreateEditionSettings();

    if (body.action === "toggle_live") {
      const nextLive = !settings.missionsLiveMode;
      const updated = await prisma.edition2026Settings.update({
        where: { id: settings.id },
        data: { missionsLiveMode: nextLive },
      });

      if (nextLive) {
        const users = await prisma.user.findMany({
          where: ACTIVE_2026_USER_WHERE,
          select: { id: true },
        });
        for (const u of users) {
          await createNotification({
            recipientId: u.id,
            actorId: session.user.id,
            type: "MISSION",
            title: "Gizli Gece Görevleri Başladı",
            body: "Yeni gizli görevlerin Oyunlar sekmesinde seni bekliyor. Kimseye çaktırma.",
            linkUrl: "/games",
          });
        }
      }

      return NextResponse.json({ missionsLiveMode: updated.missionsLiveMode });
    }

    if (body.action === "approve" && body.templateId) {
      const updateData: { isApproved: boolean; phase?: string } = {
        isApproved: true,
      };
      if (body.phase === "PREPARTY" || body.phase === "PARTY") {
        updateData.phase = body.phase;
      }
      const tpl = await prisma.missionTemplate.update({
        where: { id: String(body.templateId) },
        data: updateData,
      });
      return NextResponse.json(tpl);
    }

    if (body.action === "update" && body.templateId) {
      const updateData: Record<string, unknown> = {};
      if (body.title !== undefined) {
        updateData.title = String(body.title).trim().slice(0, 100);
      }
      if (body.description !== undefined) {
        updateData.description = String(body.description).trim().slice(0, 600);
      }
      if (body.phase === "PREPARTY" || body.phase === "PARTY") {
        updateData.phase = body.phase;
      }
      if (["EASY", "MEDIUM", "CHAOS"].includes(String(body.difficulty))) {
        updateData.difficulty = String(body.difficulty);
      }
      if (body.points !== undefined) {
        updateData.points = Math.max(20, Math.min(1000, Number(body.points) || 150));
      }
      if (body.needsTarget !== undefined) {
        updateData.needsTarget = Boolean(body.needsTarget);
      }
      if (body.isApproved !== undefined) {
        updateData.isApproved = Boolean(body.isApproved);
      }

      const tpl = await prisma.missionTemplate.update({
        where: { id: String(body.templateId) },
        data: updateData,
      });
      return NextResponse.json(tpl);
    }

    if (body.action === "delete" && body.templateId) {
      await prisma.missionTemplate.delete({
        where: { id: String(body.templateId) },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === "create") {
      const tpl = await prisma.missionTemplate.create({
        data: {
          title: String(body.title || "").trim(),
          description: String(body.description || "").trim(),
          difficulty: String(body.difficulty || "MEDIUM").toUpperCase(),
          points: Number(body.points) || 150,
          phase: String(body.phase || "PARTY").toUpperCase(),
          needsTarget: body.needsTarget !== false,
          isApproved: true,
          createdById: session.user.id,
        },
      });
      return NextResponse.json(tpl, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error) {
    console.error("POST admin missions error:", error);
    return NextResponse.json(
      { error: "Failed to update missions" },
      { status: 500 }
    );
  }
}
