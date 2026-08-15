import { and, desc, eq, getDb, matches, messages, notifications, jsonError, parseJson, DEMO_USER_ID } from "../../../_lib";

export async function POST(request: Request, context: { params: Promise<{ id:string }> }) {
  try {
    const { id } = await context.params;
    const body = await parseJson<{ body?:string }>(request);
    const opening = body.body?.trim();
    if (!opening) return Response.json({ error: "opening body is required" }, { status: 400 });
    if (opening.length > 240) return Response.json({ error: "opening body is too long" }, { status: 400 });
    const db = getDb();
    const [match] = await db.select().from(matches).where(eq(matches.id, Number(id)));
    if (!match) return Response.json({ error: "match not found" }, { status: 404 });
    if (match.userAId !== DEMO_USER_ID && match.userBId !== DEMO_USER_ID) return Response.json({ error: "not allowed" }, { status: 403 });
    const receiverId = match.userAId === DEMO_USER_ID ? match.userBId : match.userAId;
    const initiatorId = match.initiatedBy || DEMO_USER_ID;
    if (initiatorId !== DEMO_USER_ID) return Response.json({ error: "only the match initiator can send the opening" }, { status: 403 });
    const [existing] = await db.select().from(messages).where(and(eq(messages.matchId, match.id), eq(messages.senderId, DEMO_USER_ID), eq(messages.messageType, "opening"))).orderBy(desc(messages.createdAt)).limit(1);
    if (existing) return Response.json({ message: existing, match, reused: true });
    const now = new Date().toISOString();
    const [message] = await db.insert(messages).values({ matchId: match.id, senderId: DEMO_USER_ID, receiverId, body: opening, messageType: "opening" }).returning();
    const [updatedMatch] = await db.update(matches).set({ initiatedBy: DEMO_USER_ID, initiatedAt: match.initiatedAt || now, status: "contacted", updatedAt: now }).where(eq(matches.id, match.id)).returning();
    await db.insert(notifications).values({ userId: receiverId, kind: "message", title: "收到一条梦境回应", body: "有人通过梦境匹配向你发来了一句开场白", entityId: message.id });
    return Response.json({ message, match: updatedMatch, reused: false }, { status: 201 });
  } catch (error) { return jsonError(error); }
}
