import { and, count, eq, ne } from "drizzle-orm";
import { getDb, users, dreams, comments, interactions, notifications, DEMO_USER_ID, jsonError } from "../_lib";
import { demoDreams, demoUsers } from "./demo-seed";

export async function POST() {
  try {
    const db = getDb();
    const existing = await db.select({ value: count() }).from(users);
    for (const user of demoUsers) {
      const [existingUser] = await db.select({ id: users.id }).from(users).where(eq(users.id, user.id));
      if (existingUser) await db.update(users).set({ handle: user.handle, displayName: user.displayName, avatar: user.avatar, bio: user.bio }).where(eq(users.id, user.id));
      else await db.insert(users).values(user);
    }
    for (const dream of demoDreams) {
      const [existingDream] = await db.select({ id: dreams.id }).from(dreams).where(eq(dreams.id, dream.id));
      const values = { userId: dream.userId, title: dream.title, rawText: dream.rawText, mood: dream.mood, tags: JSON.stringify(dream.tags), imageUrl: dream.imageUrl, baseLikes: dream.baseLikes, baseSaves: dream.baseSaves, visibility: "public", status: "published" };
      if (existingDream) await db.update(dreams).set(values).where(eq(dreams.id, dream.id));
      else await db.insert(dreams).values({ id: dream.id, ...values });
    }
    await db.update(dreams).set({ status: "archived", updatedAt: new Date().toISOString() }).where(and(eq(dreams.userId, DEMO_USER_ID), eq(dreams.title, "没有尽头的图书馆"), eq(dreams.rawText, "我在一座没有尽头的图书馆里奔跑，远处有一扇门。"), ne(dreams.id, 1)));
    if (!(existing[0]?.value || 0)) {
      await db.insert(comments).values([{ userId: 2, dreamId: 1, body: "这个梦的空间感好强。" }, { userId: 3, dreamId: 1, body: "我也梦见过一扇打不开的门。" }]);
      await db.insert(interactions).values([{ userId: 2, dreamId: 1, kind: "like" }, { userId: 2, dreamId: 1, kind: "save" }, { userId: 3, dreamId: 1, kind: "save" }]);
      await db.insert(notifications).values([{ userId: 1, kind: "match", title: "梦境匹配成功", body: "你和「南光」的梦境有 86% 相似" }, { userId: 1, kind: "save", title: "多人收藏了你的梦境", body: "「漂在星河里的旧屋」等 12 人收藏了这条梦境", entityId: 1 }, { userId: 1, kind: "reply", title: "多人回应了你的梦", body: "「林间漫步」等 3 人回应了这条梦境", entityId: 1 }]);
    }
    const demoNotifications = await db.select().from(notifications).where(eq(notifications.userId, DEMO_USER_ID));
    for (const notification of demoNotifications) {
      if (!notification.entityId && (notification.kind === "save" || notification.kind === "reply")) {
        await db.update(notifications).set({ entityId: 1 }).where(eq(notifications.id, notification.id));
      }
    }
    return Response.json({ ok: true, seeded: !(existing[0]?.value || 0) }, { status: existing[0]?.value ? 200 : 201 });
  } catch (error) { return jsonError(error); }
}
