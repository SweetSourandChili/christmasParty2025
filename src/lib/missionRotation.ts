export interface RotationGuestCandidate {
  id: string;
  isAdmin?: boolean;
}

export interface AgentHistoryStat {
  totalPartyAssignments: number;
  lastAssignedAtMs: number;
}

/**
 * Only ~35% of guests are active secret agents at any given moment during PARTY mode
 * so everyone else is in Civilian/Hunter mode keeping an eye out to bust agents.
 */
export function computeMaxActiveAgents(activeGuestCount: number): number {
  const safe = Math.max(0, Math.floor(activeGuestCount));
  if (safe === 0) return 0;
  if (safe <= 3) return 1;
  return Math.max(2, Math.floor(safe * 0.35));
}

/**
 * Fair round-robin agent selector:
 * - Excludes admins and guests already holding an ACTIVE party mission
 * - Prioritizes guests with the fewest total PARTY assignments so far,
 *   then longest idle time (`lastAssignedAtMs` ascending)
 */
export function selectNextMissionAgents(
  guests: RotationGuestCandidate[],
  activeAgentIds: Set<string>,
  statsByUserId: Record<string, AgentHistoryStat | undefined>,
  slotsNeeded: number
): string[] {
  if (slotsNeeded <= 0) return [];

  const eligible = guests.filter(
    (g) => !g.isAdmin && !activeAgentIds.has(g.id)
  );

  const ranked = [...eligible].sort((a, b) => {
    const sa = statsByUserId[a.id] ?? {
      totalPartyAssignments: 0,
      lastAssignedAtMs: 0,
    };
    const sb = statsByUserId[b.id] ?? {
      totalPartyAssignments: 0,
      lastAssignedAtMs: 0,
    };

    if (sa.totalPartyAssignments !== sb.totalPartyAssignments) {
      return sa.totalPartyAssignments - sb.totalPartyAssignments;
    }
    return sa.lastAssignedAtMs - sb.lastAssignedAtMs;
  });

  return ranked.slice(0, slotsNeeded).map((g) => g.id);
}
