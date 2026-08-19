import { and, eq, getDb, mediaJobs, dreamMedia, dreams, jsonError, parseJson, DEMO_USER_ID } from "../../_lib";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const db = getDb();
    const [job] = await db.select().from(mediaJobs).where(and(eq(mediaJobs.id, Number(id)), eq(mediaJobs.userId, DEMO_USER_ID)));
    if (!job) return Response.json({ error: "job not found" }, { status: 404 });
    return Response.json({ job });
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const body = await parseJson<{ action?: "accept" | "reject" }>(request);
    const db = getDb();
    const [job] = await db.select().from(mediaJobs).where(and(eq(mediaJobs.id, Number(id)), eq(mediaJobs.userId, DEMO_USER_ID)));
    if (!job) return Response.json({ error: "job not found" }, { status: 404 });
    if (body.action === "reject") {
      const [updated] = await db.update(mediaJobs).set({ status: "rejected", updatedAt: new Date().toISOString() }).where(eq(mediaJobs.id, job.id)).returning();
      return Response.json({ job: updated });
    }
    if (body.action !== "accept" || job.status !== "ready" || !job.resultUrl) return Response.json({ error: "job is not ready" }, { status: 409 });
    const [dream] = await db.select().from(dreams).where(eq(dreams.id, job.dreamId));
    if (!dream) return Response.json({ error: "dream not found" }, { status: 404 });
    const [media] = await db.insert(dreamMedia).values({ dreamId: job.dreamId, userId: DEMO_USER_ID, type: job.kind, url: job.resultUrl, thumbnailUrl: job.resultUrl, status: "ready", prompt: job.prompt, style: job.style, sortOrder: 10 }).returning();
    const [updatedDream] = await db.update(dreams).set({ imageUrl: job.kind === "image" ? job.resultUrl : dream.imageUrl, updatedAt: new Date().toISOString() }).where(eq(dreams.id, dream.id)).returning();
    const [updatedJob] = await db.update(mediaJobs).set({ status: "accepted", updatedAt: new Date().toISOString() }).where(eq(mediaJobs.id, job.id)).returning();
    return Response.json({ job: updatedJob, media, dream: updatedDream });
  } catch (error) { return jsonError(error); }
}
