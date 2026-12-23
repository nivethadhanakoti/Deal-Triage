export type Strategy = "flip" | "rental";

/** A listing as it arrived. Any figure can be missing, because real feeds have gaps. */
export type Listing = {
  id: string;
  address: string;
  city: string;
  state: string;
  zip: string | null;
  property_type: string;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  year_built: number | null;
  lot_sqft: number | null;
  list_price: number | null;
  arv_estimate: number | null;
  repair_estimate: number | null;
  rent_estimate_monthly: number | null;
  days_listed: number | null;
  status: string;
  source: string;
};

export const EDITABLE_FIELDS = ["list_price", "arv_estimate", "repair_estimate", "rent_estimate_monthly"] as const;
export type EditableField = (typeof EDITABLE_FIELDS)[number];

export const FIELD_LABELS: Record<EditableField, string> = {
  list_price: "Price",
  arv_estimate: "Sale price after repairs (ARV)",
  repair_estimate: "Repairs",
  rent_estimate_monthly: "Monthly rent",
};

/** Maya's corrections, kept apart from the original listing. */
export type Overrides = Record<string, Partial<Record<EditableField, number>>>;

/** All percentages are whole numbers: 8 means 8%. */
export type Assumptions = {
  buyPct: number;
  holdPctPerMonth: number;
  holdMonths: number;
  sellPct: number;
  rentCostPct: number;
};

export type Stress = { repairsUpPct: number; arvDownPct: number };

export type AppState = {
  listings: Listing[];
  overrides: Overrides;
  shortlist: string[];
  assumptions: Assumptions;
};
