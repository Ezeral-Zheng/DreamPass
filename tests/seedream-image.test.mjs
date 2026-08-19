import test from "node:test";
import assert from "node:assert/strict";
import { buildDreamImagePrompt, IMAGE_MODEL, IMAGE_REQUEST_TIMEOUT_MS, IMAGE_SIZE } from "../app/api/media-jobs/seedream.ts";

test("builds a mobile landscape Seedream prompt from dream fields", () => {
  const prompt = buildDreamImagePrompt({
    title: "无尽图书馆",
    rawText: "我在没有尽头的图书馆里寻找一本写着自己名字的书。",
    mood: "好奇",
    tags: ["图书馆", "月光"],
    style: "超现实主义",
  });
  assert.match(prompt, /无尽图书馆/);
  assert.match(prompt, /月光/);
  assert.match(prompt, /超现实主义/);
  assert.ok(prompt.length <= 900);
  assert.equal(IMAGE_MODEL, "doubao-seedream-4-0-250828");
  assert.equal(IMAGE_SIZE, "1K");
  assert.equal(IMAGE_REQUEST_TIMEOUT_MS, 55_000);
});
