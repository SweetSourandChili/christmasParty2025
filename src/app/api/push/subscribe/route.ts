import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getPublicVapidKey, isWebPushConfigured } from "@/lib/webPush";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const configured = isWebPushConfigured();
    const publicKey = getPublicVapidKey();

    if (!session?.user?.id) {
      return NextResponse.json({
        configured,
        publicKey,
        subscribed: false,
        count: 0,
      });
    }

    const count = await prisma.pushSubscription.count({
      where: { userId: session.user.id },
    });

    return NextResponse.json({
      configured,
      publicKey,
      subscribed: count > 0,
      count,
    });
  } catch (error) {
    console.error("GET push subscribe error:", error);
    return NextResponse.json(
      { error: "Bildirim durumu okunamadı" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    }

    const body = await request.json();
    const endpoint = String(body?.endpoint || "").trim();
    const p256dh = String(body?.keys?.p256dh || "").trim();
    const auth = String(body?.keys?.auth || "").trim();

    if (!endpoint || !p256dh || !auth) {
      return NextResponse.json(
        { error: "Geçersiz bildirim aboneliği" },
        { status: 400 }
      );
    }

    const userAgent = request.headers.get("user-agent")?.slice(0, 240) || null;

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: {
        userId: session.user.id,
        endpoint,
        p256dh,
        auth,
        userAgent,
      },
      update: {
        userId: session.user.id,
        p256dh,
        auth,
        userAgent,
      },
    });

    return NextResponse.json({ ok: true, subscribed: true });
  } catch (error) {
    console.error("POST push subscribe error:", error);
    return NextResponse.json(
      { error: "Bildirim aboneliği kaydedilemedi" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const endpoint = body?.endpoint ? String(body.endpoint).trim() : null;

    if (endpoint) {
      await prisma.pushSubscription.deleteMany({
        where: { userId: session.user.id, endpoint },
      });
    } else {
      await prisma.pushSubscription.deleteMany({
        where: { userId: session.user.id },
      });
    }

    return NextResponse.json({ ok: true, subscribed: false });
  } catch (error) {
    console.error("DELETE push subscribe error:", error);
    return NextResponse.json(
      { error: "Abonelik kaldırılamadı" },
      { status: 500 }
    );
  }
}
