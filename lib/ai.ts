import "server-only";
import { memoSchema, type Claim, type Fact } from "./memo";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";
export const hasAi = () => Boolean(process.env.ANTHROPIC_API_KEY);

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
Every number you write must come from a fact that the same claim cites. Round normally.
If a profit is negative, call it a loss.
Don't mention the neighborhood, schools, crime, the market or the seller. There is no data on them.`;

export async function writeMemo(facts: Fact[]): Promise<Claim[]> {
  const response = await fetch(`${process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com"}/v1/messages`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY!,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4000,
      system: INSTRUCTIONS,
      messages: [{ role: "user", content: JSON.stringify(facts.map(({ key, label, value, unit }) => ({ key, label, value: Math.round(value * 100) / 100, unit }))) }],
      output_config: { format: { type: "json_schema", schema: SCHEMA } },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`AI request failed: ${response.status} ${(await response.text()).slice(0, 300)}`);
  const data = (await response.json()) as { content: { type: string; text?: string }[] };
  const text = data.content.filter((b) => b.type === "text").map((b) => b.text).join("");
  return memoSchema.parse(JSON.parse(text)).claims;
}
