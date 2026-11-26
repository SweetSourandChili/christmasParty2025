import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

const ALLOWED_EMOJIS = ["🔥", "🥂", "⚡", "❤️", "💀"];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: postId } = await params;
    const { emoji } = await request.json();

    if (!ALLOWED_EMOJIS.includes(emoji)) {
      return NextResponse.json({ error: "Invalid reaction" }, { status: 400 });
    }

    const existing = await prisma.socialReaction.findUnique({
      where: {
        postId_userId_emoji: {
          postId,
          userId: session.user.id,
          emoji,
        },
      },
    });

    if (existing) {
      await prisma.socialReaction.delete({ where: { id: existing.id } });
      return NextResponse.json({ added: false });
    }

    await prisma.socialReaction.create({
      data: {
        postId,
        userId: session.user.id,
        emoji,
      },
    });

    const post = await prisma.socialPost.findUnique({
      where: { id: postId },
      select: { authorId: true, content: true },
    });

    if (post) {
      await createNotification({
        recipientId: post.authorId,
        actorId: session.user.id,
        type: "REACTION",
        title: `${session.user.name} reacted ${emoji} to your post`,
        body: post.content,
        linkUrl: `/social?post=${postId}`,
      });
    }

    return NextResponse.json({ added: true });
  } catch (error) {
    console.error("POST social react error:", error);
    return NextResponse.json(
      { error: "Failed to react" },
      { status: 500 }
    );
  }
}
