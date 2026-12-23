"use client";

import Link from "next/link";
import { blockers, warnings } from "@/lib/checks";
import { flip, rental, score } from "@/lib/engine";
import { explain } from "@/lib/explain";
import { money } from "@/lib/format";
import { EDITABLE_FIELDS, FIELD_LABELS } from "@/lib/types";
import { AssumptionsPanel } from "./assumptions-panel";
import { Cushion, MoneyBar, MoneySteps, Payback, SaveButton, StrategySwitch, StressControls, VerdictTag } from "./bits";
import { Memo } from "./memo";
import { NumberField } from "./number-field";
import { useStore } from "./store";

export function DealView({ id }: { id: string }) {
  const { listings, current, overrides, override, strategy, stress, assumptions: a } = useStore();
  const original = listings.find((l) => l.id === id)!;
  const listing = current.find((l) => l.id === id)!;
  const f = flip(listing, a, stress);
  const r = rental(listing, a, stress);
  const value = score(listing, strategy, a, stress);
  const why = explain(listing, current, strategy, a, stress);
  const flags = warnings(listing, current);
  const mine = overrides[id] ?? {};
  const stressed = stress.repairsUpPct > 0 || (strategy === "flip" && stress.arvDownPct > 0);

  return (
    <>
      <section className="band dealband">
        <Link href="/" className="link back">Back to this week</Link>
        <div className="titlerow">
          <div>
            <h1>{listing.address}</h1>
            <p>{listing.city}, {listing.state} {listing.zip}</p>
          </div>
          <SaveButton id={id} address={listing.address} />
        </div>
        <StrategySwitch />
      </section>

      <section className="sheet">
        <div className="big">
          <VerdictTag strategy={strategy} score={value} />
          {why ? (
            <>
              <span>{strategy === "flip" ? (f!.profit < 0 ? "You could lose" : "You could make") : "You could keep"}{stressed && ", with your what-ifs"}</span>
              <strong className={strategy === "flip" && f!.profit < 0 ? "neg" : undefined}>{money(strategy === "flip" ? Math.abs(f!.profit) : r!.yearlyIncome)}{strategy === "rental" && <small> a year</small>}</strong>
              <p>{why.headline} {why.detail}</p>
            </>
          ) : <p>{blockers(listing, strategy).join(". ")}. <a href="#inputs" className="link">Add the number</a> and we&apos;ll work it out.</p>}
        </div>
        <div className="side">
          {why && <MoneyBar f={strategy === "flip" ? f : null} r={strategy === "rental" ? r : null} legend />}
          {strategy === "flip" && f && <Cushion f={f} />}
          {strategy === "rental" && r && <Payback r={r} />}
        </div>
        <dl className="facts">
          <div><dt>Bedrooms</dt><dd>{listing.beds ?? "Unknown"}</dd></div>
          <div><dt>Bathrooms</dt><dd>{listing.baths ?? "Unknown"}</dd></div>
          <div><dt>Size</dt><dd>{listing.sqft ? `${listing.sqft.toLocaleString("en-US")} sq ft` : "Unknown"}</dd></div>
          <div><dt>Built</dt><dd>{listing.year_built ?? "Unknown"}</dd></div>
          <div><dt>Type</dt><dd>{listing.property_type}</dd></div>
          <div><dt>{listing.status === "Pending" ? "Status" : "Days listed"}</dt><dd>{listing.status === "Pending" ? "Being sold" : listing.days_listed ?? "Unknown"}</dd></div>
          <div><dt>Source</dt><dd>{listing.source}</dd></div>
        </dl>
      </section>

      {(flags.length > 0 || why) && (
        <section className="flagbox">
          <h2>{flags.length > 0 ? "Check before you trust it" : "Check first"}</h2>
          <ul className="flags">
            {flags.length > 0 ? flags.map((w) => <li key={w.text}><b>{w.text}.</b> {w.action}</li>) : <li>{why!.risk}</li>}
          </ul>
        </section>
      )}

      {why && (
        <section className="tools">
          <div><h2>What if things go wrong?</h2><p className="hint">Try it. The numbers above and below update.</p></div>
          <StressControls />
        </section>
      )}

      <section>
        <h2>How we got there{stressed && ", with your what-ifs"}</h2>
        {why
          ? <MoneySteps f={strategy === "flip" ? f : null} r={strategy === "rental" ? r : null} a={a} stress={stress} />
          : <p>There&apos;s nothing to work out until the number below is added.</p>}
        <p className="fine">Assumes you pay cash, with no mortgage.</p>
      </section>

      <Memo listing={listing} />

      <section id="inputs">
        <h2>Know a better number?</h2>
        <p>Type it in and everything updates. We keep the original.</p>
        <div className="fields">
          {EDITABLE_FIELDS.map((field) => (
            <div key={field}>
              <NumberField
                label={FIELD_LABELS[field]} value={listing[field]} prefix="$" max={50_000_000}
                onSave={(n) => override(id, field, n === original[field] ? null : n)}
              />
              {mine[field] !== undefined && (
                <p className="fine"><span className="badge">User-adjusted</span> Was {original[field] === null ? "missing" : money(original[field]!)}. <button className="link" onClick={() => override(id, field, null)}>Reset</button></p>
              )}
            </div>
          ))}
        </div>
      </section>
      <AssumptionsPanel />
    </>
  );
}
