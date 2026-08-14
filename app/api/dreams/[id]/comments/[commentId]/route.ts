import { and, eq, getDb, comments, dreams, jsonError, DEMO_USER_ID } from "../../../../_lib";

export async function DELETE(_request: Request, context: { params: Promise<{ id:string; commentId:string }> }) {
  try { const { id, commentId } = await context.params; const db = getDb(); const [comment] = await db.select().from(comments).where(and(eq(comments.id, Number(commentId)), eq(comments.dreamId, Number(id)))); if (!comment) return Response.json({ error: "comment not found" }, { status: 404 }); const [dream] = await db.select().from(dreams).where(eq(dreams.id, comment.dreamId)); if (comment.userId !== DEMO_USER_ID && dream?.userId !== DEMO_USER_ID) return Response.json({ error: "not allowed" }, { status: 403 }); await db.update(comments).set({ body: "该评论已删除", status: "deleted", updatedAt: new Date().toISOString() }).where(eq(comments.id, Number(commentId))); return Response.json({ ok: true });
  } catch (error) { return jsonError(error); }
}
