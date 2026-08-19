export type DreamAnalysisInput = {
  title: string;
  rawText: string;
  expandedText?: string | null;
  mood?: string | null;
  tags?: string[];
  createdAt?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
};

export type DreamAnalysis = {
  inputSnapshot: DreamAnalysisInput;
  summary: string;
  keywords: string[];
  keywordDetails: Array<{ value: string; type: string }>;
  emotions: string[];
  emotionDetails: Array<{ name: string; reason: string; intensity: string }>;
  symbols: Array<{ name: string; meaning: string; evidence: string }>;
  narrative: { pattern: string; description: string };
  questions: string[];
  suggestions: string[];
  safetyNotice: string;
  safetyLevel: "normal" | "support";
  provider: "deepseek" | "local-fallback";
};

const safetyNotice = "这份解读仅用于自我探索，不构成医学、心理或其他专业诊断。";
const symbolMeanings: Record<string, string> = {
  门: "可能与选择、转变、边界或尚未面对的机会有关",
  出口: "可能与方向感、解决方式或离开当前状态的愿望有关",
  水: "常常让人联想到情绪的流动、平静或变化",
  家: "可能与熟悉感、归属、记忆或关系有关",
  森林: "可能与未知、探索、独处或生命力有关",
  车站: "可能与等待、方向选择或人生阶段的转换有关",
  镜子: "可能与自我观察、身份感或重新认识自己有关",
  书: "可能与知识、记忆、答案或尚未读懂的经验有关",
  旧车票: "可能与过去的经历、离开或某段旅程有关",
  星空: "可能与遥远的愿望、想象或渺小感有关",
};

const keywordTypes: Record<string, string> = {
  图书馆: "场景", 迷宫: "场景", 森林: "场景", 车站: "场景", 家: "场景", 河流: "场景", 水: "场景", 夜晚: "场景", 星空: "场景",
  门: "意象", 出口: "意象", 书: "意象", 镜子: "意象", 车票: "意象", 声音: "意象",
  寻找: "动作", 奔跑: "动作", 追逐: "动作", 等待: "动作", 离开: "动作", 回头: "动作",
};

const unique = (values: string[]) => [...new Set(values.filter(Boolean))];
const containsAny = (text: string, words: string[]) => words.filter((word) => text.includes(word));

export function normalizeStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0) : [];
}

export function normalizeEmotionDetails(value: unknown): Array<{ name: string; reason: string; intensity: string }> {
  if (Array.isArray(value)) {
    return value.filter((item): item is { name: string; reason: string; intensity: string } => Boolean(item && typeof item === "object" && typeof (item as { name?: unknown }).name === "string")).map((item) => ({
      name: item.name,
      reason: typeof item.reason === "string" ? item.reason : "这条情绪线索来自梦境记录中的描述。",
      intensity: typeof item.intensity === "string" ? item.intensity : "未标注",
    }));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).filter(([, reason]) => typeof reason === "string").map(([name, reason]) => ({ name, reason, intensity: "未标注" }));
  }
  return [];
}

function intensityFor(mood: string, name: string) {
  if (mood.includes(name)) return "明确";
  if (["害怕", "恐惧", "焦虑", "紧张"].includes(name)) return "中等";
  return "轻微";
}

