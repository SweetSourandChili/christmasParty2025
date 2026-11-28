import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { formatDisplayPhone } from "@/lib/phone";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        phone: true,
        bio: true,
        instagram: true,
        isAdmin: true,
        edition2025Member: true,
        ticket: { select: { id: true } },
        enrollment2026: {
          select: { completed: true, stayTierId: true, vipNumber: true },
        },
        event2026Registrations: {
          where: { joining: true },
          include: {
            event: {
              select: { id: true, title: true, icon: true, category: true },
            },
          },
        },
        socialPosts: {
          orderBy: { createdAt: "desc" },
          take: 6,
          select: {
            id: true,
            content: true,
            imageUrl: true,
            polaroidFrame: true,
            createdAt: true,
          },
        },
        profileNotesReceived: {
          orderBy: { createdAt: "desc" },
          take: 25,
          select: {
            id: true,
            content: true,
            createdAt: true,
            author: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "Guest not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: user.id,
      name: user.name,
      avatarUrl: user.avatarUrl,
      phone: formatDisplayPhone(user.phone),
      bio: user.bio,
      instagram: user.instagram,
      isAdmin: user.isAdmin,
      is2025Member: user.edition2025Member || Boolean(user.ticket),
      enrollment: user.enrollment2026,
      joinedEvents: user.event2026Registrations.map((r) => r.event),
      recentPosts: user.socialPosts,
      profileNotes: user.profileNotesReceived,
    });
  } catch (error) {
    console.error("GET guest profile error:", error);
    return NextResponse.json(
      { error: "Failed to load guest profile" },
      { status: 500 }
    );
  }
}
