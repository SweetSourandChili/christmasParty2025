import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { logAction } from "@/lib/serverLogger";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: eventId } = await params;
    const { joining } = await request.json();
    const wantJoin = Boolean(joining);

    const event = await prisma.event2026.findUnique({
      where: { id: eventId },
      include: {
        registrations: {
          where: { joining: true },
          select: { userId: true },
        },
      },
    });

    if (!event || !event.isActive) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    if (event.isMandatory && !wantJoin) {
      return NextResponse.json(
        { error: "This event is mandatory for all guests" },
        { status: 400 }
      );
    }

    if (wantJoin && event.capacity) {
      const alreadyJoining = event.registrations.some(
        (r) => r.userId === session.user.id
      );
      if (!alreadyJoining && event.registrations.length >= event.capacity) {
        return NextResponse.json(
          { error: "This event has reached full capacity" },
          { status: 400 }
        );
      }
    }

    const reg = await prisma.event2026Registration.upsert({
      where: {
        userId_eventId: {
          userId: session.user.id,
          eventId,
        },
      },
      update: { joining: wantJoin },
      create: {
        userId: session.user.id,
        eventId,
        joining: wantJoin,
      },
    });

    await logAction(
      session.user.id,
      "TOGGLE_EVENT_2026",
      `${wantJoin ? "Joined" : "Left"} ${event.title}`,
      { eventId, joining: wantJoin }
    ).catch(() => {});

    return NextResponse.json(reg);
  } catch (error) {
    console.error("Toggle 2026 event error:", error);
    return NextResponse.json(
      { error: "Failed to update event registration" },
      { status: 500 }
    );
  }
}
