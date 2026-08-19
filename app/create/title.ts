export function deriveDreamTitle(rawText: string, tags: string[] = []): string {
  const firstSentence = rawText.trim().split(/[。！？!?\n]/)[0].trim();
  if (firstSentence) return firstSentence.length > 20 ? `${firstSentence.slice(0, 20)}…` : firstSentence;
  return tags[0] ? `${tags[0]}的梦境` : "未命名梦境";
}
