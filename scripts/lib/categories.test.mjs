import assert from "node:assert/strict";
import test from "node:test";

import { classifyPlugin } from "./categories.mjs";

test("classifies modern DSH plugin tags and keywords across all 9 categories", () => {
  assert.equal(classifyPlugin({ name: "dsh-skills-hub", description: "Reusable agent skills", tags: ["agent-skills"] }), "agent");
  assert.equal(classifyPlugin({ name: "dsh-session-vault", description: "Session management", tags: ["session-management"] }), "memory");
  assert.equal(classifyPlugin({ name: "dsh-composer-plus", description: "Enhanced composer panel", tags: ["composer"] }), "ui");
  assert.equal(classifyPlugin({ name: "dsh-android-remote", description: "Android remote app", tags: ["android"] }), "client");
  assert.equal(classifyPlugin({ name: "dsh-tts-companion", description: "Voice narration", tags: ["tts"] }), "fun");
  assert.equal(classifyPlugin({ name: "dsh-discord-bridge", description: "Discord bot bridge", tags: ["discord"] }), "channel");
  assert.equal(classifyPlugin({ name: "dsh-api-balance", description: "Track API quota and balance", tags: ["balance"] }), "tools");
  assert.equal(classifyPlugin({ name: "dsh-neon-dark", description: "Dark mode skin", tags: ["dark-mode"] }), "skin");
  assert.equal(classifyPlugin({ name: "dsh-starter-ts", description: "Starter boilerplate for DSH", tags: ["starter"] }), "resource");
});
