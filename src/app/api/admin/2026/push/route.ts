import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import {
  isWebPushConfigured,
  sendWebPushToAllActiveGuests,
  sendWebPushToUsers,
} from "@/lib/webPush";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { error: "Admin yetkisi gerekli" },
        { status: 403 }
      );
    }

    if (!isWebPushConfigured()) {
      return NextResponse.json(
        { error: "VAPID anahtarları ortam değişkenlerinde tanımlı değil" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const title = String(body?.title || "KIKI ’27 Duyuru").trim().slice(0, 100);
    const message = String(body?.body || "").trim().slice(0, 200);
    const url = String(body?.url || "/").trim() || "/";
    const testSelfOnly = Boolean(body?.testSelfOnly);

    if (!message) {
      return NextResponse.json(
        { error: "Bildirim mesajı boş olamaz" },
        { status: 400 }
      );
    }

    const result = testSelfOnly
      ? await sendWebPushToUsers([session.user.id], {
          title,
          body: message,
          url,
          tag: "kiki-admin-test",
        })
      : await sendWebPushToAllActiveGuests({
          title,
          body: message,
          url,
          tag: "kiki-admin-broadcast",
        });

    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("POST admin push error:", error);
    return NextResponse.json(
      { error: "Push bildirimi gönderilemedi" },
      { status: 500 }
    );
  }
}
