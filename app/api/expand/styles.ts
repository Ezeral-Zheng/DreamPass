const EXPANSION_INSTRUCTIONS: Record<string, string> = {
  更诗意: "强化诗意的意象、隐喻和语言节奏，让梦境更有余韵，但不要改变原本发生的事情。",
  补充细节: "补充视觉、听觉、触觉、气味、光线、空间和动作细节，让场景更具体，但不要新增关键人物或现实事实。",
  电影旁白: "使用电影旁白和镜头语言来扩写，加入远景、近景、切换和声音感，让画面像一段短片，但不要改变原本发生的事情。",
  短篇故事: "将梦境整理成有起承转合的短篇故事，补足开场、推进和收束，让结尾保留梦的开放感，但不要新增关键人物或现实事实。",
};

export function getExpansionInstruction(style?: string): string {
  return EXPANSION_INSTRUCTIONS[style || ""] || "以自然、克制的梦境文学风格扩写，保留原意并增加画面感。";
}

export function buildFallbackExpansion(text: string, style?: string): string {
  const source = text.trim();
  const endings: Record<string, string> = {
    更诗意: "月光像一层未说完的隐喻落在远处，梦里的道路仍向更深处延伸。",
    补充细节: "空气里有潮湿的气味，脚下的地面微微发凉，远处的声音随着光线一起变得清晰。",
    电影旁白: "镜头从远处缓慢推近，停在梦里那个最重要的瞬间；背景声渐弱，只留下你的呼吸。",
    短篇故事: "于是这段寻找暂时停在这里，答案没有出现，但故事留下了下一次醒来时可以继续的地方。",
  };
  return `${source}\n\n${endings[style || ""] || "远处的光线在梦境里缓慢流动，熟悉的场景被拉长成一条没有尽头的路。"}`;
}
