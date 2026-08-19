export const DREAM_MOODS = ["平静", "好奇", "紧张", "害怕", "难过", "思念", "兴奋", "说不清"];
export const DREAM_TAG_SUGGESTIONS = ["人物", "地点", "追逐", "寻找", "门", "水", "家", "夜晚", "声音", "时间"];

export function normalizeDreamTags(tags: string[]) {
  return [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))].slice(0, 5);
}

export function validateDreamMetadata(mood: string, tags: string[]) {
  if (!mood.trim()) return "先选一个醒来时最接近的情绪";
  if (!normalizeDreamTags(tags).length) return "至少添加一个梦境标签";
  return "";
}