function localAnalysis(input: DreamAnalysisInput): DreamAnalysis {
  const rawText = input.rawText.trim();
  const text = `${rawText} ${input.expandedText || ""} ${(input.tags || []).join(" ")} ${input.mood || ""}`;
  const matchedKeywords = unique([
    ...(input.tags || []),
    ...Object.keys(keywordTypes).filter((word) => text.includes(word)),
  ]).slice(0, 8);
  const matchedSymbols = unique(Object.keys(symbolMeanings).filter((word) => text.includes(word))).slice(0, 5);
  const moodWords = unique((input.mood || "").split(/[·,，、\s]+/));
  const inferredEmotions = [
    ...(moodWords.length ? moodWords : []),
    ...(containsAny(text, ["奔跑", "逃", "追逐", "找不到", "无法", "没有出口"]).length ? ["紧张"] : []),
    ...(containsAny(text, ["寻找", "靠近", "好奇", "发现"]).length ? ["好奇"] : []),
    ...(containsAny(text, ["平静", "安静", "释然"]).length ? ["平静"] : []),
    ...(containsAny(text, ["旧家", "妈妈", "童年", "过去"]).length ? ["思念"] : []),
  ];
  const emotions = unique(inferredEmotions).slice(0, 4);
  const hasSearch = containsAny(text, ["寻找", "找", "奔跑", "追逐", "靠近"]).length > 0;
  const hasObstacle = containsAny(text, ["找不到", "无法", "没有出口", "打不开", "离不开"]).length > 0;
  const pattern = hasSearch && hasObstacle ? "寻找—受阻—未完成" : hasSearch ? "靠近—探索—继续前行" : "进入—感受—观察";
  const narrativeDescription = hasSearch && hasObstacle
    ? "梦境中有明确的目标，但过程被某种阻碍拉长，最后没有形成完整的结束。"
    : "梦境更像是一段持续观察和感受的过程，重点在于其中的氛围与变化。";
  const emotionDetails = emotions.map((name) => ({
    name,
    reason: input.mood?.includes(name) ? "这是你在梦境记录中标记的情绪" : `梦中的${hasObstacle ? "受阻和反复" : "行动与氛围"}让人联想到这种感受`,
    intensity: intensityFor(input.mood || "", name),
  }));
  const symbols = matchedSymbols.map((name) => ({
    name,
    meaning: symbolMeanings[name],
    evidence: `“${name}”出现在梦境描述或已有标签中，结合梦境上下文，它可能是一个值得留意的线索。`,
  }));
  const primary = matchedSymbols[0] || matchedKeywords[0] || "梦境中的场景";
  const subject = hasSearch ? "寻找方向、面对未知和未完成感" : "当下的感受与内在变化";
  const questions = hasSearch
    ? [`最近有没有一件事让你感到一直在寻找出口？`, `梦里的${primary}如果发生变化，你希望它把你带向哪里？`, "这个梦结束时，你更接近答案，还是更想暂时停下来？"]
    : [`梦里的${primary}让你最先想到现实中的什么？`, "如果把这个梦停在一个画面上，你最想保留哪一刻？"];
  const support = containsAny(text, ["自杀", "自伤", "不想活", "失眠", "创伤"]).length > 0;
  return {
    inputSnapshot: { ...input, tags: input.tags || [] },
    summary: `这可能是一场关于${subject}的梦。${primary}和梦里的行动过程，比单独的象征解释更值得被留意。`,
    keywords: matchedKeywords.length ? matchedKeywords : [primary],
    keywordDetails: (matchedKeywords.length ? matchedKeywords : [primary]).map((value) => ({ value, type: keywordTypes[value] || "线索" })),
    emotions: emotions.length ? emotions : ["平静"],
    emotionDetails: emotionDetails.length ? emotionDetails : [{ name: "平静", reason: "梦境描述中没有明确的强烈情绪线索", intensity: "轻微" }],
    symbols,
    narrative: { pattern, description: narrativeDescription },
    questions,
    suggestions: [support ? "如果这些内容持续影响睡眠或日常生活，可以考虑向专业人士寻求支持。" : "可以留意最近生活中与这个梦相似的情绪或未完成感，不必急着给它下一个确定结论。"],
    safetyNotice,
    safetyLevel: support ? "support" : "normal",
    provider: "local-fallback",
  };
}

export function buildDreamAnalysis(input: DreamAnalysisInput): DreamAnalysis {
  return localAnalysis(input);
}

function parseModelJson(content: string): Partial<DreamAnalysis> | null {
  const cleaned = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  try { return JSON.parse(cleaned) as Partial<DreamAnalysis>; } catch { return null; }
}

export async function analyzeDream(input: DreamAnalysisInput): Promise<DreamAnalysis> {
  const fallback = buildDreamAnalysis(input);
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return fallback;
  const model = process.env.DEEPSEEK_MODEL || "deepseek-chat";
  const prompt = JSON.stringify({
    title: input.title,
    rawText: input.rawText,
    expandedText: input.expandedText,
    mood: input.mood,
    tags: input.tags || [],
    createdAt: input.createdAt,
  });
  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        temperature: 0.45,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: `你是 DreamPass 的梦境自我探索助手。只基于用户提供的梦境字段生成中文 JSON。不要做心理或医学诊断，不要预测吉凶，不要把可能性写成事实，不要编造输入中不存在的关键人物或事件。输出字段必须包含 summary、keywords(string[])、keywordDetails、emotions(string[])、emotionDetails、symbols(name/meaning/evidence)、narrative(pattern/description)、questions(string[])、suggestions(string[])、safetyNotice、safetyLevel(normal|support)。所有象征解释使用“可能、也许、或许”。` },
          { role: "user", content: `请分析以下已有梦境信息，不要向用户追问：${prompt}` },
        ],
      }),
    });
    if (!response.ok) return fallback;
    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const parsed = data.choices?.[0]?.message?.content ? parseModelJson(data.choices[0].message.content) : null;
    if (!parsed?.summary || !Array.isArray(parsed.questions)) return fallback;
    return {
      ...fallback,
      ...parsed,
      keywords: normalizeStringArray(parsed.keywords).length ? normalizeStringArray(parsed.keywords) : fallback.keywords,
      emotions: normalizeStringArray(parsed.emotions).length ? normalizeStringArray(parsed.emotions) : fallback.emotions,
      emotionDetails: normalizeEmotionDetails(parsed.emotionDetails).length ? normalizeEmotionDetails(parsed.emotionDetails) : fallback.emotionDetails,
      questions: normalizeStringArray(parsed.questions).length ? normalizeStringArray(parsed.questions) : fallback.questions,
      suggestions: normalizeStringArray(parsed.suggestions).length ? normalizeStringArray(parsed.suggestions) : fallback.suggestions,
      inputSnapshot: fallback.inputSnapshot,
      provider: "deepseek",
    } as DreamAnalysis;
  } catch {
    return fallback;
  }
}
