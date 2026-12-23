export const money = (n: number) => {
  const r = Math.round(n);
  return `${r < 0 ? "−" : ""}$${Math.abs(r).toLocaleString("en-US")}`;
};
export const pct = (n: number, digits = 1) => `${n.toFixed(digits).replace("-", "−")}%`;
/** Whole percent, rounded toward zero so a cushion is never overstated. */
export const wholePct = (n: number) => `${Math.trunc(n)}%`;
