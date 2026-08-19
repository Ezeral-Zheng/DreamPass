import assert from "node:assert/strict";
import test from "node:test";
import { deriveDreamTitle } from "../app/create/title.ts";

test("uses the user's dream text for a fallback title", () => {
  assert.equal(deriveDreamTitle("我在海边看见一座会发光的房子。"), "我在海边看见一座会发光的房子");
  assert.equal(deriveDreamTitle("", ["海边"]), "海边的梦境");
});
