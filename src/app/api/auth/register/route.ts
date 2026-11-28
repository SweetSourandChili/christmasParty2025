import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { sendWelcomeEmail, verifyEmailCode } from "@/lib/email";
import { logAction } from "@/lib/serverLogger";
import { NOT_ARCHIVED_2025_WHERE } from "@/lib/activeUsers2026";
import { normalizePhone } from "@/lib/phone";
import {
  findUserByEmailSafe,
  isPhoneTakenByOtherActiveUser,
} from "@/lib/userLookup";

export async function POST(request: NextRequest) {
  try {
    const { name, email, phone, password, verificationCode } =
      await request.json();

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanPhone = phone ? normalizePhone(String(phone)) : "";

    if (!cleanName || !cleanEmail || !password || !verificationCode) {
      return NextResponse.json(
        {
          error:
            "Name, email, password, and verification code are required",
        },
        { status: 400 }
      );
    }

    const isValidCode = await verifyEmailCode(cleanEmail, verificationCode);
    if (!isValidCode) {
      return NextResponse.json(
        { error: "Invalid or expired verification code" },
        { status: 400 }
      );
    }

    const existingUserByEmail = await findUserByEmailSafe(cleanEmail);

    if (existingUserByEmail) {
      return NextResponse.json(
        { error: "User with this email already exists" },
        { status: 400 }
      );
    }

    if (cleanPhone) {
      const phoneTaken = await isPhoneTakenByOtherActiveUser(cleanPhone);

      if (phoneTaken) {
        return NextResponse.json(
          { error: "User with this phone number already exists" },
          { status: 400 }
        );
      }
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone || `oauth:${crypto.randomUUID()}`,
        password: hashedPassword,
        emailVerified: true,
        archived2025: false,
        lastLogin2026At: new Date(),
      },
    });

    await logAction(user.id, "REGISTER", `User registered for 2026: ${cleanName}`, {
      email: cleanEmail,
      hasPhone: Boolean(cleanPhone),
    }).catch(() => {});

    // Non-blocking welcome email via Resend when configured
    void sendWelcomeEmail({ to: cleanEmail, name: cleanName }).catch((err) => {
      console.error("Welcome email dispatch error:", err);
    });

    return NextResponse.json(
      { message: "User registered successfully", userId: user.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Failed to register user" },
      { status: 500 }
    );
  }
}
