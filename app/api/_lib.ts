import { asc, desc, eq, and, ne, or, sql } from "drizzle-orm";
import { getDb } from "../../db";
import { users, userPreferences, dreams, interactions, comments, commentInteractions, dreamMedia, notifications, matches, messages, interpretations, mediaJobs, userRelations, reports } from "../../db/schema";

export { asc, and, desc, eq, ne, or, sql, getDb, users, userPreferences, dreams, interactions, comments, commentInteractions, dreamMedia, notifications, matches, messages, interpretations, mediaJobs, userRelations, reports };
export const DEMO_USER_ID = 1;

export function jsonError(error: unknown, status = 500) {
  const message = error instanceof Error ? error.message : "Unexpected error";
  return Response.json({ error: message }, { status });
}

export function parseJson<T>(request: Request): Promise<T> { return request.json() as Promise<T>; }
export function tags(value: string | string[] | null | undefined): string[] { if (Array.isArray(value)) return value.filter((item): item is string => typeof item === "string"); try { const parsed = JSON.parse(value || "[]"); return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []; } catch { return []; } }
export function normalizeDream(row: typeof dreams.$inferSelect) { return { ...row, tags: tags(row.tags) }; }
export function canViewDream(dream: typeof dreams.$inferSelect, userId = DEMO_USER_ID) { return dream.status !== "archived" && (dream.visibility === "public" || dream.userId === userId); }
