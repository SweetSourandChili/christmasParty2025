import { NextResponse } from "next/server";
import { getOrCreateEditionSettings } from "@/lib/edition2026";

export async function GET() {
  try {
    const settings = await getOrCreateEditionSettings();
    return NextResponse.json({
      partyNightMode: settings.partyNightMode,
      liveAnnouncement: settings.liveAnnouncement,
      fireworksTriggeredAt: settings.fireworksTriggeredAt,
      awardsVotingEnabled: settings.awardsVotingEnabled,
      secretSantaDrawn: settings.secretSantaDrawn,
      calledEventId: settings.calledEventId,
      calledEventTitle: settings.calledEventTitle,
      calledEventIcon: settings.calledEventIcon,
      calledEventNote: settings.calledEventNote,
      calledEventStartsAt: settings.calledEventStartsAt,
    });
  } catch (error) {
    console.error("2026 live error:", error);
    return NextResponse.json(
      { error: "Failed to fetch live state" },
      { status: 500 }
    );
  }
}
