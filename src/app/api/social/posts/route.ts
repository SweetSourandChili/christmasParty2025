import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  createNotification,
  extractMentionedUsers,
} from "@/lib/notifications";
import { logAction } from "@/lib/serverLogger";

const MAX_IMAGE_CHARS = 1_500_000;

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const tag = searchParams.get("tag");

    const whereClause: Record<string, unknown> = {};
    if (tag && tag !== "all") {
      if (tag === "photo") {
        whereClause.imageUrl = { not: null };
      } else {
        whereClause.tag = tag;
      }
    }

    const posts = await prisma.socialPost.findMany({
      where: whereClause,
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
        reactions: {
          include: {
            user: { select: { id: true, name: true } },
          },
        },
        comments: {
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
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      take: 60,
    });

    const formatted = posts.map((post) => {
      const reactionMap = new Map<
        string,
        { emoji: string; count: number; reactedByMe: boolean; users: string[] }
      >();

      for (const r of post.reactions) {
        const entry = reactionMap.get(r.emoji) || {
          emoji: r.emoji,
          count: 0,
          reactedByMe: false,
          users: [],
        };
        entry.count += 1;
        entry.users.push(r.user.name);
        if (r.userId === session.user.id) entry.reactedByMe = true;
        reactionMap.set(r.emoji, entry);
      }

      return {
        id: post.id,
        content: post.content,
        imageUrl: post.imageUrl,
        polaroidFrame: post.polaroidFrame,
        polaroidCaption: post.polaroidCaption,
        tag: post.tag,
        isPinned: post.isPinned,
        createdAt: post.createdAt,
        author: {
          id: post.author.id,
          name: post.author.name,
          avatarUrl: post.author.avatarUrl,
          isAdmin: post.author.isAdmin,
          is2025Member:
            post.author.edition2025Member || Boolean(post.author.ticket),
        },
        reactions: Array.from(reactionMap.values()),
        comments: post.comments.map((c) => ({
          id: c.id,
          parentId: c.parentId,
          content: c.content,
          createdAt: c.createdAt,
          author: {
            id: c.author.id,
            name: c.author.name,
            avatarUrl: c.author.avatarUrl,
            isAdmin: c.author.isAdmin,
            is2025Member:
              c.author.edition2025Member || Boolean(c.author.ticket),
          },
        })),
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("GET social posts error:", error);
    return NextResponse.json(
      { error: "Failed to fetch posts" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const content = String(body.content || "").trim();
    const imageUrl = body.imageUrl ? String(body.imageUrl) : null;
    const polaroidFrame = String(body.polaroidFrame || "none");
    const polaroidCaption = body.polaroidCaption
      ? String(body.polaroidCaption).trim().slice(0, 100)
      : null;
    const tag = String(body.tag || "general").toLowerCase();

    if (!content && !imageUrl) {
      return NextResponse.json(
        { error: "Post must include text or a photo" },
        { status: 400 }
      );
    }

    if (imageUrl && imageUrl.length > MAX_IMAGE_CHARS) {
      return NextResponse.json(
        { error: "Image is too large even after compression (max ~1MB)" },
        { status: 400 }
      );
    }

    if (tag === "announcement" && !session.user.isAdmin) {
      return NextResponse.json(
        { error: "Only admins can post announcements" },
        { status: 403 }
      );
    }

    const post = await prisma.socialPost.create({
      data: {
        authorId: session.user.id,
        content: content || " ",
        imageUrl,
        polaroidFrame,
        polaroidCaption,
        tag,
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

    // Notify @mentioned users
    if (content) {
      const mentioned = await extractMentionedUsers(content);
      for (const u of mentioned) {
        await createNotification({
          recipientId: u.id,
          actorId: session.user.id,
          type: "MENTION",
          title: `${session.user.name} mentioned you`,
          body: content,
          linkUrl: `/social?post=${post.id}`,
        });
      }
    }

    await logAction(
      session.user.id,
      "CREATE_SOCIAL_POST",
      `Posted on 2026 Party Wall (${tag})`,
      { postId: post.id, hasImage: Boolean(imageUrl) }
    ).catch(() => {});

    return NextResponse.json(
      {
        id: post.id,
        content: post.content,
        imageUrl: post.imageUrl,
        polaroidFrame: post.polaroidFrame,
        polaroidCaption: post.polaroidCaption,
        tag: post.tag,
        isPinned: post.isPinned,
        createdAt: post.createdAt,
        author: {
          id: post.author.id,
          name: post.author.name,
          avatarUrl: post.author.avatarUrl,
          isAdmin: post.author.isAdmin,
          is2025Member:
            post.author.edition2025Member || Boolean(post.author.ticket),
        },
        reactions: [],
        comments: [],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST social post error:", error);
    return NextResponse.json(
      { error: "Failed to publish post" },
      { status: 500 }
    );
  }
}
