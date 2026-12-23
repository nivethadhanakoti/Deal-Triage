import { z } from "zod";
import { flip, rental } from "./engine";
import { money, pct } from "./format";
import type { Assumptions, Listing } from "./types";

/** A number the memo is allowed to use, with where it came from. */
export type Fact = {
  key: string;
  label: string;
  value: number;
  unit: "money" | "percent" | "count" | "ratio";
  source: string;
  /** Other numbers that belong to this fact's own description, such as the 20 in "+20% repairs". */
  context?: number[];
};

export const claimSchema = z.object({
  text: z.string().min(1).max(400),
  citations: z.array(z.object({ field: z.string(), value: z.number() })).max(6),
});
export const memoSchema = z.object({ claims: z.array(claimSchema).min(1).max(8) });
export type Claim = z.infer<typeof claimSchema>;
export type CheckedClaim = Claim & { ok: boolean; problem?: string };

export function buildFacts(listing: Listing, a: Assumptions): Fact[] {
  const facts: Fact[] = [];
  const add = (key: string, label: string, value: number | null | undefined, unit: Fact["unit"], source: string, context?: number[]) => {
    if (value !== null && value !== undefined && Number.isFinite(value)) facts.push({ key, label, value, unit, source, context });
  };
  const f = flip(listing, a);
  const r = rental(listing, a);

  // A blocked price (such as $1,250) must not reach the memo as if it were real.
  if (f || r) add("list_price", "Price", listing.list_price, "money", "Listing");
  if (f) add("arv_estimate", "Sale price after repairs (ARV)", f.arv, "money", "Listing");
  if (f || r) add("repair_estimate", "Repairs", listing.repair_estimate, "money", "Listing");
  if (r) add("rent_estimate_monthly", "Monthly rent", listing.rent_estimate_monthly, "money", "Listing");
  add("days_listed", "Days on market", listing.days_listed, "count", "Listing");
  add("beds", "Beds", listing.beds, "count", "Listing");
  add("sqft", "Size in sq ft", listing.sqft, "count", "Listing");

  if (f) {
    add("cash_needed", "Cash needed", f.cashNeeded, "money", "Price + repairs + buying + holding");
    add("flip_profit", "Profit if you sell", f.profit, "money", "Sale price − cash needed − selling fees");
    add("flip_return_pct", "Return on your cash", f.roiPct, "percent", "Profit ÷ cash needed");
    if (f.profit > 0) {
      add("repair_cushion_pct", "Repair overrun it survives", f.repairCushionPct, "percent", "Profit ÷ repairs");
      add("arv_cushion_pct", "Sale price drop it survives", f.arvCushionPct, "percent", "Profit ÷ sale price after selling fees");
    }
    add("profit_if_repairs_up_20", "Profit if repairs run 20% over", flip(listing, a, { repairsUpPct: 20, arvDownPct: 0 })!.profit, "money", "Profit worked out again with repairs × 1.2", [20]);
    add("profit_if_arv_down_10", "Profit if it sells for 10% less", flip(listing, a, { repairsUpPct: 0, arvDownPct: 10 })!.profit, "money", "Profit worked out again with sale price × 0.9", [10]);
    add("arv_to_price", "Sale price ÷ asking price", f.arv / f.price, "ratio", "Sale price ÷ asking price");
  }
  if (r) {
    add("rental_income_yearly", "What you keep each year", r.yearlyIncome, "money", `Yearly rent less ${a.rentCostPct}% for costs`);
    add("cap_rate_pct", "Yearly return (cap rate)", r.capRatePct, "percent", "What you keep each year ÷ (price + repairs)");
  }
  return facts;
}

