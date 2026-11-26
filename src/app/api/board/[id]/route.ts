import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const note = await prisma.boardNote.findUnique({ where: { id } });
    if (!note) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (note.authorId !== session.user.id && !session.user.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (typeof body.posX === "number")
      data.posX = Math.max(0, Math.min(78, body.posX));
    if (typeof body.posY === "number")
      data.posY = Math.max(0, Math.min(76, body.posY));
    if (typeof body.rotation === "number") data.rotation = body.rotation;

    const updated = await prisma.boardNote.update({
      where: { id },
      data,
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH board note error:", error);
    return NextResponse.json(
      { error: "Not güncellenemedi" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const note = await prisma.boardNote.findUnique({ where: { id } });
    if (!note) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (note.authorId !== session.user.id && !session.user.isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.boardNote.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE board note error:", error);
    return NextResponse.json(
      { error: "Not silinemedi" },
      { status: 500 }
    );
  }
}
