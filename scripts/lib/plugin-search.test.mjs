import assert from "node:assert/strict";
import test from "node:test";

import { suggestHayFor } from "./plugin-search.mjs";

const plugin = {
  full_name: "Community/Panel",
  description: "A small dashboard",
  tags: ["UI", "图表"],
  language: "TypeScript",
};
const method = { kind: "npm", verification: "verified", spec: "@community/panel" };
const hayWith = (...methods) => suggestHayFor({ ...plugin, install: { methods } });

test("a scoped npm name is searchable without duplicating the repository name", () => {
  const hay = hayWith(method);
  assert.equal(hay, "@community/panel a small dashboard ui 图表");
  assert.ok(!hay.includes("typescript"));
});

test("a verified npm scope may differ from the GitHub owner", () => {
  const hay = hayWith({ kind: "github" }, { ...method, spec: "@widgets/chart" });
  assert.ok(hay.includes("@widgets/chart"));
  assert.ok(hay.endsWith("community/panel a small dashboard ui 图表"));
  assert.ok(!hay.includes("chart community"));
});

test("a package hint or an unverified install method does not add a search alias", () => {
  const original = "community/panel a small dashboard ui 图表";
  assert.equal(suggestHayFor({ ...plugin, install: { pkg_name: method.spec } }), original);
  assert.equal(hayWith({ ...method, verification: "unknown" }), original);
  assert.equal(hayWith({ ...method, kind: "git" }), original);
  assert.equal(hayWith({ ...method, spec: "unscoped" }), original);
});
