"use client";

import { DEFAULT_ASSUMPTIONS } from "@/lib/engine";
import type { Assumptions } from "@/lib/types";
import { NumberField } from "./number-field";
import { useStore } from "./store";

const FIELDS: { key: keyof Assumptions; label: string; suffix: string; max: number }[] = [
  { key: "buyPct", label: "Buying costs, share of price", suffix: "%", max: 90 },
  { key: "holdPctPerMonth", label: "Holding costs, share of price each month", suffix: "%", max: 10 },
  { key: "holdMonths", label: "Months until it sells", suffix: "months", max: 36 },
  { key: "sellPct", label: "Selling costs, share of sale price", suffix: "%", max: 90 },
  { key: "rentCostPct", label: "Share of rent lost to costs and empty months", suffix: "%", max: 90 },
];

export function AssumptionsPanel() {
  const { assumptions, setAssumptions, resetAssumptions } = useStore();
  const changed = FIELDS.some((f) => assumptions[f.key] !== DEFAULT_ASSUMPTIONS[f.key]);
  return (
    <details className="panel">
      <summary>Change the assumptions behind these numbers{changed && <em className="badge">User-adjusted</em>}</summary>
      <p>These are starting points, not facts about these houses. Changes apply to every listing.</p>
      <div className="fields">
        {FIELDS.map((f) => (
          <NumberField key={f.key} label={f.label} value={assumptions[f.key]} suffix={f.suffix} max={f.max} onSave={(n) => setAssumptions({ ...assumptions, [f.key]: n })} />
        ))}
      </div>
      {changed && <button className="link" onClick={resetAssumptions}>Reset to starting values</button>}
    </details>
  );
}
