import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  createNotification,
  extractMentionedUsers,
} from "@/lib/notifications";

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
    const { content, parentId } = await request.json();
    const cleanContent = String(content || "").trim();

    if (!cleanContent) {
      return NextResponse.json(
        { error: "Comment cannot be empty" },
        { status: 400 }
      );
    }

    const post = await prisma.socialPost.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true },
    });

    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    let parentAuthorId: string | null = null;
    if (parentId) {
      const parent = await prisma.socialComment.findUnique({
        where: { id: parentId },
        select: { id: true, authorId: true },
      });
      if (parent) {
        parentAuthorId = parent.authorId;
      }
    }

    const comment = await prisma.socialComment.create({
      data: {
        postId,
        authorId: session.user.id,
        parentId: parentId || null,
        content: cleanContent,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
            isAdmin: true,
            edition2025Member: true,
            ticket: { select: { id: true } },
          },
        },
      },
    });

    // Notify post author
    await createNotification({
      recipientId: post.authorId,
      actorId: session.user.id,
      type: "COMMENT",
      title: `${session.user.name} commented on your post`,
      body: cleanContent,
      linkUrl: `/social?post=${postId}`,
    });

    // Notify parent comment author if replying
    if (parentAuthorId && parentAuthorId !== post.authorId) {
      await createNotification({
        recipientId: parentAuthorId,
        actorId: session.user.id,
        type: "REPLY",
        title: `${session.user.name} replied to your comment`,
        body: cleanContent,
        linkUrl: `/social?post=${postId}`,
      });
    }

    // Notify @mentioned users
    const mentioned = await extractMentionedUsers(cleanContent);
    for (const u of mentioned) {
      await createNotification({
        recipientId: u.id,
        actorId: session.user.id,
        type: "MENTION",
        title: `${session.user.name} mentioned you in a reply`,
        body: cleanContent,
        linkUrl: `/social?post=${postId}`,
      });
    }

    return NextResponse.json(
      {
        id: comment.id,
        parentId: comment.parentId,
        content: comment.content,
        createdAt: comment.createdAt,
        author: {
          id: comment.author.id,
          name: comment.author.name,
          avatarUrl: comment.author.avatarUrl,
          isAdmin: comment.author.isAdmin,
          is2025Member:
            comment.author.edition2025Member || Boolean(comment.author.ticket),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST social comment error:", error);
    return NextResponse.json(
      { error: "Failed to add comment" },
      { status: 500 }
    );
  }
}
