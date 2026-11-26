import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: rideId } = await params;

    const ride = await prisma.carpoolRide.findUnique({
      where: { id: rideId },
      include: { passengers: true },
    });

    if (!ride) {
      return NextResponse.json({ error: "Ride not found" }, { status: 404 });
    }

    if (ride.driverId === session.user.id) {
      return NextResponse.json(
        { error: "You are the driver of this ride" },
        { status: 400 }
      );
    }

    const existing = ride.passengers.find((p) => p.userId === session.user.id);
    if (existing) {
      await prisma.carpoolPassenger.delete({ where: { id: existing.id } });
      return NextResponse.json({ joined: false });
    }

    if (ride.passengers.length >= ride.totalSeats) {
      return NextResponse.json(
        { error: "No open seats left in this carpool" },
        { status: 400 }
      );
    }

    await prisma.carpoolPassenger.create({
      data: { rideId, userId: session.user.id },
    });

    return NextResponse.json({ joined: true });
  } catch (error) {
    console.error("POST carpool join error:", error);
    return NextResponse.json(
      { error: "Failed to toggle seat" },
      { status: 500 }
    );
  }
}
