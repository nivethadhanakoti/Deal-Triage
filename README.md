# First Three

For Maya, a house investor with 10 minutes and about 40 new listings: it shows the three houses to look at first, and why.

**Live URL:** https://deal-triage-ten.vercel.app (no login needed)
**Track:** 1, Investor Marketplace
**Video walkthrough:** https://youtu.be/owZHktSAGxc

## The problem

Maya gets about 40 listings a week, and most aren't worth her time. Today the good ones are buried in a spreadsheet, so she misses deals. She needs to know where to look first, why, and what could go wrong.

## What I built

1. **Open the site.** The three best houses show what she could make, where the money goes, how much room there is for error, and what to check first.
2. **Switch between "Fix and sell" and "Fix and rent."** The ranking changes, because a good flip isn't always a good rental.
3. **Try "What if things go wrong?"** Raise repairs or lower the sale price and see which deals still make money.
4. **Click "See details"** for the full math, warnings, and a short AI summary with every number checked by code.
5. **Correct a number** if she knows better. The original is kept.
6. **Save houses**, then open **Saved** to compare up to three side by side.

## Key decisions

- **Two separate rankings, no mystery score.** Each can be explained in one sentence.
- **A missing number blocks the calculation. An odd number gets a warning.** The app never guesses.
- **Code checks the AI.** The AI may describe the numbers, but it never produces them.

All of them: [decision log](docs/DECISION_LOG.md)

## The math

| Measure | Formula |
| --- | --- |
| Cash needed | Price + repairs + buying costs (2% of price) + holding costs (1% of price a month, 6 months) |
| Profit | Sale price after repairs (ARV) − cash needed − selling costs (8% of sale price) |
| Return on cash | Profit ÷ cash needed |
| Yearly return (cap rate) | Yearly rent less 45% for costs and empty months ÷ (price + repairs) |

These percentages are my starting assumptions. Maya can change them in the app.

**Example, 2765 Walnut Dr (P004):** price $147,000, repairs $21,000, ARV $259,000, rent $2,630.

- Cash needed: 147,000 + 21,000 + 2,940 + 8,820 = **$179,760**
- Profit: 259,000 − 179,760 − 20,720 = **$58,520**, a **32.6%** return on cash
- Cap rate: (2,630 × 12 × 55%) ÷ 168,000 = **10.3%**

| Label | Selling: return on cash | Renting: cap rate |
| --- | --- | --- |
| Looks strong | 20% or more | 8% or more |
| Worth a look | 10% to 20% | 6% to 8% |
| Slim profit / low return | Above 0% | Above 0% |
| Loses money | 0% or less | 0% or less |

"Room for error" is how far the sale price can fall before profit is zero: 20% or more is big, 10% to 20% is some, under 10% is very little.

## Architecture

```mermaid
flowchart TD
  B[Browser: top 3, house page, comparison] <--> A[Next.js on Vercel]
  A --> E[Deal math and data checks, tested]
  A <--> D[(Neon Postgres: listings, saved houses, corrections)]
  A --> G[Gemini writes the summary]
  G --> C[Checker compares each number with the math]
  C --> B
```

- **Stack:** Next.js, TypeScript, plain CSS and SQL. One project covers the screens, API and math.
- **Hosting:** Vercel for the app, Neon for the database.
- **Monthly cost at this scale:** $0, on the free plans of Vercel, Neon and Gemini.

| Path | What it does |
| --- | --- |
| `lib/engine.ts` | Deal math, ranking and top picks |
| `lib/checks.ts` | Missing and suspicious data |
| `lib/memo.ts` | The AI summary checker |
| `lib/ai.ts` | The call to Gemini or Claude |
| `lib/db.ts` | Tables, setup and queries |
| `app/`, `components/` | Screens and API routes |

## Running locally

You need Node 22 or newer. No database or API key is required.

```bash
git clone https://github.com/nivethadhanakoti/Deal-Triage.git
cd Deal-Triage
npm install
npm run dev
```

Then open http://localhost:3000.

| Environment variable | Needed? | Without it |
| --- | --- | --- |
| `DATABASE_URL` | On Vercel only | Uses a local database in `.local-db` |
| `GEMINI_API_KEY` | Optional | The summary is written from a template |
| `ANTHROPIC_API_KEY` | Optional, instead of Gemini | Same as above |

To deploy, import the repo in Vercel, add Neon under Storage, and redeploy. The app creates its tables on the first visit.

## Tests

```bash
npm test
```

24 tests cover the deal math, break-even points, ranking, missing and odd data, corrections, and wrong AI claims that must be blocked.

## AI usage

- [AI log](docs/AI_LOG.md)
- Full AI history: TODO: add Claude share link

## Known limitations

- The cost percentages are the same for every city. Real taxes, insurance and fees vary.
- It assumes she pays cash. There is no mortgage math.
- Saved houses belong to one browser. Clearing cookies starts over.
- The checker catches wrong numbers and missing sources. It can't judge every opinion in a sentence.
- Duplicate houses are matched by address only.
- AI summaries are limited to 15 an hour per visitor and 200 a day in total. After that, a template is used.
