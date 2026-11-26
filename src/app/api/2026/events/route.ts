import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { logAction } from "@/lib/serverLogger";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("all") === "true";

    const session = includeInactive ? await getServerSession(authOptions) : null;
    const canSeeAll = includeInactive && session?.user?.isAdmin;

    const [events, enrolledCount] = await Promise.all([
      prisma.event2026.findMany({
        where: canSeeAll ? {} : { isActive: true },
        include: {
          registrations: {
            where: { joining: true },
            include: {
              user: {
                select: { id: true, name: true, avatarUrl: true },
              },
            },
          },
        },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
      prisma.enrollment2026.count({ where: { completed: true } }),
    ]);

    return NextResponse.json(
      events.map((ev) => ({
        ...ev,
        joiningCount: ev.isMandatory
          ? Math.max(ev.registrations.length, enrolledCount)
          : ev.registrations.length,
      }))
    );
  } catch (error) {
    console.error("GET 2026 events error:", error);
    return NextResponse.json(
      { error: "Failed to fetch events" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const title = String(body.title || "").trim();
    if (!title) {
      return NextResponse.json(
        { error: "Event title is required" },
        { status: 400 }
      );
    }

    const event = await prisma.event2026.create({
      data: {
        title,
        description: body.description ? String(body.description).trim() : null,
        category: String(body.category || "OTHER").toUpperCase(),
        icon: String(body.icon || "⚡").trim() || "⚡",
        coverImageUrl: body.coverImageUrl || null,
        startTime: body.startTime ? String(body.startTime).trim() : null,
        endTime: body.endTime ? String(body.endTime).trim() : null,
        sortOrder: Number(body.sortOrder) || 0,
        pricingMode: String(body.pricingMode || "FIXED").toUpperCase(),
        price: Number(body.price) || 0,
        capacity:
          body.capacity !== undefined && body.capacity !== null && body.capacity !== ""
            ? Number(body.capacity)
            : null,
        isMandatory: Boolean(body.isMandatory),
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : true,
        isFeatured: Boolean(body.isFeatured),
      },
    });

    await logAction(
      session.user.id,
      "ADMIN_CREATE_EVENT_2026",
      `Created 2026 event: ${title}`,
      { eventId: event.id, category: event.category }
    ).catch(() => {});

    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    console.error("POST 2026 event error:", error);
    return NextResponse.json(
      { error: "Failed to create event" },
      { status: 500 }
    );
  }
}
