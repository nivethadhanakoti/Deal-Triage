"use client";

import Link from "next/link";
import { useState } from "react";
import { MoneyBar, SaveButton, StrategySwitch, StressControls, VerdictTag } from "@/components/bits";
import { NumberField } from "@/components/number-field";
import { useStore } from "@/components/store";
import { blockers, warnings } from "@/lib/checks";
import { flip, rental, score } from "@/lib/engine";
import { money, pct, wholePct } from "@/lib/format";
import { EDITABLE_FIELDS, FIELD_LABELS, type Listing } from "@/lib/types";

const LIMIT = 3;

export default function Compare() {
  const { listings, current, shortlist, overrides, override, strategy, stress, assumptions: a } = useStore();
  const saved = shortlist.map((id) => current.find((l) => l.id === id)).filter((l): l is Listing => Boolean(l));
  const [chosen, setChosen] = useState<string[] | null>(null);
  const active = (chosen ?? saved.slice(0, LIMIT).map((l) => l.id)).filter((id) => shortlist.includes(id));
  const deals = saved.filter((l) => active.includes(l.id));

  if (saved.length === 0) {
    return (
      <section className="band intro plain">
        <h1>No saved houses yet</h1>
        <p>Save the houses you like and compare them here, side by side.</p>
        <Link href="/" className="button">See the top three</Link>
      </section>
    );
  }

  const toggle = (id: string) => setChosen(active.includes(id) ? active.filter((x) => x !== id) : [...active, id]);
  const original = (id: string) => listings.find((l) => l.id === id)!;

  /** Finds the best value in a row, so it can be marked. Ties and single deals get no mark. */
  const best = (values: (number | null)[], lowest = false) => {
    const known = values.filter((v): v is number => v !== null);
    if (known.length < 2) return null;
    const top = lowest ? Math.min(...known) : Math.max(...known);
    return known.filter((v) => v === top).length === 1 ? top : null;
  };
  const row = (label: string, values: (number | null)[], show: (n: number) => string, lowest = false, empty = (_: Listing) => "Can't judge") => {
    const top = best(values, lowest);
    return (
      <tr>
        <th scope="row">{label}</th>
        {values.map((v, i) => <td key={deals[i].id} className={v !== null && v === top ? "best" : undefined}>{v === null ? empty(deals[i]) : show(v)}{v !== null && v === top && <span className="sr"> (best)</span>}</td>)}
      </tr>
    );
  };
  const flips = deals.map((l) => flip(l, a, stress));
  const rentals = deals.map((l) => rental(l, a, stress));

  return (
    <>
      <section className="band intro plain">
        <h1>{saved.length === 1 ? "One house saved" : "Which one gets the visit?"}</h1>
        <p>{saved.length > LIMIT ? `Choose up to ${LIMIT} of your ${saved.length} saved houses.` : "Green marks the best number in each row."}</p>
        <StrategySwitch />
      </section>

      {saved.length > LIMIT && (
        <fieldset className="chooser">
          <legend>Compare</legend>
          {saved.map((l) => (
            <label key={l.id}><input type="checkbox" checked={active.includes(l.id)} disabled={!active.includes(l.id) && active.length >= LIMIT} onChange={() => toggle(l.id)} /> {l.address}</label>
          ))}
        </fieldset>
      )}
      <section className="tools"><h2>What if things go wrong?</h2><StressControls /></section>

      {deals.length === 0 ? <p className="empty">Choose at least one house above.</p> : (
        <div className="scroller" tabIndex={0} role="region" aria-label="Comparison table">
          <table className="compare">
            <thead>
              <tr>
                <td />
                {deals.map((l) => <th key={l.id} scope="col"><Link href={`/deal/${l.id}`}>{l.address}</Link><span>{l.city}, {l.state}</span><VerdictTag strategy={strategy} score={score(l, strategy, a, stress)} /></th>)}
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row">Where the money goes</th>{deals.map((l, i) => { const f = strategy === "flip" ? flips[i] : null, r = strategy === "rental" ? rentals[i] : null; return <td key={l.id}>{f || r ? <MoneyBar f={f} r={r} legend /> : "Can't judge"}</td>; })}</tr>
              {strategy === "flip" ? (
                <>
                  {row("Profit", flips.map((f) => f?.profit ?? null), money)}
                  {row("Return on cash", flips.map((f) => f?.roiPct ?? null), (n) => pct(n))}
                  {row("Cash you need", flips.map((f) => f?.cashNeeded ?? null), money, true)}
                  {row("Repairs can run over by", flips.map((f) => (f ? (f.profit > 0 ? f.repairCushionPct : 0) : null)), (n) => (n > 0 ? wholePct(n) : "No room"), false, (l) => (l.repair_estimate === 0 ? "No repairs listed" : "Can't judge"))}
                  {row("Sale price can drop by", flips.map((f) => (f ? Math.max(0, f.arvCushionPct) : null)), (n) => (n > 0 ? wholePct(n) : "No room"))}
                </>
              ) : (
                <>
                  {row("Yearly return (cap rate)", rentals.map((r) => r?.capRatePct ?? null), (n) => pct(n))}
                  {row("You keep, a year", rentals.map((r) => r?.yearlyIncome ?? null), money)}
                  {row("Price + repairs", rentals.map((r) => r?.invested ?? null), money, true)}
                </>
              )}
              <tr>
                <th scope="row">Check first</th>
                {deals.map((l) => {
                  const notes = [...blockers(l, strategy), ...warnings(l, current).map((w) => w.text)];
                  return <td key={l.id} className="notes">{notes.length === 0 ? "Nothing flagged" : <ul>{notes.map((n) => <li key={n}>{n}</li>)}</ul>}</td>;
                })}
              </tr>
              {EDITABLE_FIELDS.map((field) => (
                <tr key={field}>
                  <th scope="row">{FIELD_LABELS[field]}</th>
                  {deals.map((l) => (
                    <td key={l.id}>
                      <NumberField hideLabel label={`${FIELD_LABELS[field]}, ${l.address}`} value={l[field]} prefix="$" max={50_000_000} onSave={(n) => override(l.id, field, n === original(l.id)[field] ? null : n)} />
                      {overrides[l.id]?.[field] !== undefined && (
                        <p className="fine"><span className="badge">User-adjusted</span> Was {original(l.id)[field] === null ? "missing" : money(original(l.id)[field]!)}. <button className="link" onClick={() => override(l.id, field, null)}>Reset</button></p>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
              {deals.some((l) => Object.keys(overrides[l.id] ?? {}).length > 0) && (
                <tr>
                  <th scope="row">Effect of your changes</th>
                  {deals.map((l) => <td key={l.id}>{effect(l)}</td>)}
                </tr>
              )}
              <tr><td />{deals.map((l) => <td key={l.id}><SaveButton id={l.id} address={l.address} /></td>)}</tr>
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  function effect(l: Listing) {
    if (Object.keys(overrides[l.id] ?? {}).length === 0) return "No changes";
    const pick = (x: Listing) => (strategy === "flip" ? flip(x, a, stress)?.profit : rental(x, a, stress)?.capRatePct) ?? null;
    const before = pick(original(l.id)), after = pick(l);
    const show = (n: number | null) => (n === null ? "can't judge" : strategy === "flip" ? money(n) : pct(n));
    return `${strategy === "flip" ? "Profit" : "Cap rate"} was ${show(before)}, now ${show(after)}`;
  }
}
