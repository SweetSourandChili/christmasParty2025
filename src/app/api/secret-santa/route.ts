import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [settings, myEntry, participantCount] = await Promise.all([
      getOrCreateEditionSettings(),
      prisma.secretSantaParticipant.findUnique({
        where: { userId: session.user.id },
        include: {
          assignedTo: {
            select: {
              id: true,
              name: true,
              avatarUrl: true,
              bio: true,
              instagram: true,
              secretSantaEntry: {
                select: { wishlist: true, dislikes: true },
              },
            },
          },
        },
      }),
      prisma.secretSantaParticipant.count({ where: { optedIn: true } }),
    ]);

    return NextResponse.json({
      drawn: settings.secretSantaDrawn,
      budget: settings.secretSantaBudget,
      participantCount,
      myEntry: myEntry
        ? {
            optedIn: myEntry.optedIn,
            wishlist: myEntry.wishlist || "",
            dislikes: myEntry.dislikes || "",
            revealedAt: myEntry.revealedAt,
            assignedTo:
              settings.secretSantaDrawn && myEntry.assignedTo
                ? {
                    id: myEntry.assignedTo.id,
                    name: myEntry.assignedTo.name,
                    avatarUrl: myEntry.assignedTo.avatarUrl,
                    bio: myEntry.assignedTo.bio,
                    instagram: myEntry.assignedTo.instagram,
                    wishlist:
                      myEntry.assignedTo.secretSantaEntry?.wishlist || "",
                    dislikes:
                      myEntry.assignedTo.secretSantaEntry?.dislikes || "",
                  }
                : null,
          }
        : null,
    });
  } catch (error) {
    console.error("GET secret-santa error:", error);
    return NextResponse.json(
      { error: "Failed to load Secret Santa" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const settings = await getOrCreateEditionSettings();
    const { optedIn, wishlist, dislikes } = await request.json();

    const existing = await prisma.secretSantaParticipant.findUnique({
      where: { userId: session.user.id },
    });

    if (settings.secretSantaDrawn && existing && optedIn === false) {
      return NextResponse.json(
        { error: "The draw already happened — you cannot opt out now" },
        { status: 400 }
      );
    }

    const saved = await prisma.secretSantaParticipant.upsert({
      where: { userId: session.user.id },
      update: {
        optedIn: optedIn !== undefined ? Boolean(optedIn) : true,
        wishlist: wishlist !== undefined ? String(wishlist).trim() : existing?.wishlist,
        dislikes: dislikes !== undefined ? String(dislikes).trim() : existing?.dislikes,
      },
      create: {
        userId: session.user.id,
        optedIn: optedIn !== undefined ? Boolean(optedIn) : true,
        wishlist: wishlist ? String(wishlist).trim() : null,
        dislikes: dislikes ? String(dislikes).trim() : null,
      },
    });

    return NextResponse.json(saved);
  } catch (error) {
    console.error("POST secret-santa error:", error);
    return NextResponse.json(
      { error: "Failed to save Secret Santa preferences" },
      { status: 500 }
    );
  }
}
