"use client";

import { verdict, type FlipResult, type RentalResult } from "@/lib/engine";
import { money, pct, wholePct } from "@/lib/format";
import type { Assumptions, Strategy, Stress } from "@/lib/types";
import { useStore } from "./store";

export function VerdictTag({ strategy, score }: { strategy: Strategy; score: number | null }) {
  const v = verdict(strategy, score);
  return <span className={`verdict ${v.tone}`}>{v.label}</span>;
}

type Part = { key: string; label: string; value: number };

const flipParts = (f: FlipResult): Part[] => [
  { key: "price", label: "Buy", value: f.price },
  { key: "repairs", label: "Fix", value: f.repairs },
  { key: "fees", label: "Fees", value: f.buying + f.holding + f.selling },
  ...(f.profit >= 0 ? [{ key: "profit", label: "You keep", value: f.profit }] : []),
];
const rentParts = (r: RentalResult): Part[] => [
  { key: "fees", label: "Costs", value: r.yearlyCosts / 12 },
  { key: "profit", label: "You keep", value: r.yearlyIncome / 12 },
];

/** Where the money goes, drawn to scale. A loss runs past the sale price, in red stripes. */
export function MoneyBar({ f, r, legend = false }: { f?: FlipResult | null; r?: RentalResult | null; legend?: boolean }) {
  const parts = f ? flipParts(f) : rentParts(r!);
  const spent = parts.reduce((sum, p) => sum + p.value, 0);
  const loss = f && f.profit < 0 ? -f.profit : 0;
  const w = (n: number) => `${(n / spent) * 100}%`;
  const title = loss ? `You'd spend ${money(spent)}, and it sells for ${money(f!.arv)}` : f ? `Sells for ${money(f.arv)}` : `Rent of ${money(r!.yearlyRent / 12)} a month`;
  return (
    <div className="moneybar">
      {legend && <p className="bartitle">{title}. Where it goes:</p>}
      <div className="track" role="img" aria-label={`${title}. ${parts.map((p) => `${p.label} ${money(p.value)}`).join(", ")}${loss ? `. Loses ${money(loss)}` : ""}`}>
        {parts.map((p) => <span key={p.key} className={`seg ${p.key}`} style={{ width: w(p.value) }} title={`${p.label}: ${money(p.value)}`} />)}
        {loss > 0 && <span className="over" style={{ left: w(f!.arv), width: w(loss) }} title={`Loss: ${money(loss)}`} />}
      </div>
      {legend && (
        <ul className="legend">
          {parts.map((p) => <li key={p.key}><i className={`seg ${p.key}`} /><span>{p.label}</span><b>{money(p.value)}</b></li>)}
          {loss > 0 && <li><i className="over" /><span>You lose</span><b>{money(loss)}</b></li>}
        </ul>
      )}
    </div>
  );
}

/** How wrong the sale price can be before the profit is gone. Full bar = 40%. */
export function Cushion({ f }: { f: FlipResult }) {
  const room = Math.max(0, f.arvCushionPct);
  const size = room >= 20 ? "Big" : room >= 10 ? "Some" : room > 0 ? "Very little" : "None";
  return (
    <div className="cushion">
      <p><span>Room for error</span><b>{size}</b></p>
      <div className="gauge"><i className={room >= 20 ? "good" : room >= 10 ? "ok" : "bad"} style={{ width: `${Math.min(100, (room / 40) * 100)}%` }} /></div>
      <small>{room > 0 ? `It can sell for ${wholePct(room)} less before you lose money.` : "You lose money even if every estimate is right."}</small>
    </div>
  );
}

/** Years of rent needed to earn back the price and repairs. Shorter is better. */
export function Payback({ r }: { r: RentalResult }) {
  const years = r.yearlyIncome > 0 ? r.invested / r.yearlyIncome : Infinity;
  return (
    <div className="cushion">
      <p><span>Pays for itself in</span><b>{Number.isFinite(years) ? `${years.toFixed(1)} years` : "Never"}</b></p>
      <div className="gauge"><i className={years <= 12.5 ? "good" : years <= 16.7 ? "ok" : "bad"} style={{ width: `${Math.min(100, (years / 25) * 100)}%` }} /></div>
      <small>Shorter is better. The full bar is 25 years.</small>
    </div>
  );
}

