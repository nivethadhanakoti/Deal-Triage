"use client";

import { useEffect, useState } from "react";

/** Saves on Enter or when you leave the field. Ignores anything that isn't a number in range. */
export function NumberField({ label, value, onSave, prefix, suffix, max, hideLabel }: {
  label: string; value: number | null; onSave: (n: number) => void; prefix?: string; suffix?: string; max: number; hideLabel?: boolean;
}) {
  const shown = value === null ? "" : String(value);
  const [draft, setDraft] = useState(shown);
  const [problem, setProblem] = useState<string | null>(null);
  useEffect(() => { setDraft(shown); setProblem(null); }, [shown]);

  const commit = () => {
    const cleaned = draft.replace(/[$,%\s]/g, "");
    if (cleaned === "" || cleaned === shown) { setDraft(shown); setProblem(null); return; }
    const n = Number(cleaned);
    if (!Number.isFinite(n) || n < 0 || n > max) { setProblem(`Enter a number from 0 to ${max.toLocaleString("en-US")}.`); return; }
    setProblem(null);
    onSave(n);
  };
  return (
    <label className="numfield">
      <span className={hideLabel ? "sr" : undefined}>{label}</span>
      <span className="box">
        {prefix}
        <input
          inputMode="decimal" value={draft} placeholder="Add" aria-invalid={problem !== null}
          onChange={(e) => setDraft(e.target.value)} onBlur={commit}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setDraft(shown); setProblem(null); } }}
        />
        {suffix}
      </span>
      {problem && <small role="alert">{problem}</small>}
    </label>
  );
}
