import assert from "node:assert/strict";
import test from "node:test";
import { normalizeDreamTags, validateDreamMetadata } from "../app/create/metadata.ts";

test("normalizes user-entered dream tags", () => {
  assert.deepEqual(normalizeDreamTags([" 门 ", "寻找", "门", "", "水", "家", "夜晚"]), ["门", "寻找", "水", "家", "夜晚"]);
});

test("requires both a mood and at least one tag before continuing", () => {
  assert.match(validateDreamMetadata("", []), /情绪/);
  assert.match(validateDreamMetadata("紧张", []), /标签/);
  assert.equal(validateDreamMetadata("紧张", ["车站"]), "");
});
