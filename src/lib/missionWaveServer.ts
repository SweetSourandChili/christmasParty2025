import prisma from "@/lib/prisma";
import { ACTIVE_GUEST_2026_WHERE } from "@/lib/activeUsers2026";
import {
  AgentHistoryStat,
  computeMaxActiveAgents,
  selectNextMissionAgents,
} from "@/lib/missionRotation";
import { createNotification } from "@/lib/notifications";

export interface PartyWaveStatus {
  activeAgentsCount: number;
  maxActiveAgents: number;
  totalGuests: number;
  amIActiveAgent: boolean;
  queuePosition: number | null;
}

/**
 * Ensures only `computeMaxActiveAgents(guestCount)` non-admin guests hold an ACTIVE
 * PARTY mission at the same time (~35% agents vs ~65% hunters/civilians) and rotates
 * new agents fairly round-robin whenever a slot frees up.
 */
export async function syncPartyMissionWave(
  currentUserId: string
): Promise<PartyWaveStatus> {
  const [guests, allPartyTemplates, allPartyAssignments] = await Promise.all([
    prisma.user.findMany({
      where: ACTIVE_GUEST_2026_WHERE,
      select: { id: true, isAdmin: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.missionTemplate.findMany({
      where: { phase: "PARTY", isApproved: true },
    }),
    prisma.missionAssignment.findMany({
      where: { template: { phase: "PARTY" } },
      select: { userId: true, templateId: true, status: true, createdAt: true },
    }),
  ]);

  const guestIdSet = new Set(guests.map((g) => g.id));
  const maxActiveAgents = computeMaxActiveAgents(guests.length);

  const activeAgentIds = new Set<string>();
  const statsByUserId: Record<string, AgentHistoryStat> = {};
  const usedTemplatesByUser: Record<string, Set<string>> = {};

  for (const a of allPartyAssignments) {
    if (!guestIdSet.has(a.userId)) continue;
    if (a.status === "ACTIVE") {
      activeAgentIds.add(a.userId);
    }
    if (!statsByUserId[a.userId]) {
      statsByUserId[a.userId] = {
        totalPartyAssignments: 0,
        lastAssignedAtMs: 0,
      };
    }
    statsByUserId[a.userId].totalPartyAssignments += 1;
    const ms = a.createdAt.getTime();
    if (ms > statsByUserId[a.userId].lastAssignedAtMs) {
      statsByUserId[a.userId].lastAssignedAtMs = ms;
    }
    if (!usedTemplatesByUser[a.userId]) {
      usedTemplatesByUser[a.userId] = new Set();
    }
    usedTemplatesByUser[a.userId].add(a.templateId);
  }

  const slotsNeeded = Math.max(0, maxActiveAgents - activeAgentIds.size);
  if (slotsNeeded > 0 && allPartyTemplates.length > 0 && guests.length > 0) {
    const nextAgents = selectNextMissionAgents(
      guests,
      activeAgentIds,
      statsByUserId,
      slotsNeeded
    );

    for (const agentId of nextAgents) {
      const usedSet = usedTemplatesByUser[agentId] ?? new Set<string>();
      const unusedTpls = allPartyTemplates.filter((t) => !usedSet.has(t.id));
      const pool = unusedTpls.length > 0 ? unusedTpls : allPartyTemplates;
      const picked = pool[Math.floor(Math.random() * pool.length)];

      const otherTargets = guests.filter((g) => g.id !== agentId);
      const targetUserId =
        picked.needsTarget && otherTargets.length > 0
          ? otherTargets[Math.floor(Math.random() * otherTargets.length)].id
          : null;

      await prisma.missionAssignment.create({
        data: {
          userId: agentId,
          templateId: picked.id,
          targetUserId,
          status: "ACTIVE",
        },
      });
      activeAgentIds.add(agentId);

      await createNotification({
        recipientId: agentId,
        type: "MISSION",
        title: "Yeni Gizli Görev Sıran Geldi!",
        body: `"${picked.title}" görevi sana atandı — yakalanmadan tamamla.`,
        linkUrl: "/games",
      }).catch(() => {});
    }
  }

  const amIActiveAgent = activeAgentIds.has(currentUserId);
  let queuePosition: number | null = null;
  if (!amIActiveAgent && guestIdSet.has(currentUserId)) {
    const waitingOrdered = selectNextMissionAgents(
      guests,
      activeAgentIds,
      statsByUserId,
      guests.length
    );
    const idx = waitingOrdered.indexOf(currentUserId);
    queuePosition = idx >= 0 ? idx + 1 : null;
  }

  return {
    activeAgentsCount: activeAgentIds.size,
    maxActiveAgents,
    totalGuests: guests.length,
    amIActiveAgent,
    queuePosition,
  };
}
