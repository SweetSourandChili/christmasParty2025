import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rides = await prisma.carpoolRide.findMany({
      include: {
        driver: { select: { id: true, name: true, avatarUrl: true } },
        passengers: {
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(rides);
  } catch (error) {
    console.error("GET carpool error:", error);
    return NextResponse.json(
      { error: "Failed to load carpool rides" },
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

    const { departureArea, departureTime, totalSeats, notes } =
      await request.json();

    if (!departureArea || !departureTime) {
      return NextResponse.json(
        { error: "Departure area and time are required" },
        { status: 400 }
      );
    }

    const ride = await prisma.carpoolRide.create({
      data: {
        driverId: session.user.id,
        departureArea: String(departureArea).trim(),
        departureTime: String(departureTime).trim(),
        totalSeats: Math.max(1, Math.min(8, Number(totalSeats) || 3)),
        notes: notes ? String(notes).trim() : null,
      },
      include: {
        driver: { select: { id: true, name: true, avatarUrl: true } },
        passengers: {
          include: {
            user: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
      },
    });

    return NextResponse.json(ride, { status: 201 });
  } catch (error) {
    console.error("POST carpool error:", error);
    return NextResponse.json(
      { error: "Failed to offer ride" },
      { status: 500 }
    );
  }
}
