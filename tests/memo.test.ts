import { describe, expect, it } from "vitest";
import seed from "@/data/properties.json";
import added from "@/data/added-listings.json";
import { DEFAULT_ASSUMPTIONS as A } from "@/lib/engine";
import { buildFacts, checkClaim, checkMemo, ruleMemo } from "@/lib/memo";
import type { Listing } from "@/lib/types";

const all = [...seed, ...added] as Listing[];
const facts = (id: string) => buildFacts(all.find((l) => l.id === id)!, A);
const profit = { field: "flip_profit", value: 58_520 };
const check = (text: string, citations = [profit], id = "P004") => checkClaim({ text, citations }, facts(id));

describe("memo checker", () => {
  it("passes correct claims, including rounded ones", () => {
    expect(check("Profit is $58,520.").ok).toBe(true);
    expect(check("Profit is about $58.5k.").ok).toBe(true);
    expect(check("Profit is about $59k.").ok).toBe(true);
  });
  it("blocks a wrong number in the sentence, even with a correct citation", () => {
    expect(check("Profit is $85,520.").ok).toBe(false);
    expect(check("Profit is about $58k.").ok).toBe(false); // rounds to 59k
  });
  it("blocks a wrong citation value", () => {
    expect(check("Profit looks good.", [{ field: "flip_profit", value: 90_000 }]).problem).toContain("$58,520");
  });
  it("blocks claims with no source, or a source that doesn't exist", () => {
    expect(check("A solid deal.", []).ok).toBe(false);
    expect(check("Rated 9.", [{ field: "neighborhood_score", value: 9 }]).ok).toBe(false);
  });
  it("blocks topics we have no data on", () => {
    expect(check("$58,520 profit in a great neighborhood.").problem).toContain("neighborhood");
  });
  it("won't let a dollar figure pass as a percentage", () => {
    expect(check("It returns 58,520%.").ok).toBe(false);
  });
  it("blocks a loss written as a profit", () => {
    const loss = [{ field: "flip_profit", value: -64_480 }];
    expect(check("Profit is $64,480.", loss, "P010").problem).toContain("loss");
    expect(check("It loses $64,480.", loss, "P010").ok).toBe(true);
  });
  it("only allows the 20% in a stress claim when that stress figure is cited", () => {
    const up = facts("P004").find((f) => f.key === "profit_if_repairs_up_20")!;
    const text = "If repairs run 20% over, profit is $54,320.";
    expect(check(text, [{ field: up.key, value: up.value }]).ok).toBe(true);
    expect(check("If repairs run 20% over, profit is $58,520.").ok).toBe(false);
  });
  it("gives no flip facts when ARV is missing", () => {
    expect(facts("P031").some((f) => f.key === "flip_profit" || f.key === "arv_estimate")).toBe(false);
  });
  it("passes every rule-based memo for all 40 listings", () => {
    for (const l of all) {
      const f = buildFacts(l, A);
      for (const c of checkMemo(ruleMemo(f), f)) expect(c.problem, `${l.id}: ${c.text}`).toBeUndefined();
    }
  });
});

describe("numbers given to the AI", () => {
  it("pass the checker when written exactly as shown", async () => {
    const { showFact } = await import("@/lib/memo");
    for (const l of all)
      for (const f of buildFacts(l, A).filter((x) => x.unit !== "ratio")) {
        const text = `The figure is ${showFact(f).replace("−", "a loss of ")}.`;
        expect(checkClaim({ text, citations: [{ field: f.key, value: f.value }] }, buildFacts(l, A)).problem, `${l.id} ${text}`).toBeUndefined();
      }
  });
});
