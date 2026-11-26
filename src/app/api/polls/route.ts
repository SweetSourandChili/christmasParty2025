import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

interface PollOption {
  id: string;
  label: string;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const polls = await prisma.poll.findMany({
      include: {
        votes: { select: { userId: true, optionId: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    const formatted = polls.map((poll) => {
      let options: PollOption[] = [];
      try {
        options = JSON.parse(poll.optionsJson);
      } catch {
        options = [];
      }

      const myVote = poll.votes.find((v) => v.userId === session.user.id);

      return {
        id: poll.id,
        question: poll.question,
        isActive: poll.isActive,
        createdAt: poll.createdAt,
        totalVotes: poll.votes.length,
        myOptionId: myVote?.optionId || null,
        options: options.map((opt) => ({
          ...opt,
          votes: poll.votes.filter((v) => v.optionId === opt.id).length,
        })),
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("GET polls error:", error);
    return NextResponse.json(
      { error: "Failed to load polls" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.isAdmin) {
      return NextResponse.json({ error: "Admin required" }, { status: 403 });
    }

    const { question, options } = await request.json();
    const cleanQuestion = String(question || "").trim();
    const cleanOptions: string[] = Array.isArray(options)
      ? options.map((o) => String(o).trim()).filter(Boolean)
      : [];

    if (!cleanQuestion || cleanOptions.length < 2) {
      return NextResponse.json(
        { error: "Question and at least 2 options are required" },
        { status: 400 }
      );
    }

    const structured = cleanOptions.map((label, idx) => ({
      id: `opt_${Date.now()}_${idx}`,
      label,
    }));

    const poll = await prisma.poll.create({
      data: {
        question: cleanQuestion,
        optionsJson: JSON.stringify(structured),
        isActive: true,
        createdById: session.user.id,
      },
    });

    return NextResponse.json(poll, { status: 201 });
  } catch (error) {
    console.error("POST poll error:", error);
    return NextResponse.json(
      { error: "Failed to create poll" },
      { status: 500 }
    );
  }
}
