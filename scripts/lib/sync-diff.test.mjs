import test from "node:test";
import assert from "node:assert/strict";
import { daysBetween, heartbeatIntervalDays, pluginRowChanged, snapshotDue } from "./sync-diff.mjs";

const basePrev = {
  full_name: "alice/dsh-demo",
  name: "dsh-demo",
  owner: "alice",
  url: "https://github.com/alice/dsh-demo",
  description: "Demo plugin",
  tags: '["mcp"]',
  language: "TypeScript",
  stars: 42,
  contributors: 3,
  pushed_at: "2026-12-18T00:00:00Z",
  archived: 0,
  is_present: 1,
  category: "tools",
  category_manual: 0,
  is_insider: 0,
};

const baseNext = {
  name: "dsh-demo",
  owner: "alice",
  url: "https://github.com/alice/dsh-demo",
  description: "Demo plugin",
  tags: '["mcp"]',
  language: "TypeScript",
  stars: 42,
  contributors: null, // --skip-contributors
  pushed_at: "2026-12-18T00:00:00Z",
  archived: 0,
  category: "tools",
  is_insider: 0,
};

test("pluginRowChanged skips completely unchanged rows (including --skip-contributors)", () => {
  assert.equal(pluginRowChanged(basePrev, baseNext), false);
});

test("pluginRowChanged detects new repos, resurrected repos, and any field change", () => {
  assert.equal(pluginRowChanged(undefined, baseNext), true);
  assert.equal(pluginRowChanged({ ...basePrev, is_present: 0 }, baseNext), true);
  assert.equal(pluginRowChanged(basePrev, { ...baseNext, stars: 43 }), true);
  assert.equal(pluginRowChanged(basePrev, { ...baseNext, pushed_at: "2026-12-19T00:00:00Z" }), true);
  assert.equal(pluginRowChanged(basePrev, { ...baseNext, description: "Updated" }), true);
  assert.equal(pluginRowChanged(basePrev, { ...baseNext, tags: '["mcp","memory"]' }), true);
  assert.equal(pluginRowChanged(basePrev, { ...baseNext, archived: 1 }), true);
  assert.equal(pluginRowChanged(basePrev, { ...baseNext, contributors: 4 }), true);
});

test("pluginRowChanged respects category_manual=1 and sticky is_insider=1", () => {
  assert.equal(
    pluginRowChanged({ ...basePrev, category: "memory", category_manual: 1 }, { ...baseNext, category: "tools" }),
    false,
  );
  assert.equal(
    pluginRowChanged({ ...basePrev, is_insider: 1 }, { ...baseNext, is_insider: 0 }),
    false,
  );
  assert.equal(
    pluginRowChanged({ ...basePrev, is_insider: 0 }, { ...baseNext, is_insider: 1 }),
    true,
  );
});

test("snapshotDue writes on new repo, missing snapshot, metric change, or heartbeat due", () => {
  assert.equal(
    snapshotDue({ prevPlugin: undefined, latestSnapshotDate: null, today: "2026-12-20", fullName: "alice/dsh-demo", stars: 10, contributors: null, pushedAt: "2026-12-18T00:00:00Z" }),
    true,
  );
  // Same day, unchanged -> skip
  assert.equal(
    snapshotDue({ prevPlugin: basePrev, latestSnapshotDate: "2026-12-20", today: "2026-12-20", fullName: "alice/dsh-demo", stars: 42, contributors: null, pushedAt: "2026-12-18T00:00:00Z" }),
    false,
  );
  // 3 days later, unchanged -> skip
  assert.equal(
    snapshotDue({ prevPlugin: basePrev, latestSnapshotDate: "2026-12-17", today: "2026-12-20", fullName: "alice/dsh-demo", stars: 42, contributors: null, pushedAt: "2026-12-18T00:00:00Z" }),
    false,
  );
  // 1 day later, stars changed -> write
  assert.equal(
    snapshotDue({ prevPlugin: basePrev, latestSnapshotDate: "2026-12-19", today: "2026-12-20", fullName: "alice/dsh-demo", stars: 43, contributors: null, pushedAt: "2026-12-18T00:00:00Z" }),
    true,
  );
  // 7 days later, stars > 0, unchanged -> heartbeat write
  assert.equal(
    snapshotDue({ prevPlugin: basePrev, latestSnapshotDate: "2026-12-13", today: "2026-12-20", fullName: "alice/dsh-demo", stars: 42, contributors: null, pushedAt: "2026-12-18T00:00:00Z" }),
    true,
  );
});

test("heartbeatIntervalDays is 7 for starred repos and staggered 7..13 for zero-star repos", () => {
  assert.equal(heartbeatIntervalDays("alice/dsh-demo", 1), 7);
  const zero = heartbeatIntervalDays("alice/dsh-zero", 0);
  assert.ok(zero >= 7 && zero <= 13);
  assert.equal(daysBetween("2026-12-13", "2026-12-20"), 7);
});
