import { count, eq } from "drizzle-orm";
import { getDb, users, dreams, comments, interactions, notifications, DEMO_USER_ID, jsonError } from "../_lib";

const imageUrls = ["https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=900&h=560&fit=crop&auto=format", "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=900&h=560&fit=crop&auto=format", "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=900&h=560&fit=crop&auto=format"];
const seed = [
  ["失落的图书馆", "我在一座无尽的图书馆里奔跑，每一扇门后都是新的书架，但找不到出口。", "迷失 · 好奇", ["图书馆","迷宫","寻找"]],
  ["星河中的旧家", "童年的房子漂浮在银河里，妈妈站在门口，但无论我怎么跑都无法靠近。", "思念 · 悲伤", ["家","星空","追逐","妈妈"]],
  ["会说话的森林", "森林里每一棵树都低声说我的名字，声音从地底传来，有奇怪的平静。", "平静 · 神秘", ["森林","声音","神秘"]],
  ["倒流的河", "我站在河边，看见所有漂走的东西一点点回到手里，最后回来的却是一张旧车票。", "释然 · 奇异", ["河流","车票","时间"]],
  ["没有出口的车站", "电子屏上的每一班车都写着我的名字，可我不知道应该登上哪一班。", "紧张 · 等待", ["车站","选择","夜晚"]],
];
const seedEngagement = [{ likes: 247, saves: 86 }, { likes: 512, saves: 129 }, { likes: 183, saves: 54 }, { likes: 98, saves: 31 }, { likes: 321, saves: 72 }];

export async function POST() {
  try {
    const db = getDb();
    const existing = await db.select({ value: count() }).from(users);
    if ((existing[0]?.value || 0) > 0) { await db.update(comments).set({ status: "deleted" }).where(eq(comments.body, "该评论已删除")); for (let i = 0; i < seedEngagement.length; i++) await db.update(dreams).set({ baseLikes: seedEngagement[i].likes, baseSaves: seedEngagement[i].saves }).where(eq(dreams.id, i + 1)); return Response.json({ ok: true, seeded: false }); }
    await db.insert(users).values([
      { id: 1, handle: "wangyuezhe", displayName: "望月者_莫言", avatar: "🌙", bio: "住在自己的梦里" },
      { id: 2, handle: "nanfanglaixin", displayName: "南方来信", avatar: "🚪", bio: "在梦里寻找出口" },
      { id: 3, handle: "linjianmanbu", displayName: "林间漫步", avatar: "🌲", bio: "听见森林的声音" },
    ]);
    for (let i = 0; i < seed.length; i++) {
      const [title, rawText, mood, tagList] = seed[i];
      await db.insert(dreams).values({ userId: i === 3 ? 2 : i === 2 ? 3 : DEMO_USER_ID, title, rawText, mood, tags: JSON.stringify(tagList), imageUrl: imageUrls[i % 3], baseLikes: seedEngagement[i].likes, baseSaves: seedEngagement[i].saves, visibility: "public", status: "published" });
    }
    await db.insert(comments).values([{ userId: 2, dreamId: 1, body: "这个梦的空间感好强。" }, { userId: 3, dreamId: 1, body: "我也梦见过一扇打不开的门。" }]);
    await db.insert(interactions).values([{ userId: 2, dreamId: 1, kind: "like" }, { userId: 2, dreamId: 1, kind: "save" }, { userId: 3, dreamId: 1, kind: "save" }]);
    await db.insert(notifications).values([{ userId: 1, kind: "match", title: "梦境匹配成功", body: "你和「南方来信」的梦境有 86% 相似" }, { userId: 1, kind: "save", title: "多人收藏了你的梦境", body: "「星河中的旧家」等 12 人收藏了这条梦境" }, { userId: 1, kind: "reply", title: "多人回应了你的梦", body: "「林间漫步」等 3 人回应了你的梦境" }]);
    return Response.json({ ok: true, seeded: true }, { status: 201 });
  } catch (error) { return jsonError(error); }
}
