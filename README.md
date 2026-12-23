# First Three

Track 1: Investor Marketplace. Maya gets about 40 listings a week and has 10 minutes to pick 3. This app opens on her best three, says why, and shows what would make each one a bad deal.

- **Live app:** ADD YOUR VERCEL URL
- **Video:** ADD YOUR VIDEO URL
- **Logs:** [decision log](docs/decision-log.md), [AI log](docs/ai-log.md)

## Run it

You need Node 22 or newer. No database or API key is needed on your own computer.

```bash
npm install
npm run dev      # http://localhost:3000
npm test
```

Without `DATABASE_URL`, the app keeps its data in a local folder called `.local-db`.

## Deploy it

1. Push this folder to a GitHub repo and import that repo in Vercel.
2. In the Vercel project, open Storage and add Neon Postgres. That sets `DATABASE_URL`.
3. Redeploy. The app creates its tables and loads the listings on the first visit.
4. Optional: add `GEMINI_API_KEY` (or `ANTHROPIC_API_KEY`) in Settings, Environment Variables, then redeploy. Without it, memos are built from fixed rules.

## The math

| Measure | Formula |
| --- | --- |
| Buying costs | 2% of price |
| Holding costs | 1% of price a month, for 6 months |
| Selling costs | 8% of resale value (ARV) |
| Cash needed | Price + repairs + buying + holding |
| Flip profit | ARV − cash needed − selling costs |
| Return on cash | Flip profit ÷ cash needed |
| Yearly income | Yearly rent − 45% for costs and empty months |
| Cap rate | Yearly income ÷ (price + repairs) |

The percentages are our starting assumptions. Maya can change all of them in the app. The math assumes she pays cash.

**Worked example, 2765 Walnut Dr (P004).** Price $147,000, repairs $21,000, ARV $259,000, rent $2,630.

- Cash needed: 147,000 + 21,000 + 2,940 + 8,820 = **$179,760**
- Profit: 259,000 − 179,760 − 20,720 = **$58,520**, a **32.6%** return
- Cap rate: (2,630 × 12 × 55%) ÷ 168,000 = **10.3%**

"Room for error" is how far the sale price can fall before profit is zero: 20% or more is big, 10% to 20% is some, and under 10% is very little.

Flips are ranked by return on cash and rentals by cap rate. There is no combined score.

| Label | Flip return on cash | Rental cap rate |
| --- | --- | --- |
| Looks strong | 20% or more | 8% or more |
| Worth a look | 10% to 20% | 6% to 8% |
| Slim profit / low return | Above 0% | Above 0% |
| Loses money | 0% or less | 0% or less |

## How the memo is checked

The AI gets calculated figures only and returns claims with citations. `lib/memo.ts` then blocks any claim that:

- cites nothing, or cites a figure this listing doesn't have
- cites a wrong value
- contains a number that doesn't match a figure it cites
- describes a loss as a profit, or the reverse
- mentions a topic on its list of things we have no data for, such as schools or crime

The checker verifies numbers and sources. It can't judge every opinion in a sentence.

## Where things are

| Path | What it does |
| --- | --- |
| `lib/engine.ts` | All deal math, ranking and top picks |
| `lib/checks.ts` | Missing and suspicious data |
| `lib/memo.ts` | Facts, claims and the memo checker |
| `lib/ai.ts` | The one call to the AI |
| `lib/db.ts` | Tables, first-run setup and queries |
| `app/`, `components/` | Screens and API routes |
| `tests/` | Tests for the math, data rules and memo checker |

## Known limits

- The shortlist belongs to one browser. Clearing cookies starts a new one.
- Mortgage payments aren't modeled.
- Taxes, insurance and vacancy are one combined percentage, not separate estimates per city.
