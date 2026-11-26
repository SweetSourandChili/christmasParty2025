import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import bcrypt from "bcryptjs";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { verifyEmailCode } from "@/lib/email";
import { logAction } from "@/lib/serverLogger";
import { findUserByIdentifierSafe } from "@/lib/userLookup";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { identifier, password, verificationCode } = await request.json();
    const rawId = String(identifier || "").trim();

    if (!rawId) {
      return NextResponse.json(
        { error: "Please enter your 2025 email or phone number" },
        { status: 400 }
      );
    }

    const legacyUser = await findUserByIdentifierSafe(rawId);

    if (!legacyUser) {
      return NextResponse.json(
        { error: "No existing 2025 account found with that email or phone" },
        { status: 404 }
      );
    }

    if (legacyUser.id === session.user.id) {
      await prisma.user.update({
        where: { id: legacyUser.id },
        data: { edition2025Member: true },
      });
      return NextResponse.json({
        mergedUserId: legacyUser.id,
        legacyUserName: legacyUser.name,
        alreadyLinked: true,
      });
    }

    // Verify ownership via password OR email verification code
    let verified = false;
    if (password && legacyUser.password) {
      verified = await bcrypt.compare(password, legacyUser.password);
    } else if (verificationCode) {
      verified = await verifyEmailCode(legacyUser.email, verificationCode);
    }

    if (!verified) {
      return NextResponse.json(
        { error: "Invalid password or verification code for that 2025 account" },
        { status: 401 }
      );
    }

    const currentUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      include: {
        oauthAccounts: true,
        enrollment2026: true,
      },
    });

    if (!currentUser) {
      return NextResponse.json({ error: "Current session user missing" }, { status: 404 });
    }

    // Transfer all OAuth accounts from current OAuth shell user to legacy 2025 user
    for (const oauth of currentUser.oauthAccounts) {
      await prisma.oAuthAccount.update({
        where: { id: oauth.id },
        data: { userId: legacyUser.id },
      });
    }

    // Preserve any 2026 enrollment if legacy user doesn't have one yet
    const legacyEnrollment = await prisma.enrollment2026.findUnique({
      where: { userId: legacyUser.id },
    });

    if (!legacyEnrollment && currentUser.enrollment2026) {
      await prisma.enrollment2026.update({
        where: { id: currentUser.enrollment2026.id },
        data: { userId: legacyUser.id },
      });
    }

    // Transfer any 2026 event registrations if needed
    const currentRegs = await prisma.event2026Registration.findMany({
      where: { userId: currentUser.id },
    });
    for (const reg of currentRegs) {
      await prisma.event2026Registration.upsert({
        where: {
          userId_eventId: { userId: legacyUser.id, eventId: reg.eventId },
        },
        update: {},
        create: {
          userId: legacyUser.id,
          eventId: reg.eventId,
          joining: reg.joining,
        },
      });
    }

    // Mark legacy user as 2025 member & copy avatar if missing
    await prisma.user.update({
      where: { id: legacyUser.id },
      data: {
        edition2025Member: true,
        lastLogin2026At: new Date(),
        avatarUrl: legacyUser.avatarUrl || currentUser.avatarUrl || null,
      },
    });

    // Only delete the temporary shell user if it had no 2025 records of its own
    const shellHas2025 = await prisma.ticket.findUnique({
      where: { userId: currentUser.id },
    });
    if (!shellHas2025) {
      await prisma.user.delete({ where: { id: currentUser.id } });
    }

    await logAction(
      legacyUser.id,
      "LINK_LEGACY_2025",
      `Merged OAuth login into 2025 account ${legacyUser.email}`
    ).catch(() => {});

    return NextResponse.json({
      mergedUserId: legacyUser.id,
      legacyUserName: legacyUser.name,
    });
  } catch (error) {
    console.error("Link legacy account error:", error);
    return NextResponse.json(
      { error: "Failed to link 2025 account" },
      { status: 500 }
    );
  }
}
