import { flip, rental } from "./engine";
import { warnings } from "./checks";
import { money, pct, wholePct } from "./format";
import type { Assumptions, Listing, Strategy, Stress } from "./types";

export type Explanation = { headline: string; detail: string; risk: string; flagged: boolean };

/** The "why" behind a ranking, in plain words, built from the same numbers that produced it. */
export function explain(listing: Listing, all: Listing[], strategy: Strategy, a: Assumptions, stress?: Stress): Explanation | null {
  const flag = warnings(listing, all)[0];
  const risk = (otherwise: string) => ({ risk: flag ? `${flag.text}. ${flag.action}` : otherwise, flagged: Boolean(flag) });

  if (strategy === "flip") {
    const f = flip(listing, a, stress);
    if (!f) return null;
    if (f.profit <= 0) {
      return {
        headline: `You'd spend ${money(f.cashNeeded + f.selling)} on a house that sells for ${money(f.arv)}.`,
        detail: `You'd need to buy it for about ${money(priceToBreakEven(f, a))} just to break even.`,
        ...risk("The numbers don't work at this price."),
      };
    }
    const overrun = f.repairCushionPct;
    return {
      headline: `${Math.round(f.roiPct)}¢ profit for every $1 you put in.`,
      detail: overrun === null
        ? `It can sell for ${wholePct(f.arvCushionPct)} less before you lose money.`
        : `Repairs can run ${overrun >= 100 ? `to ${(Math.floor((1 + overrun / 100) * 10) / 10).toFixed(1)} times the budget` : `${wholePct(overrun)} over budget`} before you lose money.`,
      ...risk("The profit depends most on the sale price. Compare it with recent sales nearby."),
    };
  }

  const r = rental(listing, a, stress);
  if (!r) return null;
  return {
    headline: `${money(r.yearlyIncome / 12)} a month in your pocket after costs.`,
    detail: `That's ${pct(r.capRatePct)} a year on the ${money(r.invested)} you'd put in.`,
    ...risk(`Costs and empty months are assumed to take ${a.rentCostPct}% of the rent. Get real tax and insurance quotes.`),
  };
}

/** The purchase price at which profit is exactly zero. */
export function priceToBreakEven(f: { arv: number; selling: number; repairs: number }, a: Assumptions): number {
  return Math.max(0, (f.arv - f.selling - f.repairs) / (1 + a.buyPct / 100 + (a.holdPctPerMonth / 100) * a.holdMonths));
}
