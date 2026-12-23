# Decision Log

## The user and the problem, in my own words

Maya buys houses to fix and sell, or fix and rent. She has 10 minutes to pick 3 out of about 40 listings. Success means she knows where to look first within 30 seconds, and trusts the reason enough to act.

## Five decisions I made

1. **Decision (product):** Rank selling and renting separately, by return on cash and by yearly return. **Options:** one combined score, biggest profit first, or two rankings. **Why:** the best flip here isn't in the rental top 3. One score would hide that, and I couldn't explain it in a sentence.
2. **Decision (product):** If a key number is missing or impossible, don't rank the house. If it's only odd, rank it with a warning. **Options:** guess the value, hide the house, or split the two cases. **Why:** a guess looks as solid as a fact. But odd isn't wrong: the two best flips both have an expected sale price 1.9 times the asking price.
3. **Decision (technical):** Code checks every number the AI writes. **Options:** trust the AI, ask a second AI, or check with code. **Why:** the right answers already exist in the app, so code can compare them exactly.
4. **Decision (technical):** Next.js, with plain CSS and SQL. **Options:** Next.js, React with Python, Cloudflare, or DeepSpace. **Why:** one language and one project meant less to connect and deploy in 24 hours.
5. **Decision (hosting):** Vercel with Neon. **Options:** Render, Railway, Fly.io, Cloudflare, Netlify, DeepSpace. **Why:** Render's free app sleeps and takes about a minute to wake, and its free database expires after 30 days. A reviewer shouldn't hit either.

## Assumptions

- **Costs:** 2% to buy, 1% of price a month for 6 months to hold, 8% to sell, and 45% of rent lost to costs. If these are wrong, profits and maybe the ranking change, so Maya can edit them.
- **She pays cash.** With a loan, the return on her cash would be very different.
- **Estimates are roughly right.** If sale prices come in lower, profits fall fast. That's why there is a "What if things go wrong?" test.
- **Pending listings are out of reach,** so they're hidden by default.
- **Data:** I kept the 30 original listings unchanged and added 10 (P031 to P040, source "Added Test Data"). The originals have no gaps, so they couldn't show how the app handles bad data. It also matches the 40 a week in the brief.

## What I cut

Accounts, maps, a chatbot, email alerts, an admin screen and mortgage math. None helps Maya pick three houses faster, and each would have taken time from the math and the checks.

## What broke

- **Vercel import:** Vercel first offered to make a second, private copy of my repo. I backed out and imported the existing one, so new pushes deploy by themselves.
- **AI number format:** the first real Gemini summary on the live site wrote "$58520." I found it by reading the live page, then changed what the app sends to the AI.
- **Phone layout:** a Save button covered an address, and the comparison page scrolled sideways. Phone-size screenshots showed both.

## Hosting and cost

Vercel for the app, Neon Postgres for the data, Gemini for summaries. **$0 a month** at this scale, all on free plans.

**If 1,000 people used it tomorrow,** AI summaries would run out first. The app stops at 200 new ones a day, and Gemini's free limit could come sooner. Everyone else gets the template version, so the page still works. Next would be the free processing limits on Vercel and Neon.

## If I had one more week

1. **Real costs by city,** because every profit depends on them.
2. **Recent nearby sales,** because the expected sale price is the number most likely to be wrong.
3. **Mortgage math,** because many investors borrow, and it changes which deal is best.
