"use client";

import Link from "next/link";
import { useState } from "react";
import { flip, rental, type Ranked } from "@/lib/engine";
import { money, pct } from "@/lib/format";
import type { Assumptions, Strategy, Stress } from "@/lib/types";
import { VerdictTag } from "./bits";

const short = (n: number) => n === 0 ? "$0" : `${n < 0 ? "−" : ""}$${Math.abs(Math.round(n / 1000))}k`;

function ticks(min: number, max: number, count: number) {
  const raw = (max - min) / count, power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((s) => s >= raw)!;
  const out: number[] = [];
  for (let t = Math.floor(min / step) * step; t < max + step; t += step) out.push(t);
  return out;
}

/** Every ranked listing as a dot: cash in against money out. The best are up and to the left. */
export function DealMap({ ranked, picks, strategy, a, stress }: { ranked: Ranked[]; picks: Ranked[]; strategy: Strategy; a: Assumptions; stress: Stress }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const points = ranked.map((item) => {
    const f = strategy === "flip" ? flip(item.listing, a, stress) : null;
    const r = strategy === "rental" ? rental(item.listing, a, stress) : null;
    return { ...item, id: item.listing.id, x: f ? f.cashNeeded : r!.invested, y: f ? f.profit : r!.yearlyIncome };
  });
  if (points.length < 2) return null;

  const xs = ticks(Math.min(...points.map((p) => p.x)), Math.max(...points.map((p) => p.x)), 4);
  const ys = ticks(Math.min(0, ...points.map((p) => p.y)), Math.max(...points.map((p) => p.y)), 4);
  const place = (v: number, t: number[]) => ((v - t[0]) / (t[t.length - 1] - t[0])) * 100;
  const rankOf = (id: string) => picks.findIndex((p) => p.listing.id === id) + 1;
  const active = points.find((p) => p.id === chosen) ?? points.find((p) => rankOf(p.id) === 1) ?? points[0];
  const zero = place(0, ys);

  return (
    <section className="map">
      <h2>Every deal at a glance</h2>
      <p className="hint">Higher makes you more money. Further left needs less cash. Tap a dot to see the house.</p>
      <div className="mapgrid">
        <div className="chart" role="group" aria-label={strategy === "flip" ? "Profit against cash needed" : "Yearly income against money invested"}>
          <p className="ytitle">{strategy === "flip" ? "Profit" : "Money you keep each year"}</p>
          <div className="plot">
            {zero > 0 && <div className="losszone" style={{ height: `${zero}%` }}><span>Loses money</span></div>}
            {ys.map((t) => <div key={t} className={t === 0 ? "grid zero" : "grid"} style={{ bottom: `${place(t, ys)}%` }}><span>{short(t)}</span></div>)}
            {xs.map((t) => <span key={t} className="xtick" style={{ left: `${place(t, xs)}%` }}>{short(t)}</span>)}
            {[...points].sort((p, q) => rankOf(p.id) - rankOf(q.id)).map((p) => {
              const rank = rankOf(p.id);
              const label = `${p.listing.address}: ${money(p.y)} ${strategy === "flip" ? (p.y < 0 ? "loss" : "profit") : "a year"}, ${money(p.x)} needed`;
              return (
                <button
                  key={p.id} title={label} aria-label={label} aria-pressed={active.id === p.id}
                  className={`dot ${rank ? "pickdot" : p.y > 0 ? "gain" : "lossdot"}`}
                  style={{ left: `${place(p.x, xs)}%`, bottom: `${place(p.y, ys)}%` }}
                  onClick={() => setChosen(p.id)} onMouseEnter={() => setChosen(p.id)} onFocus={() => setChosen(p.id)}
                ><i>{rank || ""}</i></button>
              );
            })}
          </div>
          <p className="xtitle">{strategy === "flip" ? "Cash you need" : "Price plus repairs"}</p>
          <ul className="key">
            <li><i className="pickdot" />Your top picks</li><li><i className="gain" />Makes money</li>
            {points.some((p) => p.y <= 0) && <li><i className="lossdot" />Loses money</li>}
          </ul>
        </div>
        <aside className="chosen">
          <p className="hint">{rankOf(active.id) ? `Top pick ${rankOf(active.id)}` : "Selected house"}</p>
          <h3>{active.listing.address}</h3>
          <p className="where">{active.listing.city}, {active.listing.state}</p>
          <VerdictTag strategy={strategy} score={active.score} />
          <dl>
            <div><dt>{strategy === "flip" ? (active.y < 0 ? "You'd lose" : "You'd make") : "You'd keep, a year"}</dt><dd>{money(Math.abs(active.y))}</dd></div>
            <div><dt>{strategy === "flip" ? "Cash needed" : "Price plus repairs"}</dt><dd>{money(active.x)}</dd></div>
            <div><dt>{strategy === "flip" ? "Return on cash" : "Yearly return"}</dt><dd>{pct(active.score)}</dd></div>
          </dl>
          <Link className="button" href={`/deal/${active.id}`}>See this house</Link>
        </aside>
      </div>
    </section>
  );
}
