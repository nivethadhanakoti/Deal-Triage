import { addressKey, blockedBy, MIN_BELIEVABLE_PRICE } from "./engine";
import { FIELD_LABELS, type Listing, type Strategy } from "./types";

export type Warning = { text: string; action: string };

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

/** Things that look odd but don't stop the math. The listing stays ranked with a "verify" badge. */
export function warnings(listing: Listing, all: Listing[] = []): Warning[] {
  const out: Warning[] = [];
  const { list_price: price, arv_estimate: arv, repair_estimate: repairs, rent_estimate_monthly: rent, sqft, beds } = listing;
  const priceOk = price !== null && price >= MIN_BELIEVABLE_PRICE;

  if (priceOk && arv && arv >= price * 1.8)
    out.push({ text: `Expected sale price is ${(arv / price).toFixed(1)} times the asking price`, action: "Check it against recent sales nearby." });
  if (priceOk && arv && arv < price)
    out.push({ text: "Expected sale price is lower than the asking price", action: "Check whether the two figures were swapped." });
  if (repairs === 0)
    out.push({ text: "Repairs are listed as $0", action: "Get a contractor's estimate before trusting the profit." });
  if (priceOk && rent && rent > price * 0.025)
    out.push({ text: `Rent of ${money(rent)} is high for this price`, action: "Compare with local rents." });
  if (sqft && beds && sqft / beds < 250)
    out.push({ text: `${beds} beds in ${sqft.toLocaleString("en-US")} sq ft is very tight`, action: "Confirm the size and bedroom count." });
  if (listing.days_listed !== null && listing.days_listed >= 80)
    out.push({ text: `On the market ${listing.days_listed} days`, action: "Ask why it hasn't sold." });
  if (listing.zip === null || !/^\d{5}$/.test(listing.zip))
    out.push({ text: "ZIP code is missing or invalid", action: "Confirm the address." });
  if (beds === null || listing.baths === null || sqft === null)
    out.push({ text: "Beds, baths or size is missing", action: "Ask the listing agent." });

  const key = addressKey(listing);
  const twin = all.find((other) => other.id !== listing.id && addressKey(other) === key);
  if (twin)
    out.push({ text: `Looks like the same house as ${twin.id}`, action: twin.list_price !== price ? "The prices differ. Find out which is current." : "Treat them as one." });
  return out;
}

/** Plain words for why a strategy can't be judged. */
export function blockers(listing: Listing, strategy: Strategy): string[] {
  return blockedBy(listing, strategy).map((field) => {
    const value = listing[field];
    return value === null
      ? `${FIELD_LABELS[field]} is missing`
      : `${FIELD_LABELS[field]} of ${money(value)} can't be right`;
  });
}
