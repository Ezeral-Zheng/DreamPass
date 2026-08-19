import { jsonError, parseJson } from "../_lib";
import { buildFallbackExpansion, getExpansionInstruction } from "./styles";

type ExpandBody = { text?: string; style?: string };
export async function POST(request: Request) {
  try {
    const body = await parseJson<ExpandBody>(request); if (!body.text?.trim()) return Response.json({ error: "text is required" }, { status: 400 });
    const apiKey = process.env.DEEPSEEK_API_KEY; const model = process.env.DEEPSEEK_MODEL || "deepseek-chat";
    if (!apiKey) return Response.json({ expandedText: buildFallbackExpansion(body.text, body.style), provider: "local-fallback" });
    const style = body.style || "梦境文学";
    const response = await fetch("https://api.deepseek.com/chat/completions", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` }, body: JSON.stringify({ model, temperature: 0.8, messages: [{ role: "system", content: `你是梦境文学扩写助手。保留用户原意，用中文扩写成有画面感的梦境文本，不做心理诊断，不添加现实事实。当前写作方向：${getExpansionInstruction(style)}` }, { role: "user", content: `请以${style}风格扩写：${body.text.trim()}` }] }) });
    if (!response.ok) return Response.json({ error: "DeepSeek request failed" }, { status: 502 }); const data = await response.json() as { choices?:Array<{ message?:{ content?:string } }> }; const expandedText = data.choices?.[0]?.message?.content?.trim(); if (!expandedText) return Response.json({ error: "DeepSeek returned empty content" }, { status: 502 }); return Response.json({ expandedText, provider: "deepseek", model });
  } catch (error) { return jsonError(error); }
}
