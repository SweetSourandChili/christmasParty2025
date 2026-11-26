import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: marketId } = await params;
    const { content } = await request.json();
    const clean = String(content || "").trim().slice(0, 200);

    if (!clean) {
      return NextResponse.json({ error: "Boş yorum" }, { status: 400 });
    }

    const comment = await prisma.predictionComment.create({
      data: {
        marketId,
        authorId: session.user.id,
        content: clean,
      },
      include: {
        author: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return NextResponse.json(comment, { status: 201 });
  } catch (error) {
    console.error("POST prediction comment error:", error);
    return NextResponse.json(
      { error: "Yorum eklenemedi" },
      { status: 500 }
    );
  }
}
