import test from "node:test";
import assert from "node:assert/strict";
import {
  computeMaxActiveAgents,
  selectNextMissionAgents,
} from "../src/lib/missionRotation";

test("computeMaxActiveAgents keeps only ~35% active so hunters outnumber agents", () => {
  assert.equal(computeMaxActiveAgents(0), 0);
  assert.equal(computeMaxActiveAgents(1), 1);
  assert.equal(computeMaxActiveAgents(3), 1);
  assert.equal(computeMaxActiveAgents(6), 2);
  assert.equal(computeMaxActiveAgents(12), 4);
  assert.equal(computeMaxActiveAgents(20), 7);
});

test("selectNextMissionAgents excludes admins, active agents, and rotates fairly round-robin", () => {
  const guests = [
    { id: "admin", isAdmin: true },
    { id: "u1", isAdmin: false },
    { id: "u2", isAdmin: false },
    { id: "u3", isAdmin: false },
    { id: "u4", isAdmin: false },
  ];

  const active = new Set<string>(["u1"]);
  const stats = {
    u1: { totalPartyAssignments: 2, lastAssignedAtMs: 3000 },
    u2: { totalPartyAssignments: 2, lastAssignedAtMs: 2000 },
    u3: { totalPartyAssignments: 1, lastAssignedAtMs: 2500 },
    u4: { totalPartyAssignments: 0, lastAssignedAtMs: 0 },
  };

  // Should pick u4 (0 missions), then u3 (1 mission) — never admin or u1
  const picked = selectNextMissionAgents(guests, active, stats, 2);
  assert.deepEqual(picked, ["u4", "u3"]);
});
