import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const notes = await prisma.boardNote.findMany({
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    return NextResponse.json(notes);
  } catch (error) {
    console.error("GET board notes error:", error);
    return NextResponse.json(
      { error: "İlan panosu yüklenemedi" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş yapmalısın" }, { status: 401 });
    }

    const body = await request.json();
    const content = String(body.content || "").trim().slice(0, 180);
    if (!content) {
      return NextResponse.json(
        { error: "Not içeriği boş olamaz" },
        { status: 400 }
      );
    }

    const allowedColors = ["cream", "vermilion", "ink", "kraft"];
    const color = allowedColors.includes(body.color) ? body.color : "cream";
    const sticker = body.sticker ? String(body.sticker).trim().slice(0, 16) : null;

    const existingCount = await prisma.boardNote.count({
      where: { authorId: session.user.id },
    });

    const posX =
      typeof body.posX === "number"
        ? Math.max(2, Math.min(72, body.posX))
        : Math.round(6 + Math.random() * 62);
    const posY =
      typeof body.posY === "number"
        ? Math.max(4, Math.min(70, body.posY))
        : Math.round(8 + Math.random() * 54);
    const rotation =
      typeof body.rotation === "number"
        ? body.rotation
        : Math.round((Math.random() * 7 - 3.5) * 10) / 10;

    const note = await prisma.boardNote.create({
      data: {
        authorId: session.user.id,
        content,
        color,
        sticker,
        posX,
        posY,
        rotation,
      },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    let bonusAwarded = 0;
    if (existingCount === 0) {
      await prisma.user.update({
        where: { id: session.user.id },
        data: { kikiPoints: { increment: 30 } },
      });
      bonusAwarded = 30;
    }

    return NextResponse.json({ note, bonusAwarded }, { status: 201 });
  } catch (error) {
    console.error("POST board note error:", error);
    return NextResponse.json(
      { error: "Not eklenemedi" },
      { status: 500 }
    );
  }
}
