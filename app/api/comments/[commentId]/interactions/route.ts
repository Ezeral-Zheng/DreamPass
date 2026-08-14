import { and, eq, getDb, comments, commentInteractions, notifications, users, jsonError, parseJson, DEMO_USER_ID } from "../../../_lib";

export async function POST(request: Request, context: { params: Promise<{ commentId:string }> }) {
  try {
    const { commentId } = await context.params; const body = await parseJson<{ kind?:string }>(request); const kind = body.kind === "like" ? "like" : "like"; const db = getDb();
    const [comment] = await db.select().from(comments).where(and(eq(comments.id, Number(commentId)), eq(comments.status, "active"))); if (!comment) return Response.json({ error: "comment not found" }, { status: 404 });
    const [existing] = await db.select().from(commentInteractions).where(and(eq(commentInteractions.userId, DEMO_USER_ID), eq(commentInteractions.commentId, comment.id), eq(commentInteractions.kind, kind)));
    if (existing) { await db.delete(commentInteractions).where(eq(commentInteractions.id, existing.id)); return Response.json({ active: false, kind }); }
    await db.insert(commentInteractions).values({ userId: DEMO_USER_ID, commentId: comment.id, kind });
    if (comment.userId !== DEMO_USER_ID) { const [actor] = await db.select().from(users).where(eq(users.id, DEMO_USER_ID)); await db.insert(notifications).values({ userId: comment.userId, kind: "comment_like", title: "有人赞了你的评论", body: `${actor?.displayName || "有人"} 赞了你的评论`, entityId: comment.dreamId }); }
    return Response.json({ active: true, kind });
  } catch (error) { return jsonError(error); }
}
