import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { getRequestExecutionContext } from "vinext/shims/request-context";
import { desc, eq, getDb, mediaJobs, dreams, jsonError, parseJson, DEMO_USER_ID, tags } from "../_lib";
import { buildDreamImagePrompt, requestSeedreamImage } from "./seedream";

const fallbackImage = "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=900&h=560&fit=crop&auto=format";
const fallbackVideo = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

async function persistImage(remoteUrl: string, jobId: number): Promise<string> {
  const response = await fetch(remoteUrl);
  if (!response.ok) throw new Error(`failed to download generated image: ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  try {
    const directory = path.join(process.cwd(), "public", "generated");
    await mkdir(directory, { recursive: true });
    const filename = `dream-${jobId}.png`;
    await writeFile(path.join(directory, filename), bytes);
    return `/generated/${filename}`;
  } catch {
    return remoteUrl;
  }
}

export async function processImageJob(jobId: number, dreamId: number, style?: string) {
  const db = getDb();
  const [dream] = await db.select().from(dreams).where(eq(dreams.id, dreamId));
  if (!dream) throw new Error("dream not found");
  const prompt = buildDreamImagePrompt({ title: dream.title, rawText: dream.rawText, expandedText: dream.expandedText, mood: dream.mood, tags: tags(dream.tags), style });
  try {
    let resultUrl = dream.imageUrl || fallbackImage;
    let provider = "local-fallback";
    if (process.env.ARK_API_KEY) {
      const remoteUrl = await requestSeedreamImage(prompt, process.env.ARK_API_KEY, process.env.ARK_IMAGE_MODEL || undefined);
      resultUrl = remoteUrl;
      provider = "volcengine-seedream-4.0";
    }
    const [updatedJob] = await db.update(mediaJobs).set({ status: "ready", resultUrl, prompt: `${prompt}\nprovider:${provider}`, updatedAt: new Date().toISOString() }).where(eq(mediaJobs.id, jobId)).returning();
    if (provider === "minimax") {
      void persistImage(resultUrl, jobId).then(async localUrl => {
        if (localUrl !== resultUrl) {
          await db.update(mediaJobs).set({ resultUrl: localUrl, updatedAt: new Date().toISOString() }).where(eq(mediaJobs.id, jobId));
        }
      }).catch(() => undefined);
    }
    return updatedJob;
  } catch (error) {
    const message = error instanceof Error ? error.message : "media generation failed";
    const [failedJob] = await db.update(mediaJobs).set({ status: "failed", error: message, updatedAt: new Date().toISOString() }).where(eq(mediaJobs.id, jobId)).returning();
    return failedJob;
  }
}

export async function GET() {
  try {
    const db = getDb();
    const rows = await db.select().from(mediaJobs).where(eq(mediaJobs.userId, DEMO_USER_ID)).orderBy(desc(mediaJobs.createdAt));
    return Response.json({ jobs: rows });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const body = await parseJson<{ dreamId?: number; kind?: "image" | "video"; style?: string; prompt?: string }>(request);
    if (!body.dreamId || !body.kind) return Response.json({ error: "dreamId and kind are required" }, { status: 400 });
    const db = getDb();
    const [dream] = await db.select().from(dreams).where(eq(dreams.id, body.dreamId));
    if (!dream || (dream.userId !== DEMO_USER_ID && dream.visibility !== "public")) return Response.json({ error: "dream not found" }, { status: 404 });
    const prompt = body.prompt || buildDreamImagePrompt({ title: dream.title, rawText: dream.rawText, expandedText: dream.expandedText, mood: dream.mood, tags: tags(dream.tags), style: body.style });
    const [job] = await db.insert(mediaJobs).values({ userId: DEMO_USER_ID, dreamId: dream.id, kind: body.kind, style: body.style, prompt, status: "processing" }).returning();
    if (body.kind === "image") {
      const imageJobPromise = processImageJob(job.id, dream.id, body.style);
      const executionContext = getRequestExecutionContext();
      if (executionContext) executionContext.waitUntil(imageJobPromise);
      else void imageJobPromise;
    }
    else void db.update(mediaJobs).set({ status: "ready", resultUrl: fallbackVideo, updatedAt: new Date().toISOString() }).where(eq(mediaJobs.id, job.id));
    return Response.json({ job, status: "processing" }, { status: 202 });
  } catch (error) { return jsonError(error); }
}
