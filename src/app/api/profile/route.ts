import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { formatDisplayPhone, normalizePhone } from "@/lib/phone";
import { isPhoneTakenByOtherActiveUser } from "@/lib/userLookup";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        instagram: true,
        language: true,
        isAdmin: true,
        isBodyguard: true,
        edition2025Member: true,
        ticket: { select: { id: true, status: true } },
        oauthAccounts: {
          select: { id: true, provider: true, providerEmail: true, createdAt: true },
        },
        enrollment2026: {
          select: { completed: true, ticketStatus: true, vipNumber: true },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...user,
      phone: formatDisplayPhone(user.phone),
      is2025Member: user.edition2025Member || Boolean(user.ticket),
    });
  } catch (error) {
    console.error("GET profile error:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const updateData: Record<string, unknown> = {};

    if (body.name && String(body.name).trim()) {
      updateData.name = String(body.name).trim().slice(0, 80);
    }
    if (body.bio !== undefined) {
      updateData.bio = body.bio ? String(body.bio).trim().slice(0, 300) : null;
    }
    if (body.instagram !== undefined) {
      updateData.instagram = body.instagram
        ? String(body.instagram).trim().replace(/^@/, "").slice(0, 60)
        : null;
    }
    if (body.avatarUrl !== undefined) {
      if (body.avatarUrl && String(body.avatarUrl).length > 600000) {
        return NextResponse.json(
          { error: "Avatar image is too large" },
          { status: 400 }
        );
      }
      updateData.avatarUrl = body.avatarUrl || null;
    }
    if (body.language === "en" || body.language === "tr") {
      updateData.language = body.language;
    }
    if (body.phone !== undefined) {
      const cleanPhone = normalizePhone(String(body.phone || ""));
      if (cleanPhone) {
        const taken = await isPhoneTakenByOtherActiveUser(
          cleanPhone,
          session.user.id
        );
        if (taken) {
          return NextResponse.json(
            {
              error:
                "Bu telefon numarası başka bir aktif 2027 hesabında kullanılıyor.",
            },
            { status: 400 }
          );
        }
        updateData.phone = cleanPhone;
      }
    }

    const updated = await prisma.user.update({
      where: { id: session.user.id },
      data: updateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        bio: true,
        instagram: true,
        language: true,
      },
    });

    return NextResponse.json({
      ...updated,
      phone: formatDisplayPhone(updated.phone),
    });
  } catch (error) {
    console.error("PUT profile error:", error);
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }
}
