import { and, asc, eq, ne, getDb, comments, commentInteractions, users, notifications, dreams, jsonError, parseJson, DEMO_USER_ID } from "../../../_lib";

async function loadComments(dreamId: number) {
  const db = getDb();
  const rows = await db.select({ comment: comments, user: users }).from(comments).innerJoin(users, eq(users.id, comments.userId)).where(and(eq(comments.dreamId, dreamId), ne(comments.status, "deleted"))).orderBy(asc(comments.createdAt));
  return Promise.all(rows.map(async ({ comment, user }) => {
    const [likes, mine] = await Promise.all([
      db.select({ id: commentInteractions.id }).from(commentInteractions).where(and(eq(commentInteractions.commentId, comment.id), eq(commentInteractions.kind, "like"))),
      db.select({ id: commentInteractions.id }).from(commentInteractions).where(and(eq(commentInteractions.commentId, comment.id), eq(commentInteractions.userId, DEMO_USER_ID), eq(commentInteractions.kind, "like"))),
    ]);
    return { ...comment, user: { id: user.id, displayName: user.displayName, avatar: user.avatar }, likes: likes.length, liked: mine.length > 0 };
  }));
}

export async function GET(_request: Request, context: { params: Promise<{ id:string }> }) {
  try { const { id } = await context.params; return Response.json({ comments: await loadComments(Number(id)) }); } catch (error) { return jsonError(error); }
}

export async function POST(request: Request, context: { params: Promise<{ id:string }> }) {
  try {
    const { id } = await context.params; const body = await parseJson<{ body?:string; parentId?:number }>(request);
    if (!body.body?.trim()) return Response.json({ error: "body is required" }, { status: 400 });
    const db = getDb(); const dreamId = Number(id);
    const [dream] = await db.select().from(dreams).where(eq(dreams.id, dreamId));
    if (!dream || dream.status === "archived" || (dream.visibility !== "public" && dream.userId !== DEMO_USER_ID)) return Response.json({ error: "dream is not available" }, { status: 403 });
    if (body.parentId) { const [parent] = await db.select().from(comments).where(and(eq(comments.id, body.parentId), eq(comments.dreamId, dreamId), ne(comments.status, "deleted"))); if (!parent) return Response.json({ error: "parent comment not found" }, { status: 400 }); }
    const [comment] = await db.insert(comments).values({ userId: DEMO_USER_ID, dreamId, body: body.body.trim(), parentId: body.parentId }).returning();
    if (dream.userId !== DEMO_USER_ID) await db.insert(notifications).values({ userId: dream.userId, kind: body.parentId ? "comment_reply" : "reply", title: body.parentId ? "有人回复了你的评论" : "有人回应了你的梦", body: body.body.trim(), entityId: dreamId });
    return Response.json({ comment: { ...comment, user: { id: DEMO_USER_ID, displayName: "望月者_莫言", avatar: (await db.select({ avatar: users.avatar }).from(users).where(eq(users.id, DEMO_USER_ID)))[0]?.avatar || "🌙", }, likes: 0, liked: false } }, { status: 201 });
  } catch (error) { return jsonError(error); }
}
