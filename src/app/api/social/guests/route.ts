import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  ACTIVE_2026_USER_WHERE,
  ACTIVE_GUEST_2026_WHERE,
} from "@/lib/activeUsers2026";
import { formatDisplayPhone } from "@/lib/phone";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const includeAdmins = searchParams.get("includeAdmins") === "1";

    const users = await prisma.user.findMany({
      where: includeAdmins ? ACTIVE_2026_USER_WHERE : ACTIVE_GUEST_2026_WHERE,
      select: {
        id: true,
        name: true,
        avatarUrl: true,
        phone: true,
        bio: true,
        instagram: true,
        edition2025Member: true,
        ticket: { select: { id: true } },
        enrollment2026: { select: { completed: true, vipNumber: true } },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(
      users.map((u) => ({
        id: u.id,
        name: u.name,
        avatarUrl: u.avatarUrl,
        phone: formatDisplayPhone(u.phone),
        bio: u.bio,
        instagram: u.instagram,
        is2025Member: u.edition2025Member || Boolean(u.ticket),
        enrolled: Boolean(u.enrollment2026?.completed),
        vipNumber: u.enrollment2026?.vipNumber || null,
      }))
    );
  } catch (error) {
    console.error("GET social guests error:", error);
    return NextResponse.json(
      { error: "Failed to fetch guests" },
      { status: 500 }
    );
  }
}
