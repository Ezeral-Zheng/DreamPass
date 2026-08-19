import assert from "node:assert/strict";
import test from "node:test";
import { demoDreams } from "../app/api/bootstrap/demo-seed.ts";

test("demo community dreams use different authors and distinct content", () => {
  assert.equal(new Set(demoDreams.map((dream) => dream.userId)).size, demoDreams.length);
  assert.equal(new Set(demoDreams.map((dream) => dream.title)).size, demoDreams.length);
  assert.equal(new Set(demoDreams.map((dream) => dream.imageUrl)).size, demoDreams.length);
  assert.ok(demoDreams.every((dream) => dream.rawText && dream.tags.length > 0 && dream.mood));
});
