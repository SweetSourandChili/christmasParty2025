import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { CASINO_BAILOUT_AMOUNT } from "@/lib/casinoEngine";
import { canUserClaimBailout } from "@/lib/casinoServer";

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Giriş gerekli" }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, kikiPoints: true, lastBailoutAt: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Kullanıcı bulunamadı" }, { status: 404 });
    }

    if (!canUserClaimBailout(user)) {
      return NextResponse.json(
        {
          error:
            user.kikiPoints >= 10
              ? "Bakiyen 10 KP'nin altındayken kurtarma bonusu alabilirsin"
              : "Bugünkü +200 KP kurtarma bonusunu zaten kullandın",
        },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        kikiPoints: { increment: CASINO_BAILOUT_AMOUNT },
        lastBailoutAt: new Date(),
      },
      select: { kikiPoints: true },
    });

    return NextResponse.json({
      awarded: CASINO_BAILOUT_AMOUNT,
      myPoints: updated.kikiPoints,
    });
  } catch (error) {
    console.error("POST casino bailout error:", error);
    return NextResponse.json(
      { error: "Kurtarma bonusu alınamadı" },
      { status: 500 }
    );
  }
}
