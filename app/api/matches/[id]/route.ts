import { and, eq, getDb, matches, messages, users, dreams, jsonError, DEMO_USER_ID } from "../../_lib";

export async function GET(_request: Request, context: { params: Promise<{ id:string }> }) {
  try {
    const { id } = await context.params;
    const db = getDb();
    const [match] = await db.select().from(matches).where(eq(matches.id, Number(id)));
    if (!match || (match.userAId !== DEMO_USER_ID && match.userBId !== DEMO_USER_ID)) return Response.json({ error: "match not found" }, { status: 404 });
    const otherUserId = match.userAId === DEMO_USER_ID ? match.userBId : match.userAId;
    const [user] = await db.select().from(users).where(eq(users.id, otherUserId));
    const publicDreams = await db.select().from(dreams).where(and(eq(dreams.userId, otherUserId), eq(dreams.visibility, "public"), eq(dreams.status, "published")));
    const conversation = await db.select().from(messages).where(eq(messages.matchId, match.id));
    const hasOtherReply = conversation.some(message => message.senderId === otherUserId);
    let currentMatch = match;
    if (hasOtherReply && match.status !== "unlocked") {
      const [updated] = await db.update(matches).set({ status: "unlocked", unlockedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }).where(eq(matches.id, match.id)).returning();
      currentMatch = updated;
    }
    return Response.json({ match: currentMatch, user, dreams: publicDreams, unlocked: hasOtherReply, hasOtherReply });
  } catch (error) { return jsonError(error); }
}
