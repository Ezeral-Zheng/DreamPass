import { and, desc, eq, ne, getDb, comments, dreams, interactions, jsonError, notifications, users, DEMO_USER_ID } from "../../_lib";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const db = getDb();
    const [notification] = await db.select().from(notifications).where(and(eq(notifications.id, Number(id)), eq(notifications.userId, DEMO_USER_ID)));
    if (!notification) return Response.json({ error: "notification not found" }, { status: 404 });

    if (notification.entityId && (notification.kind === "save" || notification.kind === "like")) {
      const [dream] = await db.select({ id: dreams.id, title: dreams.title, imageUrl: dreams.imageUrl }).from(dreams).where(eq(dreams.id, notification.entityId));
      const actors = await db.select({ id: users.id, displayName: users.displayName, avatar: users.avatar, createdAt: interactions.createdAt })
        .from(interactions).innerJoin(users, eq(users.id, interactions.userId))
        .where(and(eq(interactions.dreamId, notification.entityId), eq(interactions.kind, notification.kind), ne(interactions.userId, DEMO_USER_ID))).orderBy(desc(interactions.createdAt));
      await db.update(notifications).set({ readAt: new Date().toISOString() }).where(eq(notifications.id, notification.id));
      return Response.json({ notification: { ...notification, readAt: new Date().toISOString() }, dream, actors, replies: [] });
    }

    if (notification.entityId && (notification.kind === "reply" || notification.kind === "comment_reply")) {
      const [dream] = await db.select({ id: dreams.id, title: dreams.title, imageUrl: dreams.imageUrl }).from(dreams).where(eq(dreams.id, notification.entityId));
      const replies = await db.select({ id: comments.id, body: comments.body, parentId: comments.parentId, createdAt: comments.createdAt, userId: users.id, displayName: users.displayName, avatar: users.avatar })
        .from(comments).innerJoin(users, eq(users.id, comments.userId))
        .where(and(eq(comments.dreamId, notification.entityId), eq(comments.status, "active"), ne(comments.userId, DEMO_USER_ID))).orderBy(desc(comments.createdAt));
      await db.update(notifications).set({ readAt: new Date().toISOString() }).where(eq(notifications.id, notification.id));
      return Response.json({ notification: { ...notification, readAt: new Date().toISOString() }, dream, actors: [], replies });
    }

    await db.update(notifications).set({ readAt: new Date().toISOString() }).where(eq(notifications.id, notification.id));
    return Response.json({ notification: { ...notification, readAt: new Date().toISOString() }, dream: null, actors: [], replies: [] });
  } catch (error) { return jsonError(error); }
}
