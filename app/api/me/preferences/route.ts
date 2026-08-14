import { eq, getDb, jsonError, parseJson, userPreferences, DEMO_USER_ID } from "../../_lib";

const defaults = { userId: DEMO_USER_ID, defaultVisibility: "private", allowMatching: true, allowStrangerReplies: true };

export async function GET() {
  try {
    const db = getDb();
    const [row] = await db.select().from(userPreferences).where(eq(userPreferences.userId, DEMO_USER_ID));
    return Response.json({ preferences: row || defaults });
  } catch (error) { return jsonError(error); }
}

export async function PATCH(request: Request) {
  try {
    const body = await parseJson<{ defaultVisibility?: string; allowMatching?: boolean; allowStrangerReplies?: boolean }>(request);
    const db = getDb();
    const values = {
      userId: DEMO_USER_ID,
      defaultVisibility: body.defaultVisibility === "public" ? "public" : "private",
      allowMatching: body.allowMatching !== false,
      allowStrangerReplies: body.allowStrangerReplies !== false,
      updatedAt: new Date().toISOString(),
    };
    const [row] = await db.insert(userPreferences).values(values).onConflictDoUpdate({ target: userPreferences.userId, set: values }).returning();
    return Response.json({ preferences: row });
  } catch (error) { return jsonError(error); }
}
