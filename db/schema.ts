import { sql } from "drizzle-orm";
import { integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

const timestamps = { createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`), updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`) };

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  handle: text("handle").notNull(), displayName: text("display_name").notNull(), avatar: text("avatar").notNull().default("梦"), bio: text("bio").notNull().default("住在自己的梦里"), ...timestamps,
}, t => ({ handleIdx: uniqueIndex("users_handle_idx").on(t.handle) }));

export const userPreferences = sqliteTable("user_preferences", {
  userId: integer("user_id").primaryKey().references(() => users.id),
  defaultVisibility: text("default_visibility").notNull().default("private"),
  allowMatching: integer("allow_matching", { mode: "boolean" }).notNull().default(true),
  allowStrangerReplies: integer("allow_stranger_replies", { mode: "boolean" }).notNull().default(true),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const dreams = sqliteTable("dreams", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), title: text("title").notNull(), rawText: text("raw_text").notNull(), expandedText: text("expanded_text"), mood: text("mood").notNull().default("平静"), tags: text("tags_json").notNull().default("[]"), imageUrl: text("image_url"), videoUrl: text("video_url"), baseLikes: integer("base_likes").notNull().default(0), baseSaves: integer("base_saves").notNull().default(0), visibility: text("visibility").notNull().default("public"), status: text("status").notNull().default("published"), ...timestamps,
});

export const interactions = sqliteTable("interactions", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), dreamId: integer("dream_id").notNull().references(() => dreams.id), kind: text("kind").notNull(), ...timestamps,
}, t => ({ uniqueAction: uniqueIndex("interactions_user_dream_kind_idx").on(t.userId, t.dreamId, t.kind) }));

export const comments = sqliteTable("comments", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), dreamId: integer("dream_id").notNull().references(() => dreams.id), body: text("body").notNull(), parentId: integer("parent_id"), status: text("status").notNull().default("active"), ...timestamps,
});

export const commentInteractions = sqliteTable("comment_interactions", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), commentId: integer("comment_id").notNull().references(() => comments.id), kind: text("kind").notNull(), ...timestamps,
}, t => ({ uniqueAction: uniqueIndex("comment_interactions_user_comment_kind_idx").on(t.userId, t.commentId, t.kind) }));

export const dreamMedia = sqliteTable("dream_media", {
  id: integer("id").primaryKey({ autoIncrement: true }), dreamId: integer("dream_id").notNull().references(() => dreams.id), userId: integer("user_id").notNull().references(() => users.id), type: text("type").notNull(), url: text("url"), thumbnailUrl: text("thumbnail_url"), status: text("status").notNull().default("queued"), prompt: text("prompt"), style: text("style"), sortOrder: integer("sort_order").notNull().default(0), error: text("error"), ...timestamps,
});

export const matches = sqliteTable("matches", {
  id: integer("id").primaryKey({ autoIncrement: true }), userAId: integer("user_a_id").notNull().references(() => users.id), userBId: integer("user_b_id").notNull().references(() => users.id), dreamAId: integer("dream_a_id").notNull().references(() => dreams.id), dreamBId: integer("dream_b_id").notNull().references(() => dreams.id), score: integer("score").notNull().default(0), status: text("status").notNull().default("suggested"), initiatedBy: integer("initiated_by").references(() => users.id), initiatedAt: text("initiated_at"), unlockedAt: text("unlocked_at"), ...timestamps,
});

export const messages = sqliteTable("messages", {
  id: integer("id").primaryKey({ autoIncrement: true }), matchId: integer("match_id").references(() => matches.id), senderId: integer("sender_id").notNull().references(() => users.id), receiverId: integer("receiver_id").notNull().references(() => users.id), body: text("body").notNull(), messageType: text("message_type").notNull().default("chat"), readAt: text("read_at"), ...timestamps,
});

export const interpretations = sqliteTable("interpretations", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), dreamId: integer("dream_id").notNull().references(() => dreams.id), summary: text("summary").notNull(), analysisJson: text("analysis_json").notNull().default("{}"), feedback: text("feedback"), ...timestamps,
});

export const mediaJobs = sqliteTable("media_jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), dreamId: integer("dream_id").notNull().references(() => dreams.id), kind: text("kind").notNull(), style: text("style"), prompt: text("prompt"), status: text("status").notNull().default("queued"), resultUrl: text("result_url"), error: text("error"), ...timestamps,
});

export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), kind: text("kind").notNull(), title: text("title").notNull(), body: text("body").notNull(), entityId: integer("entity_id"), readAt: text("read_at"), ...timestamps,
});

export const userRelations = sqliteTable("user_relations", {
  id: integer("id").primaryKey({ autoIncrement: true }), userId: integer("user_id").notNull().references(() => users.id), targetUserId: integer("target_user_id").notNull().references(() => users.id), kind: text("kind").notNull(), ...timestamps,
}, t => ({ uniqueRelation: uniqueIndex("user_relations_user_target_kind_idx").on(t.userId, t.targetUserId, t.kind) }));

export const reports = sqliteTable("reports", {
  id: integer("id").primaryKey({ autoIncrement: true }), reporterId: integer("reporter_id").notNull().references(() => users.id), dreamId: integer("dream_id").references(() => dreams.id), commentId: integer("comment_id").references(() => comments.id), targetUserId: integer("target_user_id").references(() => users.id), reason: text("reason").notNull(), status: text("status").notNull().default("pending"), ...timestamps,
});
