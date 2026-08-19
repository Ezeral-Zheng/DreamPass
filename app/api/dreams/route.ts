import { desc, eq, and, ne, sql, getDb, dreams, users, comments, interactions, commentInteractions, dreamMedia, jsonError, normalizeDream, parseJson, DEMO_USER_ID } from "../_lib";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const mine = url.searchParams.get("mine") === "true";
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const pageSize = Math.min(20, Math.max(1, Number(url.searchParams.get("pageSize") || 5)));
    const sort = url.searchParams.get("sort") === "popular" ? "popular" : "latest";
    const db = getDb();
    const baseWhere = mine ? and(eq(dreams.userId, DEMO_USER_ID), ne(dreams.status, "archived")) : and(eq(dreams.visibility, "public"), eq(dreams.status, "published"));
    const popularity = sql`(${dreams.baseLikes} + (SELECT count(*) FROM interactions WHERE interactions.dream_id = ${dreams.id} AND interactions.kind = 'like'))`;
    const rows = await db.select({ dream: dreams, user: users }).from(dreams).innerJoin(users, eq(users.id, dreams.userId)).where(baseWhere).orderBy(sort === "popular" ? desc(popularity) : desc(dreams.createdAt)).limit(pageSize).offset((page - 1) * pageSize);
    const result = await Promise.all(rows.map(async ({ dream, user }) => {
      const [likeRows, saveRows, replyRows, mediaRows, mineRows] = await Promise.all([
        db.select({ value: interactions.id }).from(interactions).where(and(eq(interactions.dreamId, dream.id), eq(interactions.kind, "like"))),
        db.select({ value: interactions.id }).from(interactions).where(and(eq(interactions.dreamId, dream.id), eq(interactions.kind, "save"))),
        db.select({ comment: comments, user: users }).from(comments).innerJoin(users, eq(users.id, comments.userId)).where(and(eq(comments.dreamId, dream.id), ne(comments.status, "deleted"))),
        db.select().from(dreamMedia).where(eq(dreamMedia.dreamId, dream.id)),
        db.select().from(interactions).where(and(eq(interactions.userId, DEMO_USER_ID), eq(interactions.dreamId, dream.id))),
      ]);
      const commentItems = await Promise.all(replyRows.map(async ({ comment, user: commentUser }) => {
        const [likes, mineLike] = await Promise.all([
          db.select({ id: commentInteractions.id }).from(commentInteractions).where(and(eq(commentInteractions.commentId, comment.id), eq(commentInteractions.kind, "like"))),
          db.select({ id: commentInteractions.id }).from(commentInteractions).where(and(eq(commentInteractions.commentId, comment.id), eq(commentInteractions.userId, DEMO_USER_ID), eq(commentInteractions.kind, "like"))),
        ]);
        return { ...comment, user: { id: commentUser.id, displayName: commentUser.displayName, avatar: commentUser.avatar }, likes: likes.length, liked: mineLike.length > 0 };
      }));
      return { ...normalizeDream(dream), user, likes: dream.baseLikes + likeRows.length, saves: dream.baseSaves + saveRows.length, liked: mineRows.some(x => x.kind === "like"), saved: mineRows.some(x => x.kind === "save"), media: mediaRows, comments: commentItems };
    }));
    return Response.json({ dreams: result, page, pageSize, sort, hasMore: result.length === pageSize });
  } catch (error) { return jsonError(error); }
}

export async function POST(request: Request) {
  try {
    const body = await parseJson<{ title?:string; rawText?:string; expandedText?:string; mood?:string; tags?:string[]; imageUrl?:string; visibility?:string; includeVideo?:boolean; includeMedia?:boolean }>(request);
    if (!body.rawText?.trim()) return Response.json({ error: "rawText is required" }, { status: 400 });
    const db = getDb(); const visibility = body.visibility || "private";
    const [dream] = await db.insert(dreams).values({ userId: DEMO_USER_ID, title: body.title?.trim() || "未命名梦境", rawText: body.rawText.trim(), expandedText: body.expandedText, mood: body.mood || "平静", tags: JSON.stringify(body.tags || []), imageUrl: body.imageUrl, visibility, status: visibility === "public" ? "published" : "draft" }).returning();
    if (body.includeMedia !== false) {
      const thumbnail = body.imageUrl || "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=900&h=560&fit=crop&auto=format";
      await db.insert(dreamMedia).values([{ dreamId:dream.id, userId:DEMO_USER_ID, type:"image", url:thumbnail, thumbnailUrl:thumbnail, status:"ready", prompt:dream.expandedText||dream.rawText, sortOrder:0 }, ...(body.includeVideo ? [{ dreamId:dream.id, userId:DEMO_USER_ID, type:"video", url:"https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4", thumbnailUrl:thumbnail, status:"ready", prompt:dream.expandedText||dream.rawText, sortOrder:1 }] : [])]);
    }
    return Response.json({ dream: normalizeDream(dream) }, { status: 201 });
  } catch (error) { return jsonError(error); }
}
