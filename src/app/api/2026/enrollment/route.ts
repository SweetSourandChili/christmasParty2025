import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { computeBreakdownForUser, getPricingContext } from "@/lib/edition2026";
import { parseStayTiers } from "@/lib/pricing2026";
import { formatDisplayPhone, normalizePhone } from "@/lib/phone";
import { isPhoneTakenByOtherActiveUser } from "@/lib/userLookup";
import { logAction } from "@/lib/serverLogger";
import { ACTIVE_2026_USER_WHERE } from "@/lib/activeUsers2026";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [
      user,
      enrollment,
      userRegs,
      ctx,
      songCount,
      missionCount,
      betCount,
      casinoCount,
      postCount,
      noteCount,
      enrolledGuests,
    ] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
          bio: true,
          instagram: true,
          kikiPoints: true,
          fortuneId: true,
          edition2025Member: true,
          ticket: { select: { id: true } },
          oauthAccounts: { select: { provider: true } },
        },
      }),
      prisma.enrollment2026.findUnique({
        where: { userId: session.user.id },
      }),
      prisma.event2026Registration.findMany({
        where: { userId: session.user.id, joining: true },
        select: { eventId: true },
      }),
      getPricingContext(),
      prisma.songRequest.count({ where: { userId: session.user.id } }),
      prisma.missionAssignment.count({ where: { userId: session.user.id } }),
      prisma.predictionBet.count({ where: { userId: session.user.id } }),
      prisma.casinoEntry.count({ where: { userId: session.user.id } }),
      prisma.socialPost.count({ where: { authorId: session.user.id } }),
      prisma.profileNote.count({ where: { authorId: session.user.id } }),
      prisma.enrollment2026.findMany({
        where: {
          completed: true,
          user: { AND: [ACTIVE_2026_USER_WHERE, { isAdmin: false }] },
        },
        take: 10,
        orderBy: { updatedAt: "desc" },
        select: {
          user: {
            select: { id: true, name: true, avatarUrl: true },
          },
        },
      }),
    ]);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const stayTiers = parseStayTiers(ctx.settings.stayTiersJson);
    const stayTierId = enrollment?.stayTierId || stayTiers[0]?.id || "overnight";
    const selectedEventIds = userRegs.map((r) => r.eventId);

    const breakdown = computeBreakdownForUser({
      settings: ctx.settings,
      eventInputs: ctx.eventInputs,
      selectedEventIds,
      stayTierId,
      totalEnrolledCount: Math.max(1, ctx.totalEnrolledCount),
      tierCounts: ctx.tierCounts,
    });

    return NextResponse.json({
      user: {
        ...user,
        phone: formatDisplayPhone(user.phone),
        is2025Member: user.edition2025Member || Boolean(user.ticket),
        providers: user.oauthAccounts.map((a) => a.provider),
      },
      enrollment,
      selectedEventIds,
      settings: {
        ...ctx.settings,
        stayTiers,
      },
      events: ctx.events.filter((e) => e.isActive).map((ev) => ({
        id: ev.id,
        title: ev.title,
        description: ev.description,
        category: ev.category,
        icon: ev.icon,
        startTime: ev.startTime,
        endTime: ev.endTime,
        pricingMode: ev.pricingMode,
        price: ev.price,
        capacity: ev.capacity,
        isMandatory: ev.isMandatory,
        joiningCount: ev.isMandatory
          ? Math.max(ev.registrations.length, ctx.totalEnrolledCount)
          : ev.registrations.length,
      })),
      breakdown,
      checklist: {
        hasFortune: Boolean(user.fortuneId),
        hasSongRequest: songCount > 0,
        hasGameActivity: missionCount + betCount + casinoCount > 0,
        hasSocialActivity: postCount + noteCount > 0,
      },
      attendeePreviews: enrolledGuests.map((g) => ({
        id: g.user.id,
        name: g.user.name,
        avatarUrl: g.user.avatarUrl,
      })),
    });
  } catch (error) {
    console.error("GET enrollment error:", error);
    return NextResponse.json(
      { error: "Failed to load enrollment" },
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
    const {
      stayTierId,
      dietaryNotes,
      plusOneNote,
      selectedEventIds,
      complete,
      profile,
    } = body as {
      stayTierId?: string;
      dietaryNotes?: string;
      plusOneNote?: string;
      selectedEventIds?: string[];
      complete?: boolean;
      profile?: {
        name?: string;
        phone?: string;
        bio?: string;
        instagram?: string;
        avatarUrl?: string;
      };
    };

    // Optional profile update inside Step 1
    if (profile) {
      const profileUpdate: Record<string, unknown> = {};
      if (profile.name && profile.name.trim()) {
        profileUpdate.name = profile.name.trim();
      }
      if (profile.bio !== undefined) {
        profileUpdate.bio = profile.bio ? profile.bio.trim().slice(0, 300) : null;
      }
      if (profile.instagram !== undefined) {
        profileUpdate.instagram = profile.instagram
          ? profile.instagram.trim().replace(/^@/, "").slice(0, 60)
          : null;
      }
      if (profile.avatarUrl !== undefined) {
        if (profile.avatarUrl && profile.avatarUrl.length > 600000) {
          return NextResponse.json(
            { error: "Avatar image is too large" },
            { status: 400 }
          );
        }
        profileUpdate.avatarUrl = profile.avatarUrl || null;
      }
      if (profile.phone !== undefined) {
        const cleanPhone = normalizePhone(profile.phone);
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
          profileUpdate.phone = cleanPhone;
        }
      }
      if (Object.keys(profileUpdate).length > 0) {
        await prisma.user.update({
          where: { id: session.user.id },
          data: profileUpdate,
        });
      }
    }

    // Validate & sync selected events if provided
    if (Array.isArray(selectedEventIds)) {
      const activeEvents = await prisma.event2026.findMany({
        where: { isActive: true },
        include: {
          registrations: {
            where: { joining: true },
            select: { userId: true },
          },
        },
      });

      const wantedSet = new Set(selectedEventIds);

      for (const ev of activeEvents) {
        const wantJoin = ev.isMandatory || wantedSet.has(ev.id);
        if (wantJoin && ev.capacity) {
          const alreadyIn = ev.registrations.some(
            (r) => r.userId === session.user.id
          );
          if (!alreadyIn && ev.registrations.length >= ev.capacity) {
            return NextResponse.json(
              { error: `Event "${ev.title}" is already at full capacity` },
              { status: 400 }
            );
          }
        }

        await prisma.event2026Registration.upsert({
          where: {
            userId_eventId: {
              userId: session.user.id,
              eventId: ev.id,
            },
          },
          update: { joining: wantJoin },
          create: {
            userId: session.user.id,
            eventId: ev.id,
            joining: wantJoin,
          },
        });
      }
    }

    const existingEnrollment = await prisma.enrollment2026.findUnique({
      where: { userId: session.user.id },
    });

    let vipNumber = existingEnrollment?.vipNumber || null;
    if (complete && !vipNumber) {
      const highest = await prisma.enrollment2026.findFirst({
        where: { vipNumber: { not: null } },
        orderBy: { vipNumber: "desc" },
        select: { vipNumber: true },
      });
      vipNumber = (highest?.vipNumber || 0) + 1;
    }

    const nextCompleted = complete
      ? true
      : existingEnrollment?.completed ?? false;

    let nextStatus = existingEnrollment?.ticketStatus || "NOT_ACTIVATED";
    if (
      complete &&
      (nextStatus === "NOT_ACTIVATED" ||
        nextStatus === "ENROLLED" ||
        nextStatus === "PAYMENT_PENDING")
    ) {
      nextStatus = "ACTIVATED";
    }

    const confirmedAt =
      nextStatus === "ACTIVATED"
        ? existingEnrollment?.paymentConfirmedAt ?? new Date()
        : existingEnrollment?.paymentConfirmedAt ?? null;

    const saved = await prisma.enrollment2026.upsert({
      where: { userId: session.user.id },
      update: {
        stayTierId: stayTierId || existingEnrollment?.stayTierId || "overnight",
        dietaryNotes:
          dietaryNotes !== undefined
            ? dietaryNotes?.trim() || null
            : existingEnrollment?.dietaryNotes,
        plusOneNote:
          plusOneNote !== undefined
            ? plusOneNote?.trim() || null
            : existingEnrollment?.plusOneNote,
        completed: nextCompleted,
        ticketStatus: nextStatus,
        paymentConfirmedAt: confirmedAt,
        vipNumber,
      },
      create: {
        userId: session.user.id,
        stayTierId: stayTierId || "overnight",
        dietaryNotes: dietaryNotes?.trim() || null,
        plusOneNote: plusOneNote?.trim() || null,
        completed: nextCompleted,
        ticketStatus: nextStatus,
        paymentConfirmedAt: confirmedAt,
        vipNumber,
      },
    });

    const [ctx, regs] = await Promise.all([
      getPricingContext(),
      prisma.event2026Registration.findMany({
        where: { userId: session.user.id, joining: true },
        select: { eventId: true },
      }),
    ]);

    const breakdown = computeBreakdownForUser({
      settings: ctx.settings,
      eventInputs: ctx.eventInputs,
      selectedEventIds: regs.map((r) => r.eventId),
      stayTierId: saved.stayTierId,
      totalEnrolledCount: Math.max(1, ctx.totalEnrolledCount),
      tierCounts: ctx.tierCounts,
    });

    if (complete) {
      await logAction(
        session.user.id,
        "COMPLETE_ENROLLMENT_2026",
        `Completed 2026 enrollment (total: ${breakdown.totalAmount} ₺)`,
        { vipNumber: saved.vipNumber, totalAmount: breakdown.totalAmount }
      ).catch(() => {});
    }

    return NextResponse.json({
      enrollment: saved,
      breakdown,
      selectedEventIds: regs.map((r) => r.eventId),
    });
  } catch (error) {
    console.error("PUT enrollment error:", error);
    return NextResponse.json(
      { error: "Failed to save enrollment" },
      { status: 500 }
    );
  }
}
