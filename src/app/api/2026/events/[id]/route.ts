import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { logAction } from "@/lib/serverLogger";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();

    const data: Record<string, unknown> = {};
    if (body.title !== undefined) data.title = String(body.title).trim();
    if (body.description !== undefined)
      data.description = body.description ? String(body.description).trim() : null;
    if (body.category !== undefined)
      data.category = String(body.category).toUpperCase();
    if (body.icon !== undefined) data.icon = String(body.icon || "⚡").trim();
    if (body.coverImageUrl !== undefined)
      data.coverImageUrl = body.coverImageUrl || null;
    if (body.startTime !== undefined)
      data.startTime = body.startTime ? String(body.startTime).trim() : null;
    if (body.endTime !== undefined)
      data.endTime = body.endTime ? String(body.endTime).trim() : null;
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0;
    if (body.pricingMode !== undefined)
      data.pricingMode = String(body.pricingMode).toUpperCase();
    if (body.price !== undefined) data.price = Number(body.price) || 0;
    if (body.capacity !== undefined)
      data.capacity =
        body.capacity === null || body.capacity === ""
          ? null
          : Number(body.capacity);
    if (body.isMandatory !== undefined)
      data.isMandatory = Boolean(body.isMandatory);
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.isFeatured !== undefined)
      data.isFeatured = Boolean(body.isFeatured);

    const updated = await prisma.event2026.update({
      where: { id },
      data,
    });

    await logAction(
      session.user.id,
      "ADMIN_UPDATE_EVENT_2026",
      `Updated 2026 event: ${updated.title}`,
      { eventId: id }
    ).catch(() => {});

    return NextResponse.json(updated);
  } catch (error) {
    console.error("PUT 2026 event error:", error);
    return NextResponse.json(
      { error: "Failed to update event" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id } = await params;
    const deleted = await prisma.event2026.delete({ where: { id } });

    await logAction(
      session.user.id,
      "ADMIN_DELETE_EVENT_2026",
      `Deleted 2026 event: ${deleted.title}`,
      { eventId: id }
    ).catch(() => {});

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE 2026 event error:", error);
    return NextResponse.json(
      { error: "Failed to delete event" },
      { status: 500 }
    );
  }
}