/** The calculation as a picture: each step starts where the last one ended. */
export function MoneySteps({ f, r, a, stress }: { f?: FlipResult | null; r?: RentalResult | null; a: Assumptions; stress: Stress }) {
  type Step = { label: string; how: string; from: number; value: number; tone: string; strong?: boolean };
  const steps: Step[] = [];
  if (f) {
    const up = stress.repairsUpPct ? `Listed estimate + ${stress.repairsUpPct}%` : "Repair estimate";
    const down = stress.arvDownPct ? `Listed estimate − ${stress.arvDownPct}%` : "Expected sale price after repairs (ARV)";
    let at = 0;
    const add = (label: string, how: string, value: number, tone: string) => { steps.push({ label, how, from: at, value, tone }); at += value; };
    add("Buy it", "Listed price", f.price, "price");
    add("Fix it", up, f.repairs, "repairs");
    add("Buying fees", `${a.buyPct}% of price`, f.buying, "fees");
    add("Holding costs", `${a.holdPctPerMonth}% of price × ${a.holdMonths} months`, f.holding, "fees");
    steps.push({ label: "Cash you need", how: "Everything above", from: 0, value: f.cashNeeded, tone: "sum", strong: true });
    add("Selling fees", `${a.sellPct}% of sale price`, f.selling, "fees");
    steps.push({ label: "It sells for", how: down, from: 0, value: f.arv, tone: "sum" });
    steps.push({ label: f.profit >= 0 ? "You make" : "You lose", how: "Sale price − cash you need − selling fees", from: Math.min(at, f.arv), value: Math.abs(f.profit), tone: f.profit >= 0 ? "profit" : "loss", strong: true });
  } else if (r) {
    steps.push({ label: "Rent for a year", how: `${money(r.yearlyRent / 12)} × 12 months`, from: 0, value: r.yearlyRent, tone: "sum" });
    steps.push({ label: "Costs", how: `${a.rentCostPct}% for upkeep, taxes, insurance and empty months`, from: r.yearlyIncome, value: r.yearlyCosts, tone: "fees" });
    steps.push({ label: "You keep", how: "Rent − costs", from: 0, value: r.yearlyIncome, tone: "profit", strong: true });
  }
  const full = Math.max(...steps.map((s) => s.from + s.value), 1);
  return (
    <>
      <ol className="steps">
        {steps.map((s) => (
          <li key={s.label} className={s.strong ? "strong" : undefined}>
            <span className="name">{s.label}<small>{s.how}</small></span>
            <span className="lane" aria-hidden="true"><i className={s.tone} style={{ left: `${(s.from / full) * 100}%`, width: `${(s.value / full) * 100}%` }} /></span>
            <b>{money(s.value)}</b>
          </li>
        ))}
      </ol>
      {f && <p className="formula">Return on your cash: {money(f.profit)} ÷ {money(f.cashNeeded)} = <b>{pct(f.roiPct)}</b></p>}
      {r && <p className="formula">Yearly return (cap rate): {money(r.yearlyIncome)} ÷ {money(r.invested)} for price and repairs = <b>{pct(r.capRatePct)}</b></p>}
    </>
  );
}

export function SaveButton({ id, address }: { id: string; address: string }) {
  const { shortlist, toggleSaved } = useStore();
  const saved = shortlist.includes(id);
  return (
    <button className={saved ? "save on" : "save"} aria-pressed={saved} aria-label={`Save ${address}`} onClick={() => toggleSaved(id)}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.5-6 4.5Z" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>
      {saved ? "Saved" : "Save"}
    </button>
  );
}

export function StrategySwitch() {
  const { strategy, setStrategy } = useStore();
  return (
    <div className="switch" role="group" aria-label="Plan for the house">
      <button aria-pressed={strategy === "flip"} onClick={() => setStrategy("flip")}>Fix and sell</button>
      <button aria-pressed={strategy === "rental"} onClick={() => setStrategy("rental")}>Fix and rent</button>
    </div>
  );
}

const REPAIRS = [0, 10, 20, 30];
const RESALE = [0, 5, 10, 15];

export function StressControls() {
  const { stress, setStress, strategy } = useStore();
  const set = (patch: Partial<Stress>) => setStress({ ...stress, ...patch });
  return (
    <div className="stress">
      <div role="group" aria-label="Repairs cost more">
        <span>Repairs cost more</span>
        <div>{REPAIRS.map((n) => <button key={n} aria-pressed={stress.repairsUpPct === n} onClick={() => set({ repairsUpPct: n })}>{n === 0 ? "As planned" : `+${n}%`}</button>)}</div>
      </div>
      {strategy === "flip" && (
        <div role="group" aria-label="It sells for less">
          <span>It sells for less</span>
          <div>{RESALE.map((n) => <button key={n} aria-pressed={stress.arvDownPct === n} onClick={() => set({ arvDownPct: n })}>{n === 0 ? "As planned" : `−${n}%`}</button>)}</div>
        </div>
      )}
    </div>
  );
}
