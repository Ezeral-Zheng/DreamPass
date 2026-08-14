import { jsonError, parseJson } from "../_lib";

type ExpandBody = { text?: string; style?: string };
export async function POST(request: Request) {
  try {
    const body = await parseJson<ExpandBody>(request); if (!body.text?.trim()) return Response.json({ error: "text is required" }, { status: 400 });
    const apiKey = process.env.DEEPSEEK_API_KEY; const model = process.env.DEEPSEEK_MODEL || "deepseek-chat";
    if (!apiKey) return Response.json({ expandedText: `${body.text.trim()}\n\n远处的光线在梦境里缓慢流动，熟悉的场景被拉长成一条没有尽头的路。我知道自己正在寻找某样重要的东西，而每一次回头，都能看见新的细节。`, provider: "local-fallback" });
    const response = await fetch("https://api.deepseek.com/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model, temperature: 0.8, messages: [{ role: "system", content: "你是梦境文学扩写助手。保留用户原意，用中文扩写成有画面感的梦境文本，不做心理诊断，不添加现实事实。" }, { role: "user", content: `请以${body.style || "梦境文学"}风格扩写：${body.text.trim()}` }] }) });
    if (!response.ok) return Response.json({ error: "DeepSeek request failed" }, { status: 502 }); const data = await response.json() as { choices?:Array<{ message?:{ content?:string } }> }; const expandedText = data.choices?.[0]?.message?.content?.trim(); if (!expandedText) return Response.json({ error: "DeepSeek returned empty content" }, { status: 502 }); return Response.json({ expandedText, provider: "deepseek", model });
  } catch (error) { return jsonError(error); }
}
