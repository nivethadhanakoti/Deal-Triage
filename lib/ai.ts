import "server-only";
import { memoSchema, showFact, type Claim, type Fact } from "./memo";

/** Uses whichever key is set. Gemini wins if both are. */
const useGemini = () => Boolean(process.env.GEMINI_API_KEY);
export const hasAi = () => useGemini() || Boolean(process.env.ANTHROPIC_API_KEY);
/** Change this when the instructions change, so old saved summaries aren't reused. */
export const PROMPT_VERSION = 2;
export const modelName = () =>
  useGemini() ? process.env.GEMINI_MODEL || "gemini-3.1-flash-lite" : process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["claims"],
  properties: {
    claims: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["text", "citations"],
        properties: {
          text: { type: "string" },
          citations: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["field", "value"],
              properties: { field: { type: "string" }, value: { type: "number" } },
            },
          },
        },
      },
    },
  },
};

const INSTRUCTIONS = `You write a short deal memo for Maya, who buys houses to renovate and resell, or to rent out.
Maya is not a finance or software person. Use everyday words: "fix and sell", "fix and rent", "sale price", "what you keep". Avoid ARV, ROI, NOI and cap rate.
Use only the facts given. Never calculate a new number.
Write 4 or 5 claims, one or two plain sentences each. Cover the flip, the rental, the biggest risk, and what to check first.
Say which strategy looks better and why, if both can be judged. If one can't be judged, leave it out.
Every claim must cite at least one fact: put its key in "field" and copy its value exactly.
Every number you write must come from a fact that the same claim cites. In the sentence, write it exactly as shown in "write_as".
The return from fixing and selling is one-time. The return from renting is per year. If you compare them, say so.
If a profit is negative, call it a loss.
Don't mention the neighborhood, schools, crime, the market or the seller. There is no data on them.`;

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`AI request failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
  return response.json();
}

async function askGemini(prompt: string): Promise<string> {
  const base = process.env.GEMINI_BASE_URL || "https://generativelanguage.googleapis.com";
  const data = await post(`${base}/v1beta/models/${modelName()}:generateContent`, { "x-goog-api-key": process.env.GEMINI_API_KEY! }, {
    systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { maxOutputTokens: 8000, responseMimeType: "application/json", responseJsonSchema: SCHEMA },
  });
  const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
  return parts.filter((p) => !p.thought).map((p) => p.text ?? "").join("");
}

async function askClaude(prompt: string): Promise<string> {
  const base = process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com";
  const data = await post(`${base}/v1/messages`, { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01" }, {
    model: modelName(),
    max_tokens: 4000,
    system: INSTRUCTIONS,
    messages: [{ role: "user", content: prompt }],
    output_config: { format: { type: "json_schema", schema: SCHEMA } },
  });
  return (data.content as { type: string; text?: string }[]).filter((b) => b.type === "text").map((b) => b.text).join("");
}

export async function writeMemo(facts: Fact[]): Promise<Claim[]> {
  const prompt = JSON.stringify(facts.map(({ key, label, value, unit }) => ({ key, label, value: Math.round(value * 100) / 100, unit, write_as: showFact({ key, label, value, unit, source: "" }) })));
  const text = await (useGemini() ? askGemini(prompt) : askClaude(prompt));
  return memoSchema.parse(JSON.parse(text)).claims;
}
