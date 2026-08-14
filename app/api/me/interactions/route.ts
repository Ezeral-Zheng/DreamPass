import { and, desc, eq, getDb, interactions, dreams, users, comments, commentInteractions, dreamMedia, jsonError, normalizeDream, DEMO_USER_ID } from "../../_lib";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const kind = url.searchParams.get("kind") === "like" ? "like" : "save";
    const db = getDb();
    const rows = await db.select({ interaction: interactions, dream: dreams, user: users }).from(interactions).innerJoin(dreams, eq(dreams.id, interactions.dreamId)).innerJoin(users, eq(users.id, dreams.userId)).where(and(eq(interactions.userId, DEMO_USER_ID), eq(interactions.kind, kind))).orderBy(desc(interactions.createdAt));
    const items = await Promise.all(rows.filter(({ dream }) => dream.status !== "archived").map(async ({ interaction, dream, user }) => {
      const [media, replyRows] = await Promise.all([
        db.select().from(dreamMedia).where(eq(dreamMedia.dreamId, dream.id)).orderBy(desc(dreamMedia.sortOrder)),
        db.select({ comment: comments, user: users }).from(comments).innerJoin(users, eq(users.id, comments.userId)).where(and(eq(comments.dreamId, dream.id), eq(comments.status, "active"))).orderBy(desc(comments.createdAt)),
      ]);
      const commentItems = await Promise.all(replyRows.map(async ({ comment, user: commentUser }) => {
        const likes = await db.select({ id: commentInteractions.id }).from(commentInteractions).where(and(eq(commentInteractions.commentId, comment.id), eq(commentInteractions.kind, "like")));
        return { ...comment, user: { id: commentUser.id, displayName: commentUser.displayName, avatar: commentUser.avatar }, likes: likes.length, liked: false };
      }));
      const counts = await db.select({ id: interactions.id, kind: interactions.kind }).from(interactions).where(eq(interactions.dreamId, dream.id));
      return { interaction, dream: { ...normalizeDream(dream), user, likes: dream.baseLikes + counts.filter(x => x.kind === "like").length, saves: dream.baseSaves + counts.filter(x => x.kind === "save").length, media, comments: commentItems } };
    }));
    return Response.json({ items });
  } catch (error) { return jsonError(error); }
}
