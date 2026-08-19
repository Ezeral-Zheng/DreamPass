export const IMAGE_ASPECT_RATIO = "16:9" as const;
export const IMAGE_MODEL = "image-01-live";
export const IMAGE_REQUEST_TIMEOUT_MS = 55_000;

type DreamImageInput = {
  title: string;
  rawText: string;
  expandedText?: string | null;
  mood?: string | null;
  tags?: string[];
  style?: string | null;
};

const styleDirections: Record<string, string> = {
  超现实主义: "超现实主义，空间扭曲，梦境逻辑，比例失真，具有强烈的想象力",
  水彩插画: "水彩插画，柔和笔触，纸张纹理，低饱和色彩，轻盈朦胧",
  胶卷暗调: "胶卷暗调，低照度，细腻颗粒，电影色彩，安静而神秘",
  数字光绘: "数字光绘，流动的霓虹光线，深色背景，蓝紫色梦境氛围",
};

export function buildDreamImagePrompt(input: DreamImageInput): string {
  const dreamText = (input.expandedText || input.rawText).trim().slice(0, 560);
  const tags = (input.tags || []).slice(0, 6).join("、");
  const style = styleDirections[input.style || ""] || "梦境文学感，柔和光线，安静神秘的氛围";
  return [
    "生成一张适合移动端梦境社区的16:9横向梦境视觉图。",
    `标题：${input.title}`,
    `梦境内容：${dreamText}`,
    `情绪：${input.mood || "未标注"}`,
    `关键词：${tags || "无"}`,
    `视觉风格：${style}`,
    "要求：保留核心场景和情绪，主体清晰；不要出现文字、Logo、水印，不要添加梦境中不存在的人物或事件。",
  ].join("\n").slice(0, 900);
}

export async function requestMiniMaxImage(prompt: string, apiKey: string, model = IMAGE_MODEL): Promise<string> {
  const controller = new AbortController();
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        controller.abort();
        reject(new Error(`MiniMax image generation timed out after ${IMAGE_REQUEST_TIMEOUT_MS / 1000}s`));
      }, IMAGE_REQUEST_TIMEOUT_MS);
    });
    const response = await Promise.race([
      fetch("https://api.minimaxi.com/v1/image_generation", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, prompt, aspect_ratio: IMAGE_ASPECT_RATIO, response_format: "url", n: 1, prompt_optimizer: false, aigc_watermark: false }),
        signal: controller.signal,
      }),
      timeoutPromise,
    ]);
    if (!response.ok) throw new Error(`MiniMax image request failed: ${response.status}`);
    const data = await response.json() as { data?: { image_urls?: string[] }; base_resp?: { status_code?: number; status_msg?: string } };
    const url = data.data?.image_urls?.[0];
    if (!url) throw new Error(data.base_resp?.status_msg || "MiniMax returned no image");
    return url;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}
