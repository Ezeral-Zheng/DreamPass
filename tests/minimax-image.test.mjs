import assert from "node:assert/strict";
import test from "node:test";
import { buildDreamImagePrompt, IMAGE_ASPECT_RATIO, IMAGE_MODEL, IMAGE_REQUEST_TIMEOUT_MS } from "../app/api/media-jobs/minimax.ts";

test("builds a mobile landscape prompt from dream fields", () => {
  const prompt = buildDreamImagePrompt({
    title: "月光下的无尽图书馆",
    rawText: "我在图书馆里寻找一本写着自己名字的书。",
    expandedText: "月光沿着书架流动，远处没有尽头。",
    mood: "好奇",
    tags: ["图书馆", "月光", "寻找"],
    style: "超现实主义",
  });

  assert.equal(IMAGE_ASPECT_RATIO, "16:9");
  assert.equal(IMAGE_MODEL, "image-01-live");
  assert.equal(IMAGE_REQUEST_TIMEOUT_MS, 55_000);
  assert.ok(prompt.length <= 900);
  assert.match(prompt, /月光下的无尽图书馆/);
  assert.match(prompt, /图书馆、月光、寻找/);
  assert.match(prompt, /不要出现文字|不要添加文字/);
  assert.match(prompt, /超现实主义/);
});
