import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { createNotification } from "@/lib/notifications";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const withUserId = searchParams.get("withUserId");

    if (withUserId) {
      await prisma.directMessage.updateMany({
        where: {
          senderId: withUserId,
          recipientId: session.user.id,
          read: false,
        },
        data: { read: true },
      });

      const messages = await prisma.directMessage.findMany({
        where: {
          OR: [
            { senderId: session.user.id, recipientId: withUserId },
            { senderId: withUserId, recipientId: session.user.id },
          ],
        },
        orderBy: { createdAt: "asc" },
        take: 100,
      });

      return NextResponse.json({ messages });
    }

    // List all conversation threads + unread count
    const allMessages = await prisma.directMessage.findMany({
      where: {
        OR: [
          { senderId: session.user.id },
          { recipientId: session.user.id },
        ],
      },
      include: {
        sender: { select: { id: true, name: true, avatarUrl: true } },
        recipient: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const threadsMap = new Map<
      string,
      {
        user: { id: string; name: string; avatarUrl: string | null };
        lastMessage: string;
        lastAt: Date;
        unreadCount: number;
      }
    >();

    let totalUnread = 0;

    for (const msg of allMessages) {
      const other =
        msg.senderId === session.user.id ? msg.recipient : msg.sender;
      const isUnread = msg.recipientId === session.user.id && !msg.read;
      if (isUnread) totalUnread += 1;

      const existing = threadsMap.get(other.id);
      if (!existing) {
        threadsMap.set(other.id, {
          user: other,
          lastMessage: msg.content,
          lastAt: msg.createdAt,
          unreadCount: isUnread ? 1 : 0,
        });
      } else if (isUnread) {
        existing.unreadCount += 1;
      }
    }

    return NextResponse.json({
      threads: Array.from(threadsMap.values()),
      totalUnread,
    });
  } catch (error) {
    console.error("GET messages error:", error);
    return NextResponse.json(
      { error: "Failed to load messages" },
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

    const { recipientId, content } = await request.json();
    const cleanContent = String(content || "").trim();

    if (!recipientId || !cleanContent) {
      return NextResponse.json(
        { error: "Recipient and message content are required" },
        { status: 400 }
      );
    }

    if (recipientId === session.user.id) {
      return NextResponse.json(
        { error: "You cannot message yourself" },
        { status: 400 }
      );
    }

    const message = await prisma.directMessage.create({
      data: {
        senderId: session.user.id,
        recipientId: String(recipientId),
        content: cleanContent.slice(0, 1000),
      },
    });

    await createNotification({
      recipientId: String(recipientId),
      actorId: session.user.id,
      type: "DM",
      title: `New message from ${session.user.name}`,
      body: cleanContent,
      linkUrl: `/messages?with=${session.user.id}`,
    });

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    console.error("POST message error:", error);
    return NextResponse.json(
      { error: "Failed to send message" },
      { status: 500 }
    );
  }
}
