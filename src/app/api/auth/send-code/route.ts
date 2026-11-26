import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { findUserByEmailSafe } from "@/lib/userLookup";

const TEMP_VERIFICATION_CODE = "520260";

export async function POST(request: NextRequest) {
  try {
    const { email, forLegacyLink } = await request.json();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    const existingUser = await findUserByEmailSafe(cleanEmail);

    if (!forLegacyLink && existingUser) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      );
    }

    if (forLegacyLink && !existingUser) {
      return NextResponse.json(
        { error: "No 2025 account found with that email" },
        { status: 404 }
      );
    }

    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.verificationCode.create({
      data: {
        email: existingUser ? existingUser.email : cleanEmail,
        code: TEMP_VERIFICATION_CODE,
        expiresAt,
      },
    });

    return NextResponse.json(
      { message: "Verification code ready" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Send code error:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
