"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { applyOverrides, DEFAULT_ASSUMPTIONS, NO_STRESS } from "@/lib/engine";
import type { AppState, Assumptions, EditableField, Listing, Strategy, Stress } from "@/lib/types";

type Store = AppState & {
  /** Listings with Maya's corrections applied. `listings` keeps the originals. */
  current: Listing[];
  strategy: Strategy;
  setStrategy: (s: Strategy) => void;
  stress: Stress;
  setStress: (s: Stress) => void;
  toggleSaved: (id: string) => void;
  override: (id: string, field: EditableField, value: number | null) => void;
  setAssumptions: (a: Assumptions) => void;
  resetAssumptions: () => void;
  error: string | null;
  clearError: () => void;
};

const Context = createContext<Store | null>(null);

export function useStore(): Store {
  const store = useContext(Context);
  if (!store) throw new Error("useStore needs a StoreProvider");
  return store;
}

async function put(path: string, body: unknown) {
  const response = await fetch(path, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error((await response.json().catch(() => null))?.error ?? "The change wasn't saved. Try again.");
}

export function StoreProvider({ initial, children }: { initial: AppState; children: React.ReactNode }) {
  const [state, setState] = useState(initial);
  const [strategy, setStrategy] = useState<Strategy>("flip");
  const [stress, setStress] = useState<Stress>(NO_STRESS);
  const [error, setError] = useState<string | null>(null);

  /** Show the change at once, save it, and undo just that change if saving fails. */
  const change = useCallback((apply: (s: AppState) => AppState, undo: (s: AppState) => AppState, path: string, body: unknown) => {
    setState(apply);
    setError(null);
    put(path, body).catch((e: Error) => {
      setState(undo);
      setError(e.message);
    });
  }, []);

  const store = useMemo<Store>(() => {
    const withSaved = (id: string, saved: boolean) => (s: AppState): AppState => ({
      ...s, shortlist: saved ? [...s.shortlist.filter((x) => x !== id), id] : s.shortlist.filter((x) => x !== id),
    });
    const withOverride = (id: string, field: EditableField, value: number | null) => (s: AppState): AppState => {
      const mine = { ...s.overrides[id] };
      if (value === null) delete mine[field];
      else mine[field] = value;
      return { ...s, overrides: { ...s.overrides, [id]: mine } };
    };
    const saveAssumptions = (a: Assumptions) => {
      const before = state.assumptions;
      change((s) => ({ ...s, assumptions: a }), (s) => ({ ...s, assumptions: before }), "/api/assumptions", a);
    };
    return {
      ...state,
      current: state.listings.map((l) => applyOverrides(l, state.overrides)),
      strategy, setStrategy, stress, setStress, error,
      clearError: () => setError(null),
      toggleSaved: (id) => {
        const saved = !state.shortlist.includes(id);
        change(withSaved(id, saved), withSaved(id, !saved), "/api/shortlist", { listingId: id, saved });
      },
      override: (id, field, value) => {
        const before = state.overrides[id]?.[field] ?? null;
        change(withOverride(id, field, value), withOverride(id, field, before), "/api/overrides", { listingId: id, field, value });
      },
      setAssumptions: saveAssumptions,
      resetAssumptions: () => saveAssumptions(DEFAULT_ASSUMPTIONS),
    };
  }, [state, strategy, stress, error, change]);

  return <Context.Provider value={store}>{children}</Context.Provider>;
}
