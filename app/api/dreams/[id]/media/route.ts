import { desc, eq, getDb, dreamMedia, dreams, jsonError, DEMO_USER_ID } from "../../../_lib";

export async function GET(_request: Request, context: { params: Promise<{ id:string }> }) {
  try { const { id } = await context.params; const db = getDb(); const [dream] = await db.select().from(dreams).where(eq(dreams.id, Number(id))); if (!dream || dream.status === "archived" || (dream.visibility !== "public" && dream.userId !== DEMO_USER_ID)) return Response.json({ error: "dream not found" }, { status: 404 }); const media = await db.select().from(dreamMedia).where(eq(dreamMedia.dreamId, dream.id)).orderBy(desc(dreamMedia.sortOrder), desc(dreamMedia.createdAt)); return Response.json({ media }); } catch (error) { return jsonError(error); }
}
