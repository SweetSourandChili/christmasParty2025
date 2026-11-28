import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  getFortuneById,
  pickRandomFortune,
} from "@/lib/newYearFortunes";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        name: true,
        fortuneId: true,
        fortuneRerollUsed: true,
        fortuneAssignedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Kullanıcı bulunamadı" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      fortune: getFortuneById(user.fortuneId),
      rerollUsed: Boolean(user.fortuneRerollUsed),
      isAdmin: Boolean(session.user.isAdmin),
      assignedAt: user.fortuneAssignedAt?.toISOString() ?? null,
      userName: user.name,
    });
  } catch (error) {
    console.error("GET fortune error:", error);
    return NextResponse.json(
      { error: "Mesaj yüklenemedi" },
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

    const body = await request.json().catch(() => ({}));
    const reroll = Boolean(body?.reroll);

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        fortuneId: true,
        fortuneRerollUsed: true,
        fortuneAssignedAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Kullanıcı bulunamadı" },
        { status: 404 }
      );
    }

    const existing = getFortuneById(user.fortuneId);
    const isAdmin = Boolean(session.user.isAdmin);

    if (existing && !reroll) {
      return NextResponse.json({
        fortune: existing,
        rerollUsed: Boolean(user.fortuneRerollUsed),
        isAdmin,
        assignedAt: user.fortuneAssignedAt?.toISOString() ?? null,
        userName: user.name,
      });
    }

    if (reroll) {
      if (!existing) {
        return NextResponse.json(
          { error: "Önce ilk zarfını açmalısın!" },
          { status: 400 }
        );
      }
      if (user.fortuneRerollUsed && !isAdmin) {
        return NextResponse.json(
          {
            error:
              "Evrene itiraz hakkını zaten kullandın — kader mühürlendi!",
          },
          { status: 400 }
        );
      }
    }

    const others = await prisma.user.findMany({
      where: {
        fortuneId: { not: null },
        id: { not: user.id },
      },
      select: { fortuneId: true },
    });
    const usedIds = others
      .map((u) => u.fortuneId)
      .filter((id): id is string => Boolean(id));

    const picked = pickRandomFortune({
      excludeIds: existing ? [existing.id] : [],
      usedIds,
    });

    const assignedAt = new Date();
    const nextRerollUsed = isAdmin
      ? false
      : reroll
      ? true
      : Boolean(user.fortuneRerollUsed);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        fortuneId: picked.id,
        fortuneRerollUsed: nextRerollUsed,
        fortuneAssignedAt: assignedAt,
      },
    });

    return NextResponse.json({
      fortune: picked,
      rerollUsed: nextRerollUsed,
      isAdmin,
      assignedAt: assignedAt.toISOString(),
      userName: user.name,
    });
  } catch (error) {
    console.error("POST fortune error:", error);
    return NextResponse.json(
      { error: "Mesaj atanamadı" },
      { status: 500 }
    );
  }
}
