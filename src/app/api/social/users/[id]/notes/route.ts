import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: targetUserId } = await params;
    const body = await request.json();
    const content = String(body.content || "").trim().slice(0, 280);

    if (!content) {
      return NextResponse.json(
        { error: "Not içeriği boş olamaz" },
        { status: 400 }
      );
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, name: true },
    });
    if (!targetUser) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
    }

    const note = await prisma.profileNote.create({
      data: {
        targetUserId,
        authorId: session.user.id,
        content,
      },
      select: {
        id: true,
        content: true,
        createdAt: true,
        author: {
          select: { id: true, name: true, avatarUrl: true },
        },
      },
    });

    if (targetUserId !== session.user.id) {
      await createNotification({
        recipientId: targetUserId,
        actorId: session.user.id,
        type: "PROFILE_NOTE",
        title: `${session.user.name} profiline not bıraktı`,
        body: content,
        linkUrl: "/profile",
      }).catch(() => {});
    }

    return NextResponse.json({ note }, { status: 201 });
  } catch (error) {
    console.error("POST profile note error:", error);
    return NextResponse.json(
      { error: "Not eklenemedi" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: targetUserId } = await params;
    const { searchParams } = new URL(request.url);
    const noteId = searchParams.get("noteId");

    if (!noteId) {
      return NextResponse.json({ error: "noteId required" }, { status: 400 });
    }

    const note = await prisma.profileNote.findUnique({
      where: { id: noteId },
      select: { id: true, authorId: true, targetUserId: true },
    });

    if (!note || note.targetUserId !== targetUserId) {
      return NextResponse.json({ error: "Not bulunamadı" }, { status: 404 });
    }

    if (
      note.authorId !== session.user.id &&
      note.targetUserId !== session.user.id &&
      !session.user.isAdmin
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await prisma.profileNote.delete({ where: { id: noteId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE profile note error:", error);
    return NextResponse.json(
      { error: "Not silinemedi" },
      { status: 500 }
    );
  }
}
