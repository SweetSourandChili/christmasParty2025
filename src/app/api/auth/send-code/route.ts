import { NextRequest, NextResponse } from "next/server";
import { sendVerificationEmail } from "@/lib/email";
import { findUserByEmailSafe } from "@/lib/userLookup";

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

    const targetEmail = existingUser ? existingUser.email : cleanEmail;
    const sent = await sendVerificationEmail(targetEmail);

    if (!sent) {
      return NextResponse.json(
        { error: "Verification email could not be sent" },
        { status: 502 }
      );
    }

    return NextResponse.json(
      { message: "Verification code sent", sent: true },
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
