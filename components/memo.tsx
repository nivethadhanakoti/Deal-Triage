"use client";

import { useEffect, useMemo, useState } from "react";
import type { MemoResponse } from "@/app/api/memo/route";
import { buildFacts, checkMemo, showFact, type CheckedClaim, type Claim, type Fact } from "@/lib/memo";
import type { Listing } from "@/lib/types";
import { useStore } from "./store";

/** A deliberately wrong claim, to show the checker working. */
function plantedClaim(facts: Fact[]): Claim | null {
  const profit = facts.find((f) => f.key === "flip_profit") ?? facts.find((f) => f.key === "rental_income_yearly");
  if (!profit) return null;
  const wrong = Math.round(Math.abs(profit.value) * 1.4 + 5_000);
  return { text: `${profit.key === "flip_profit" ? "Your profit" : "What you keep each year"} could reach $${wrong.toLocaleString("en-US")}.`, citations: [{ field: profit.key, value: profit.value }] };
}

export function Memo({ listing }: { listing: Listing }) {
  const { assumptions } = useStore();
  const facts = useMemo(() => buildFacts(listing, assumptions), [listing, assumptions]);
  const signature = JSON.stringify(facts);
  const [memo, setMemo] = useState<(MemoResponse & { signature: string }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planted, setPlanted] = useState(false);

  useEffect(() => { setPlanted(false); setError(null); }, [signature]);

  async function write() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/memo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ listingId: listing.id }) });
      if (!response.ok) throw new Error();
      setMemo({ ...(await response.json()), signature });
    } catch {
      setError("The summary didn't load. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const stale = memo !== null && memo.signature !== signature;
  const wrong = planted ? plantedClaim(facts) : null;
  const checked = memo && !stale ? checkMemo(wrong ? [...memo.claims, wrong] : memo.claims, facts) : [];
  const passed = checked.filter((c) => c.ok);
  const blocked = checked.filter((c) => !c.ok);

  return (
    <section className="memo">
      <h2>The short version</h2>
      {(!memo || stale) && (
        <>
          <p>{stale ? "You changed a figure, so the old summary no longer applies." : "A quick written summary of this house, without the what-ifs. We check every number in it before you see it."}</p>
          <button className="primary" onClick={write} disabled={busy}>{busy ? "Writing and checking…" : stale ? "Write a new summary" : "Write my summary"}</button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {memo && !stale && (
        <>
          {passed.map((c) => <ClaimView key={c.text} claim={c} facts={facts} />)}
          {checked.length === 0 && <p>There aren&apos;t enough numbers to say anything yet.</p>}
          {checked.length > 0 && passed.length === 0 && <p>Nothing passed our number check, so we aren&apos;t showing it. Use the numbers above instead.</p>}
          {blocked.length > 0 && (
            <div className="blockedclaims" role="status">
              <h3>We blocked this: the number is wrong</h3>
              {blocked.map((c) => <p key={c.text}><s>{c.text}</s><br />{c.problem}.</p>)}
            </div>
          )}
          <p className="fine">
            {memo.writtenBy === "ai" ? "Written by AI." : memo.note} {passed.length} of {checked.length} statements passed our number check.{" "}
            {plantedClaim(facts) && <button className="link" onClick={() => setPlanted(!planted)}>{planted ? "Remove the wrong number" : "See what happens when a number is wrong"}</button>}
          </p>
        </>
      )}
    </section>
  );
}

function ClaimView({ claim, facts }: { claim: CheckedClaim; facts: Fact[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const cited = claim.citations.map((c) => facts.find((f) => f.key === c.field)!);
  const fact = cited.find((f) => f.key === open);
  return (
    <div className="claim">
      <p>{claim.text}</p>
      <div className="chips">
        {cited.map((f) => <button key={f.key} aria-expanded={open === f.key} onClick={() => setOpen(open === f.key ? null : f.key)}>{f.label}</button>)}
      </div>
      {fact && <p className="fine source">{fact.label}: <b>{showFact(fact)}</b>. {fact.source === "Listing" ? "Taken from the listing or your correction." : `${fact.source}.`}</p>}
    </div>
  );
}
