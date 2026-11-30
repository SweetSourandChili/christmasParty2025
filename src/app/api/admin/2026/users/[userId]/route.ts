import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { logAction } from "@/lib/serverLogger";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ userId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { userId } = await context.params;
    const body = await request.json().catch(() => ({}));
    const action = body?.action;

    if (action !== "deactivate" && action !== "reactivate") {
      return NextResponse.json(
        { error: "action must be 'deactivate' or 'reactivate'" },
        { status: 400 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, isAdmin: true },
    });

    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (action === "deactivate" && target.isAdmin) {
      return NextResponse.json(
        { error: "Admin accounts cannot be deactivated" },
        { status: 400 }
      );
    }

    const isDeactivated = action === "deactivate";

    await prisma.user.update({
      where: { id: userId },
      data: { isDeactivated },
    });

    await logAction(
      session.user.id,
      isDeactivated ? "ADMIN_DEACTIVATE_USER" : "ADMIN_REACTIVATE_USER",
      `${isDeactivated ? "Deactivated" : "Reactivated"} user ${target.name} (${target.email})`,
      { targetUserId: userId }
    ).catch(() => {});

    return NextResponse.json({ ok: true, userId, isDeactivated });
  } catch (error) {
    console.error("POST admin user status error:", error);
    return NextResponse.json(
      { error: "Failed to update account status" },
      { status: 500 }
    );
  }
}
