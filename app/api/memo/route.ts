import { createHash } from "node:crypto";
import { z } from "zod";
import { hasAi, modelName, PROMPT_VERSION, writeMemo } from "@/lib/ai";
import { handler } from "@/lib/api";
import { allowAiRequest, getMemo, loadState, saveMemo } from "@/lib/db";
import { applyOverrides } from "@/lib/engine";
import { buildFacts, memoSchema, ruleMemo, type Claim } from "@/lib/memo";

export const maxDuration = 40;

export type MemoResponse = { claims: Claim[]; writtenBy: "ai" | "rules"; note?: string };

export const POST = handler(z.object({ listingId: z.string() }), async ({ listingId }, visitor): Promise<MemoResponse> => {
  const state = await loadState(visitor);
  const listing = applyOverrides(state.listings.find((l) => l.id === listingId)!, state.overrides);
  const facts = buildFacts(listing, state.assumptions);
  const rules = (note?: string): MemoResponse => ({ claims: ruleMemo(facts), writtenBy: "rules", note });

  if (!hasAi()) return rules("Written from a template, because AI is switched off.");

  // Same facts, same memo. Changing any input or assumption changes the key.
  const key = createHash("sha256").update(JSON.stringify([modelName(), PROMPT_VERSION, facts])).digest("hex");
  const saved = memoSchema.shape.claims.safeParse(await getMemo(key));
  if (saved.success) return { claims: saved.data, writtenBy: "ai" };

  if (!(await allowAiRequest(visitor))) return rules("The AI limit is reached for now, so this one is written from a template.");
  try {
    const claims = await writeMemo(facts);
    await saveMemo(key, claims);
    return { claims, writtenBy: "ai" };
  } catch (error) {
    console.error(error);
    return rules("The AI didn't answer, so this one is written from a template.");
  }
});
