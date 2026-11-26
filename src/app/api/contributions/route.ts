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

    const items = await prisma.contribution2026.findMany({
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(items);
  } catch (error) {
    console.error("GET contributions error:", error);
    return NextResponse.json(
      { error: "Failed to load contributions" },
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

    const { item, category, quantity } = await request.json();
    const cleanItem = String(item || "").trim();
    if (!cleanItem) {
      return NextResponse.json(
        { error: "Item description is required" },
        { status: 400 }
      );
    }

    const created = await prisma.contribution2026.create({
      data: {
        userId: session.user.id,
        item: cleanItem.slice(0, 160),
        category: String(category || "DRINKS").toUpperCase(),
        quantity: quantity ? String(quantity).trim().slice(0, 40) : null,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST contribution error:", error);
    return NextResponse.json(
      { error: "Failed to add contribution" },
      { status: 500 }
    );
  }
}
