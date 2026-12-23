# Decision log

| Decision | Why | Trade-off |
| --- | --- | --- |
| Open on three picks, not a table | Maya's job is to pick 3 in 10 minutes | The full list is one scroll down |
| Rank flips by return on cash, rentals by cap rate | Each can be explained in one line. A blended score can't | Maya must choose a strategy first |
| Show no combined score | The brief says an unexplained score isn't trustworthy | No single "best overall" house |
| Missing or impossible figure: don't rank | A guess would look as solid as a real number | Some good houses wait until the figure is fixed |
| Odd figure: rank it, but say what to verify | Odd isn't wrong. The two best flips both have resale values 1.9 times the price | Maya has to do the checking |
| Stress test covers resale value as well as repairs | On this data, repairs +30% doesn't change the flip top 3. Resale value has more effect | One more control |
| Keep Maya's corrections apart from the original | She can always see and undo what she changed | Slightly more code |
| Hide pending sales by default | She probably can't buy them | One click to show them |
| The same house can't take two of the three spots | A duplicate wastes one of her picks | Matches on address only |
| Anonymous ID per browser, no login | Reviewers can use it at once without sharing edits | No syncing between devices |
| Show money bars, a deal map and everyday words, in a plain report style | Maya isn't technical, and she is deciding about real money. An earlier version with house drawings was easy to read but looked childish | No property photos, because the data has none |
| Code checks the AI memo | AI can write a wrong number convincingly | Some fair sentences may be blocked |
| Limit AI requests and save memos | The link is public and each request costs money | Heavy users get the rule-based memo |

## Data change

We kept all 30 original listings unchanged and added 10 (P031 to P040, source "Added Test Data"). The originals have no missing figures, so nothing would have shown how the app handles bad data. The additions include missing figures, a $1,250 price typo, a duplicate address, $0 repairs and a resale value below the price. Two are ordinary. This also brings the total to the 40 a week in the brief.

## Left out

Accounts, maps, chat, email alerts, an admin screen and mortgages. None was needed to pick three houses.

## Stack

Next.js, TypeScript, Neon Postgres, Vercel and Vitest. The early plan included Tailwind and Drizzle. We used plain CSS and SQL instead, because the app has three screens and six small tables.

## What broke during deployment

TO FILL IN: what happened, and how you fixed it.
