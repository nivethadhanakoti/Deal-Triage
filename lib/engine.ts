import type { Assumptions, EditableField, Listing, Overrides, Strategy, Stress } from "./types";

/** Starting assumptions. They are ours, not from the brief, and Maya can change every one. */
export const DEFAULT_ASSUMPTIONS: Assumptions = {
  buyPct: 2,
  holdPctPerMonth: 1,
  holdMonths: 6,
  sellPct: 8,
  rentCostPct: 45,
};

export const NO_STRESS: Stress = { repairsUpPct: 0, arvDownPct: 0 };

/** Below this, a price is almost certainly a typo ($1,250 instead of $125,000). */
export const MIN_BELIEVABLE_PRICE = 10_000;

export type FlipResult = {
  price: number;
  repairs: number;
  arv: number;
  buying: number;
  holding: number;
  selling: number;
  cashNeeded: number;
  profit: number;
  roiPct: number;
  /** How far repairs can run over before profit is zero. Null when repairs are $0. */
  repairCushionPct: number | null;
  /** How far the resale price can fall before profit is zero. */
  arvCushionPct: number;
};

export type RentalResult = {
  price: number;
  repairs: number;
  yearlyRent: number;
  yearlyCosts: number;
  yearlyIncome: number;
  invested: number;
  capRatePct: number;
};

const NEEDED: Record<Strategy, EditableField[]> = {
  flip: ["list_price", "arv_estimate", "repair_estimate"],
  rental: ["list_price", "repair_estimate", "rent_estimate_monthly"],
};

/** Figures that are missing or impossible, so this strategy can't be judged. */
export function blockedBy(listing: Listing, strategy: Strategy): EditableField[] {
  return NEEDED[strategy].filter((field) => {
    const value = listing[field];
    if (value === null || !Number.isFinite(value) || value < 0) return true;
    if (field === "list_price") return value < MIN_BELIEVABLE_PRICE;
    // $0 repairs is possible (and gets a warning). A $0 resale value or rent is not.
    return field !== "repair_estimate" && value === 0;
  });
}

export function applyOverrides(listing: Listing, overrides: Overrides): Listing {
  return { ...listing, ...overrides[listing.id] };
}

export function flip(listing: Listing, a: Assumptions, stress: Stress = NO_STRESS): FlipResult | null {
  if (blockedBy(listing, "flip").length > 0) return null;
  const price = listing.list_price!;
  const repairs = listing.repair_estimate! * (1 + stress.repairsUpPct / 100);
  const arv = listing.arv_estimate! * (1 - stress.arvDownPct / 100);

  const buying = price * (a.buyPct / 100);
  const holding = price * (a.holdPctPerMonth / 100) * a.holdMonths;
  const selling = arv * (a.sellPct / 100);
  const cashNeeded = price + repairs + buying + holding;
  const profit = arv - cashNeeded - selling;

  return {
    price, repairs, arv, buying, holding, selling, cashNeeded, profit,
    roiPct: (profit / cashNeeded) * 100,
    repairCushionPct: repairs > 0 ? (profit / repairs) * 100 : null,
    arvCushionPct: (profit / (arv - selling)) * 100,
  };
}

export function rental(listing: Listing, a: Assumptions, stress: Stress = NO_STRESS): RentalResult | null {
  if (blockedBy(listing, "rental").length > 0) return null;
  const price = listing.list_price!;
  const repairs = listing.repair_estimate! * (1 + stress.repairsUpPct / 100);
  const yearlyRent = listing.rent_estimate_monthly! * 12;
  const yearlyCosts = yearlyRent * (a.rentCostPct / 100);
  const yearlyIncome = yearlyRent - yearlyCosts;
  const invested = price + repairs;
  return { price, repairs, yearlyRent, yearlyCosts, yearlyIncome, invested, capRatePct: (yearlyIncome / invested) * 100 };
}

export type Verdict = { label: string; tone: "good" | "ok" | "thin" | "bad" | "unknown" };

export const VERDICT_LINES = { flip: { strong: 20, look: 10 }, rental: { strong: 8, look: 6 } };

export function verdict(strategy: Strategy, score: number | null): Verdict {
  if (score === null) return { label: "Can't judge yet", tone: "unknown" };
  const line = VERDICT_LINES[strategy];
  if (score >= line.strong) return { label: "Looks strong", tone: "good" };
  if (score >= line.look) return { label: "Worth a look", tone: "ok" };
  if (score > 0) return { label: strategy === "flip" ? "Slim profit" : "Low return", tone: "thin" };
  return { label: "Loses money", tone: "bad" };
}

/** One number per strategy, in plain units. There is deliberately no blended score. */
export function score(listing: Listing, strategy: Strategy, a: Assumptions, stress: Stress = NO_STRESS): number | null {
  return strategy === "flip"
    ? (flip(listing, a, stress)?.roiPct ?? null)
    : (rental(listing, a, stress)?.capRatePct ?? null);
}

export type Ranked = { listing: Listing; score: number };

export function rank(listings: Listing[], strategy: Strategy, a: Assumptions, stress: Stress = NO_STRESS) {
  const ranked: Ranked[] = [];
  const blocked: Listing[] = [];
  for (const listing of listings) {
    const value = score(listing, strategy, a, stress);
    if (value === null) blocked.push(listing);
    else ranked.push({ listing, score: value });
  }
  ranked.sort((x, y) => y.score - x.score || x.listing.id.localeCompare(y.listing.id));
  return { ranked, blocked };
}

/** Same house, written differently: "Blvd" and "Boulevard" should match. */
export function addressKey(listing: Listing): string {
  const short: Record<string, string> = {
    street: "st", avenue: "ave", boulevard: "blvd", drive: "dr", lane: "ln", court: "ct", road: "rd",
  };
  const words = listing.address.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(/\s+/).map((w) => short[w] ?? w);
  return `${words.join(" ")}|${listing.city.toLowerCase()}|${listing.state.toLowerCase()}`;
}

/** The three to look at first: must make money, and the same house can't fill two spots. */
export function topPicks(ranked: Ranked[], count = 3): Ranked[] {
  const seen = new Set<string>();
  const picks: Ranked[] = [];
  for (const item of ranked) {
    if (picks.length === count || item.score <= 0) break;
    const key = addressKey(item.listing);
    if (seen.has(key)) continue;
    seen.add(key);
    picks.push(item);
  }
  return picks;
}