/** Topics we hold no data on, plus promises no one can make. */
const UNSUPPORTED = /\b(neighbou?rhoods?|schools?|crime|safe|guaranteed?|risk[- ]free|appreciat\w*|up[- ]and[- ]coming|market is|motivated seller|can't lose)\b/i;
const LOSS_WORDS = /\b(loss|loses?|losing|lost|negative|shortfall|below zero)\b/i;

type Written = { value: number; step: number; percent: boolean; money: boolean };

/** Every number in a sentence, with how precisely it was written ("$58.5k" is precise to $100). */
export function numbersIn(text: string): Written[] {
  const found: Written[] = [];
  const pattern = /(\$)?\s?(\d[\d,]*(?:\.\d+)?)\s?(k\b|thousand\b|m\b|million\b)?(\s?(?:%|percent\b))?/gi;
  for (const m of text.matchAll(pattern)) {
    const raw = m[2].replace(/,/g, "");
    const scale = /^(k|thousand)$/i.test(m[3] ?? "") ? 1e3 : /^(m|million)$/i.test(m[3] ?? "") ? 1e6 : 1;
    const decimals = raw.split(".")[1]?.length ?? 0;
    found.push({ value: Number(raw) * scale, step: scale / 10 ** decimals, percent: Boolean(m[4]), money: Boolean(m[1]) });
  }
  return found;
}

const matches = (written: Written, fact: Fact) => {
  if (written.percent !== (fact.unit === "percent")) return false;
  if (written.money && fact.unit !== "money") return false;
  return Math.abs(written.value - Math.abs(fact.value)) <= written.step / 2 + 1e-6;
};

/**
 * Code, not AI, decides whether a claim is shown. A claim passes only when:
 *  1. it cites at least one fact, and every cited fact exists;
 *  2. each cited value equals the calculated one;
 *  3. every number in the sentence matches a cited fact;
 *  4. profit and loss aren't mixed up;
 *  5. it stays off topics we have no data for.
 */
export function checkClaim(claim: Claim, facts: Fact[]): CheckedClaim {
  const fail = (problem: string): CheckedClaim => ({ ...claim, ok: false, problem });
  const byKey = new Map(facts.map((f) => [f.key, f]));

  if (claim.citations.length === 0) return fail("Cites no figure");
  const cited: Fact[] = [];
  for (const c of claim.citations) {
    const fact = byKey.get(c.field);
    if (!fact) return fail(`Cites "${c.field}", which this listing doesn't have`);
    const tolerance = fact.unit === "money" || fact.unit === "count" ? 0.51 : 0.051;
    if (Math.abs(c.value - fact.value) > tolerance)
      return fail(`${fact.label} is ${showFact(fact)}, not ${showFact({ ...fact, value: c.value })}`);
    cited.push(fact);
  }
  const topic = claim.text.match(UNSUPPORTED);
  if (topic) return fail(`Says "${topic[0]}", which none of our data covers`);

  for (const n of numbersIn(claim.text)) {
    const inContext = n.percent && cited.some((f) => f.context?.includes(n.value));
    if (!inContext && !cited.some((f) => matches(n, f)))
      return fail(`${n.money ? "$" : ""}${n.value.toLocaleString("en-US")}${n.percent ? "%" : ""} isn't the number we worked out`);
  }
  const results = cited.filter((f) => /profit|return/.test(f.key));
  const saysLoss = LOSS_WORDS.test(claim.text) || /[-−]\s?\$?\d/.test(claim.text);
  if (results.length > 0 && results.every((f) => f.value < 0) && !saysLoss) return fail("Hides that this figure is a loss");
  if (results.length > 0 && results.every((f) => f.value >= 0) && LOSS_WORDS.test(claim.text)) return fail("Calls a profit a loss");
  return { ...claim, ok: true };
}

export const checkMemo = (claims: Claim[], facts: Fact[]) => claims.map((c) => checkClaim(c, facts));

export function showFact(f: Fact): string {
  if (f.unit === "money") return money(f.value);
  if (f.unit === "percent") return pct(f.value);
  if (f.unit === "ratio") return `${f.value.toFixed(1)}×`;
  return f.value.toLocaleString("en-US");
}

/** The memo when no AI is available. It goes through the same checker. */
export function ruleMemo(facts: Fact[]): Claim[] {
  const get = (key: string) => facts.find((f) => f.key === key);
  const cite = (...fs: Fact[]) => fs.map((f) => ({ field: f.key, value: f.value }));
  const claims: Claim[] = [];
  const profit = get("flip_profit"), cash = get("cash_needed"), roi = get("flip_return_pct");
  if (profit && cash && roi)
    claims.push({
      text: profit.value >= 0
        ? `Fix it and sell it, and you could make ${money(profit.value)} on ${money(cash.value)} of cash, a ${pct(roi.value)} return.`
        : `Fix it and sell it, and you could lose ${money(-profit.value)} on ${money(cash.value)} of cash.`,
      citations: profit.value >= 0 ? cite(roi, cash, profit) : cite(profit, cash),
    });
  const cap = get("cap_rate_pct"), income = get("rental_income_yearly");
  if (cap && income)
    claims.push({ text: `Fix it and rent it out, and you could keep ${money(income.value)} a year, a ${pct(cap.value)} yearly return.`, citations: cite(income, cap) });
  const down = get("profit_if_arv_down_10");
  if (down)
    claims.push({
      text: down.value >= 0
        ? `If it sells for 10% less than expected, you still make ${money(down.value)}.`
        : `If it sells for 10% less than expected, you lose ${money(-down.value)}.`,
      citations: cite(down),
    });
  const ratio = get("arv_to_price");
  if (ratio && ratio.value >= 1.8)
    claims.push({ text: `The expected sale price is ${ratio.value.toFixed(1)} times the asking price, so check it against recent sales first.`, citations: cite(ratio) });
  return claims;
}
