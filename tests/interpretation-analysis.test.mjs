import assert from "node:assert/strict";
import test from "node:test";
import { buildDreamAnalysis, normalizeEmotionDetails } from "../app/api/interpretations/analyze.ts";

test("normalizes legacy object-shaped emotion details", () => {
  assert.deepEqual(normalizeEmotionDetails({ 迷失: "可能对应方向感缺失。", 好奇: "可能反映对未知的吸引。" }), [
    { name: "迷失", reason: "可能对应方向感缺失。", intensity: "未标注" },
    { name: "好奇", reason: "可能反映对未知的吸引。", intensity: "未标注" },
  ]);
});

test("builds a grounded dream report from existing dream fields", () => {
  const report = buildDreamAnalysis({
    title: "失落的图书馆",
    rawText: "我在一座无尽的图书馆里奔跑，每一扇门后都是新的书架，但找不到出口。",
    expandedText: "远处的光线在书架间流动，我仍然寻找着出口。",
    mood: "迷失 · 好奇",
    tags: ["图书馆", "迷宫", "寻找"],
    createdAt: "2026-08-18 08:00:00",
    imageUrl: "https://example.com/dream.jpg",
    videoUrl: null,
  });

  assert.match(report.summary, /图书馆|寻找|出口/);
  assert.equal(report.inputSnapshot.rawText.includes("图书馆"), true);
  assert.deepEqual(report.inputSnapshot.tags, ["图书馆", "迷宫", "寻找"]);
  assert.ok(report.emotions.includes("迷失"));
  assert.ok(report.keywords.includes("图书馆"));
  assert.ok(report.symbols.some((item) => item.name === "门"));
  assert.match(report.narrative.pattern, /寻找/);
  assert.ok(report.questions.length >= 2);
  assert.ok(report.suggestions.length >= 1);
  assert.match(report.safetyNotice, /自我探索/);
});

test("does not invent missing dream facts in the fallback report", () => {
  const report = buildDreamAnalysis({
    title: "安静的水面",
    rawText: "我站在水边，看着水面慢慢恢复平静。",
    expandedText: null,
    mood: "平静",
    tags: [],
    createdAt: "2026-08-18 08:00:00",
    imageUrl: null,
    videoUrl: null,
  });

  assert.equal(report.inputSnapshot.rawText.includes("妈妈"), false);
  assert.equal(report.symbols.some((item) => item.name === "妈妈"), false);
});
