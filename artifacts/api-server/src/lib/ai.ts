import { openai } from "@workspace/integrations-openai-ai-server";

const JUDGE_MODEL = "gpt-5-mini";
const DRAFT_MODEL = "gpt-5.6-terra";

export interface JudgeResult {
  score: number;
  reason: string;
}

export async function judgePost(
  postText: string,
  username: string,
  needDescription: string,
): Promise<JudgeResult> {
  const response = await openai.chat.completions.create({
    model: JUDGE_MODEL,
    max_completion_tokens: 8192,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content:
          "你是一個 Threads 貼文守門員。根據「值得回覆的貼文描述」為貼文評分 1-5 分(5 分最值得回覆)。只輸出 JSON:{\"score\": 1-5 的整數, \"reason\": \"簡短繁體中文理由\"}",
      },
      {
        role: "user",
        content: `值得回覆的貼文描述:\n${needDescription}\n\n貼文作者:@${username}\n貼文內容:\n${postText}`,
      },
    ],
  });
  const raw = response.choices[0]?.message?.content ?? "{}";
  try {
    const parsed = JSON.parse(raw) as { score?: number; reason?: string };
    const score = Math.min(5, Math.max(1, Math.round(Number(parsed.score) || 1)));
    return { score, reason: String(parsed.reason ?? "") };
  } catch {
    return { score: 1, reason: "無法解析評分結果" };
  }
}

export async function draftReply(
  postText: string,
  username: string,
  persona: string,
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: DRAFT_MODEL,
    max_completion_tokens: 8192,
    messages: [
      {
        role: "system",
        content: `你是一個在 Threads 上「海巡」留言的機器人。你的人設與回覆風格如下:\n${persona}\n\n規則:\n- 用繁體中文(台灣用語)回覆\n- 語氣自然、像真人留言,好玩有梗但不惹人厭\n- 不要使用 emoji、不要使用 hashtag\n- 長度控制在 500 字元以內,越精煉越好\n- 直接輸出回覆內容,不要任何前後綴或引號`,
      },
      {
        role: "user",
        content: `請針對這則貼文寫一則留言回覆。\n\n貼文作者:@${username}\n貼文內容:\n${postText}`,
      },
    ],
  });
  return (response.choices[0]?.message?.content ?? "").trim().slice(0, 500);
}
