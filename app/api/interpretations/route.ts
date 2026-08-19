import { and, desc, eq, getDb, interpretations, dreams, jsonError, parseJson, DEMO_USER_ID, tags } from "../_lib";
import { analyzeDream, normalizeEmotionDetails, normalizeStringArray } from "./analyze";

function parseAnalysis(value: string) {
  try { return JSON.parse(value); } catch { return {}; }
}

export async function GET() {
  try {
    const db = getDb();
    const rows = await db.select().from(interpretations).where(eq(interpretations.userId, DEMO_USER_ID)).orderBy(desc(interpretations.createdAt));
    const latest = rows.filter((row, index, all) => all.findIndex(item => item.dreamId === row.dreamId) === index);
    return Response.json({ interpretations: latest.map(x => {
      const analysis = parseAnalysis(x.analysisJson) as Record<string, unknown>;
      return {
        ...x,
        analysis: {
          ...analysis,
          keywords: normalizeStringArray(analysis.keywords),
          emotions: normalizeStringArray(analysis.emotions),
          emotionDetails: normalizeEmotionDetails(analysis.emotionDetails),
          questions: normalizeStringArray(analysis.questions),
          suggestions: normalizeStringArray(analysis.suggestions),
        },
      };
    }) });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const body = await parseJson<{ dreamId?:number; interpretationId?:number; feedback?:string }>(request);
    const db = getDb();
    if (body.feedback && body.interpretationId) {
      const [updated] = await db.update(interpretations).set({ feedback: body.feedback, updatedAt: new Date().toISOString() }).where(and(eq(interpretations.id, body.interpretationId), eq(interpretations.userId, DEMO_USER_ID))).returning();
      return Response.json({ interpretation: updated });
    }
    if (!body.dreamId) return Response.json({ error: "dreamId is required" }, { status: 400 });
    const [dream] = await db.select().from(dreams).where(eq(dreams.id, body.dreamId));
    if (!dream || (dream.visibility !== "public" && dream.userId !== DEMO_USER_ID)) return Response.json({ error: "dream not found" }, { status: 404 });
    const analysis = await analyzeDream({
      title: dream.title,
      rawText: dream.rawText,
      expandedText: dream.expandedText,
      mood: dream.mood,
      tags: tags(dream.tags),
      createdAt: dream.createdAt,
      imageUrl: dream.imageUrl,
      videoUrl: dream.videoUrl,
    });
    const [existing] = await db.select().from(interpretations).where(and(eq(interpretations.userId, DEMO_USER_ID), eq(interpretations.dreamId, dream.id))).orderBy(desc(interpretations.createdAt)).limit(1);
    const values = { summary: analysis.summary, analysisJson: JSON.stringify(analysis), updatedAt: new Date().toISOString() };
    const [interpretation] = existing
      ? await db.update(interpretations).set(values).where(eq(interpretations.id, existing.id)).returning()
      : await db.insert(interpretations).values({ userId: DEMO_USER_ID, dreamId: dream.id, ...values }).returning();
    return Response.json({ interpretation: { ...interpretation, analysis } }, { status: existing ? 200 : 201 });
  } catch (error) { return jsonError(error); }
}
