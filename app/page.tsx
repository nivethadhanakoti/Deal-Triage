"use client";

import Link from "next/link";
import { useState } from "react";
import { AssumptionsPanel } from "@/components/assumptions-panel";
import { Cushion, MoneyBar, Payback, SaveButton, StrategySwitch, StressControls, VerdictTag } from "@/components/bits";
import { DealMap } from "@/components/deal-map";
import { useStore } from "@/components/store";
import { blockers, warnings } from "@/lib/checks";
import { flip, rank, rental, score, topPicks, type Ranked } from "@/lib/engine";
import { explain } from "@/lib/explain";
import { money, pct } from "@/lib/format";

const unique = (values: string[]) => [...new Set(values)].sort();

export default function Triage() {
  const { current, strategy, stress, assumptions, overrides } = useStore();
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [showPending, setShowPending] = useState(false);

  const shown = current.filter((l) =>
    (showPending || l.status !== "Pending") && (!city || l.city === city) && (!type || l.property_type === type) &&
    (!maxPrice || (l.list_price !== null && l.list_price <= Number(maxPrice))));

  const { ranked, blocked } = rank(shown, strategy, assumptions, stress);
  const picks = topPicks(ranked);
  const pickIds = new Set(picks.map((p) => p.listing.id));
  const rest = ranked.filter((r) => !pickIds.has(r.listing.id));
  const pending = current.filter((l) => l.status === "Pending").length;
  const stressed = stress.repairsUpPct > 0 || (strategy === "flip" && stress.arvDownPct > 0);
  const filtered = Boolean(city || type || maxPrice);

  return (
    <>
      <section className="band intro" aria-label="Summary">
        <div>
          <h1>{picks.length === 3 ? "The three houses to look at first" : picks.length === 0 ? "No good deals right now" : picks.length === 1 ? "Only one good deal right now" : "Only two good deals right now"}</h1>
          <p>
            We checked {shown.length} listings{!showPending && !filtered && pending > 0 && ` and skipped ${pending} already being sold`}. {picks.length > 0 && `${picks.length === 1 ? "This gives" : "These give"} you the most ${strategy === "flip" ? "profit" : "rent"} for each dollar you put in.`}
          </p>
        </div>
        <StrategySwitch />
      </section>
      <section className="picksection" aria-label="Top picks">
        <div className="picks">{picks.map((p, i) => pickCard(p, i + 1))}</div>
        {picks.length === 0 && <p className="empty">No listing makes money with these settings. Clear a filter or ease the &quot;what if&quot; test below.</p>}
      </section>

      <section className="tools" aria-label="What if things go wrong">
        <div>
          <h2>What if things go wrong?</h2>
          <p className="hint">Try it. The picks and every number on the page update.</p>
        </div>
        <StressControls />
        {stressed && stressResult()}
      </section>

      <DealMap ranked={ranked} picks={picks} strategy={strategy} a={assumptions} stress={stress} />

      <section aria-label="All other listings">
        <div className="listhead">
          <h2>The rest, best first</h2>
          <div className="filters">
            <label>City <select value={city} onChange={(e) => setCity(e.target.value)}><option value="">All</option>{unique(current.map((l) => l.city)).map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Type <select value={type} onChange={(e) => setType(e.target.value)}><option value="">All</option>{unique(current.map((l) => l.property_type)).map((c) => <option key={c}>{c}</option>)}</select></label>
            <label>Price up to <select value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)}><option value="">Any</option>{[125000, 150000, 200000, 250000, 300000].map((n) => <option key={n} value={n}>{money(n)}</option>)}</select></label>
            <label className="check"><input type="checkbox" checked={showPending} onChange={(e) => setShowPending(e.target.checked)} /> Show houses already being sold</label>
            {filtered && <button className="link" onClick={() => { setCity(""); setType(""); setMaxPrice(""); }}>Clear filters</button>}
          </div>
        </div>
        <ol className="rows" start={picks.length + 1}>
          {rest.map((r) => row(r, ranked.indexOf(r) + 1))}
        </ol>
        {rest.length === 0 && <p className="empty">No other listings match.</p>}
      </section>

      {blocked.length > 0 && (
        <section aria-label="Can't be ranked">
          <h2>We can't judge these yet</h2>
          <p className="hint">A key number is missing or can&apos;t be right. Add it and we&apos;ll rank the house.</p>
          <ul className="rows">
            {blocked.map((l) => (
              <li key={l.id} className="row blocked">
                <Link href={`/deal/${l.id}`}><b>{l.address}</b><span>{l.city}, {l.state}</span></Link>
                <p>{blockers(l, strategy).join(". ")}.</p>
                <Link href={`/deal/${l.id}#inputs`} className="link">Add the number</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <AssumptionsPanel />
    </>
  );

  function pickCard(item: Ranked, place: number) {
    const l = item.listing;
    const why = explain(l, current, strategy, assumptions, stress)!;
    const f = strategy === "flip" ? flip(l, assumptions, stress) : null;
    const r = strategy === "rental" ? rental(l, assumptions, stress) : null;
    return (
      <article key={l.id} className="pick">
          <div className="head">
            <span className="rank" aria-label={`Rank ${place}`}>{place}</span>
            <div>
              <h2><Link href={`/deal/${l.id}`}>{l.address}</Link></h2>
              <p className="where">{l.city}, {l.state}. {l.beds ?? "?"} bed, {l.baths ?? "?"} bath</p>
            </div>
          </div>
          <div className="big">
            <span>{f ? "You could make" : "You could keep"}</span>
            <strong>{money(f ? f.profit : r!.yearlyIncome)}{r && <small> a year</small>}</strong>
            <p>{why.headline}</p>
          </div>
          <MoneyBar f={f} r={r} legend />
          {f ? <Cushion f={f} /> : <Payback r={r!} />}
          <p className={why.flagged ? "checkfirst flagged" : "checkfirst"}><b>Check first</b>{why.risk}</p>
          <div className="actions">
            <Link className="button" href={`/deal/${l.id}`}>See details</Link>
            <SaveButton id={l.id} address={l.address} />
            {hasOverride(l.id) && <span className="badge">Uses your numbers</span>}
          </div>
      </article>
    );
  }

  function row(item: Ranked, place: number) {
    const l = item.listing;
    const f = strategy === "flip" ? flip(l, assumptions, stress) : null;
    const r = strategy === "rental" ? rental(l, assumptions, stress) : null;
    const flags = warnings(l, current);
    return (
      <li key={l.id} className="row" value={place}>
        <span className="rank">{place}</span>
        <Link href={`/deal/${l.id}`}><b>{l.address}</b><span>{l.city}, {l.state}. Asking {money(l.list_price!)}</span></Link>
        <MoneyBar f={f} r={r} />
        <span className="num">
          <b className={f && f.profit < 0 ? "neg" : undefined}>{money(f ? f.profit : r!.yearlyIncome)}</b>
          <span>{f ? (f.profit < 0 ? "loss" : `profit, ${pct(f.roiPct, 0)} return`) : `a year, ${pct(r!.capRatePct)} return`}</span>
        </span>
        <span className="tags">
          <VerdictTag strategy={strategy} score={item.score} />
          {flags.length > 0 && <span className="badge warn" title={flags.map((x) => x.text).join(". ")}>Double-check</span>}
          {hasOverride(l.id) && <span className="badge">Your numbers</span>}
        </span>
        <SaveButton id={l.id} address={l.address} />
      </li>
    );
  }

  function hasOverride(id: string) {
    return Object.keys(overrides[id] ?? {}).length > 0;
  }

  function stressResult() {
    const before = topPicks(rank(shown, strategy, assumptions).ranked).map((p) => p.listing.id);
    const same = before.length === pickIds.size && before.every((id) => pickIds.has(id));
    const lost = shown.filter((l) => (score(l, strategy, assumptions) ?? 0) > 0 && (score(l, strategy, assumptions, stress) ?? 0) <= 0);
    return (
      <div className="stressresult" aria-live="polite">
        <p>
          {same ? "Your top picks stay the same." : "Your top picks change."}{" "}
          {strategy === "flip" && (lost.length === 0
            ? "No good deal turns into a loss."
            : <>{lost.length} {lost.length === 1 ? "house goes" : "houses go"} from a profit to a loss{lost.length <= 3 && `: ${lost.map((l) => l.address).join(", ")}`}.</>)}
        </p>
        <ol>
          {picks.map((p) => {
            const amount = (s?: typeof stress) => (strategy === "flip" ? flip(p.listing, assumptions, s)!.profit : rental(p.listing, assumptions, s)!.capRatePct);
            const show = (n: number) => (strategy === "flip" ? money(n) : `${pct(n)} a year`);
            return <li key={p.listing.id}>{p.listing.address}<s>{show(amount())}</s><b>{show(amount(stress))}</b></li>;
          })}
        </ol>
      </div>
    );
  }
}
