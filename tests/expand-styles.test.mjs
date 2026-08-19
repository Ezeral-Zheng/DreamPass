import assert from "node:assert/strict";
import test from "node:test";
import { buildFallbackExpansion, getExpansionInstruction } from "../app/api/expand/styles.ts";

test("each expansion button selects a distinct writing direction", () => {
  const styles = ["更诗意", "补充细节", "电影旁白", "短篇故事"];
  const instructions = styles.map(getExpansionInstruction);

  assert.equal(new Set(instructions).size, styles.length);
  assert.match(instructions[0], /意象|隐喻/);
  assert.match(instructions[1], /感官|空间/);
  assert.match(instructions[2], /镜头|旁白/);
  assert.match(instructions[3], /起承转合|故事/);
  const fallbacks = styles.map((style) => buildFallbackExpansion("我走进一座房子。", style));
  assert.equal(new Set(fallbacks).size, styles.length);
});
