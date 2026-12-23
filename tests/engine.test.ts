import { describe, expect, it } from "vitest";
import seed from "@/data/properties.json";
import added from "@/data/added-listings.json";
import { warnings, blockers } from "@/lib/checks";
import { applyOverrides, blockedBy, DEFAULT_ASSUMPTIONS as A, flip, rank, rental, topPicks } from "@/lib/engine";
import { priceToBreakEven } from "@/lib/explain";
import type { Listing } from "@/lib/types";

const originals = seed as Listing[];
const all = [...seed, ...added] as Listing[];
const get = (id: string) => all.find((l) => l.id === id)!;
const open = all.filter((l) => l.status !== "Pending");
const ids = (xs: { listing: Listing }[]) => xs.map((x) => x.listing.id);

describe("flip math, P004 worked by hand", () => {
  // Price 147,000. Repairs 21,000. ARV 259,000.
  const f = flip(get("P004"), A)!;
  it("adds up each cost", () => {
    expect(f.buying).toBeCloseTo(2_940); // 2% of 147,000
    expect(f.holding).toBeCloseTo(8_820); // 1% × 6 months
    expect(f.selling).toBeCloseTo(20_720); // 8% of 259,000
    expect(f.cashNeeded).toBeCloseTo(179_760);
  });
  it("gives profit and return on cash", () => {
    expect(f.profit).toBeCloseTo(58_520);
    expect(f.roiPct).toBeCloseTo(32.55, 1);
  });
});

describe("rental math, P004 worked by hand", () => {
  it("gives income and cap rate", () => {
    const r = rental(get("P004"), A)!;
    expect(r.yearlyIncome).toBeCloseTo(17_358); // 2,630 × 12 × 55%
    expect(r.capRatePct).toBeCloseTo(10.33, 1); // ÷ 168,000
  });
});

describe("break-even points", () => {
  it("leave exactly zero profit when plugged back in", () => {
    for (const l of originals) {
      const f = flip(l, A)!;
      expect(flip(l, A, { repairsUpPct: f.repairCushionPct!, arvDownPct: 0 })!.profit).toBeCloseTo(0, 4);
      expect(flip(l, A, { repairsUpPct: 0, arvDownPct: f.arvCushionPct })!.profit).toBeCloseTo(0, 4);
      expect(flip({ ...l, list_price: priceToBreakEven(f, A) }, A)!.profit).toBeCloseTo(0, 4);
    }
  });
});

describe("ranking", () => {
  it("picks different houses for flips and rentals", () => {
    expect(ids(topPicks(rank(open, "flip", A).ranked))).toEqual(["P023", "P021", "P004"]);
    expect(ids(topPicks(rank(open, "rental", A).ranked))).toEqual(["P021", "P004", "P024"]);
  });
  it("never picks a listing that loses money", () => {
    expect(topPicks(rank([get("P010"), get("P014")], "flip", A).ranked)).toEqual([]);
  });
  it("won't give one house two spots", () => {
    const picks = ids(topPicks(rank([get("P017"), get("P035"), get("P008")], "flip", A).ranked));
    expect(picks).toEqual(["P017", "P008"]);
  });
});

describe("stress test", () => {
  it("turns P002 and P027 into losses when repairs rise 20%", () => {
    for (const id of ["P002", "P027"]) {
      expect(flip(get(id), A)!.profit).toBeGreaterThan(0);
      expect(flip(get(id), A, { repairsUpPct: 20, arvDownPct: 0 })!.profit).toBeLessThan(0);
    }
  });
  it("applies repair increases to rentals too", () => {
    const base = rental(get("P004"), A)!.capRatePct;
    expect(rental(get("P004"), A, { repairsUpPct: 30, arvDownPct: 0 })!.capRatePct).toBeLessThan(base);
  });
});

describe("bad data", () => {
  it("blocks only the strategy that needs the missing figure", () => {
    expect(flip(get("P031"), A)).toBeNull(); // no ARV
    expect(rental(get("P031"), A)).not.toBeNull();
    expect(rental(get("P033"), A)).toBeNull(); // no rent
    expect(flip(get("P033"), A)).not.toBeNull();
  });
  it("keeps a $1,250 typo out of the ranking", () => {
    expect(blockedBy(get("P034"), "flip")).toEqual(["list_price"]);
    expect(blockers(get("P034"), "flip")[0]).toContain("can't be right");
    expect(ids(rank(open, "flip", A).ranked)).not.toContain("P034");
  });
  it("flags odd values without blocking them", () => {
    const text = (id: string) => warnings(get(id), all).map((w) => w.text).join(" | ");
    expect(text("P023")).toContain("1.9 times the asking price");
    expect(text("P029")).toContain("very tight");
    expect(text("P035")).toContain("same house as P017");
    expect(text("P036")).toContain("lower than the asking price");
    expect(text("P037")).toContain("$0");
    expect(text("P038")).toContain("ZIP");
  });
});

describe("overrides", () => {
  it("change the result, and leave the original alone", () => {
    const original = get("P031");
    const fixed = applyOverrides(original, { P031: { arv_estimate: 200_000 } });
    expect(flip(fixed, A)!.arv).toBe(200_000);
    expect(original.arv_estimate).toBeNull();
    expect(applyOverrides(original, {})).toEqual(original);
  });
});
