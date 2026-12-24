# AI Log

## Tools I used

- **Claude (Opus 5.6, in the Claude app):** planning, checking hosting options, writing the code and tests, testing the app in a browser, and drafting these documents.
- **Gemini (`gemini-3.1-flash-lite`):** writes the short summary inside the app.

## Three prompts that mattered

1. **"Pick 2–3 extras that prove verification and real-world utility."** I gave Claude three ideas: a repair-shock test, an AI memo with sources that gets checked, and a side-by-side comparison with corrected inputs. All three are in the app. Claude suggested that code, not AI, should do the checking.
2. **"hes someone who doesnt know software engineering.. so we need to make sure its visually great and easy to analyze."** The first version was correct but plain and full of investor terms. This led to the money bar, the chart of every deal, and sentences like "47¢ profit for every $1 you put in."
3. **"this looks toooo cartoonic.. make it very professional.. keep the essence of it."** The second version used house drawings. I rejected it, because this is about real money. We kept what made it easy to read and changed the look.

## Where the AI was wrong

- **A wrong prediction.** Claude said the top 3 would reshuffle when repairs rise 20%. Running the math on the real listings showed they don't change even at +30%. Lower sale prices hurt these deals more, so we added that test too.
- **A feature with nothing to show.** The plan had missing-data warnings, but none of the 30 listings has missing data. We added 10 listings with known problems.
- **Badly written numbers.** On the live site, Gemini wrote "$58520" with no comma. Now the app tells it exactly how to write each number.
- **Layout bugs.** On a phone, the comparison page scrolled sideways and a Save button covered an address. Screenshots at phone size caught both.

## How I verified the work

- 24 automated tests. One listing's expected results were worked out step by step, separately from the app's code. The break-even points are put back into the formula to confirm profit is exactly zero.
- Tests feed the checker wrong claims: a wrong number, a made-up source, a loss described as a profit, and a topic we have no data on. All must be blocked.
- On the live site: saved a house, reloaded, redeployed, and confirmed it was still saved. The link opens without a login.
- Checked that no keys are in the repo or its history.
- TODO: I worked through the 2765 Walnut Dr math by hand. (Do this, then keep the line. Delete it if you don't.)

## What I did without AI

I chose the track, came up with the three extras, picked the stack from the options, rejected two designs, and chose Gemini. I set up GitHub, Vercel, Neon and the API key, and pushed the code myself. I did not write the code by hand.

On a team, I wouldn't trust AI to predict what the data will show, or to put numbers in front of a customer without a check. Both went wrong here.

## Full history

- Claude: 
# AI transcript: First Three (Track 1)

**Tool:** Claude (Claude Opus 5.6), in the Claude app
**Dates:** December 22 to 23, 2026, Pacific time

### Dec 22, 10:05 AM

**Me:** [Pasted New Western's email inviting me to do the build challenge.]

**Claude:** Read the challenge README. Pointed out the 7-day start window, the rule against pre-built projects, and the logs and tests the email doesn't mention. Leaned toward Track 1. Couldn't open the track files and asked me for them.

### Dec 22, 9:43 PM

**Me:** [Pasted the README and all three track briefs.] which is the best one to do? and i need one where i can have extra features other than the one speicifed.. and make it hte best that will help me get an interview opurtunity..

**Claude:** Recommended Track 1 because the math can be proven correct and the demo is easy to follow. Suggested a "top 3" home screen, a stress test, AI summaries checked by code, and warnings for bad data. Wrote no code, because the 24 hours hadn't started.

### Dec 22, 9:46 PM

**Me:** ok we pick track 1.. these are few of my suggestionss
High-Signal Extras That Actually Earn Points
Skip generic AI fluff (like a chat sidebar) and pick 2–3 extras that prove verification and real-world utility:

1. Repair-Shock Sensitivity Toggle (+10% / +20% / +30% repairs): Shows immediately which "great" flip dies the moment contractors find foundation or roof issues.
2. Audit-Backed AI Deal Memo (with Citation Chips): Have AI summarize a listing only from computed fields, and highlight/flag any claim that conflicts with the raw numbers (e.g., if rent/ARV is missing).
3. Side-by-Side Shortlist War Room + Assumption Diff: Compare your top 3–5 saved properties on net profit, rehab risk, cash required, and missing-data flags, plus an inline editor to override bad listing inputs with a "user-adjusted" badge.

**Claude:** Agreed to use these three. Suggested changes: apply the repair test to the whole ranked list, have code check the memo instead of AI, keep original values when I override them, and compare at most 3 houses. Warned that visitors would share data without an anonymous ID, and that a public AI feature needs limits.

**Claude's mistake here:** it said the top 3 would reshuffle at +20% repairs, before running the numbers.

### Dec 22, 9:50 PM

**Me:** [Attached properties.json and pasted properties.csv.] ok give me a document.. listing what we are gonna do.. like compete list of features, questions that we are solving..

ive properties.json and csv.. ive attached it as well.. i need complete detail but keep it brief and undertandable.. i need an architecture diagram as well.. tech stack that we can use and then i will select fromt hem.. make sure u tell me which would be the best one to use.. also suggest where we can deploy it as well.. deepspace, render.. suggest everything..

**Claude:** Ran all 30 listings through the deal math, checked hosting limits online, and wrote a plan with an architecture diagram. Two findings changed the plan:

- It corrected its mistake. The flip top 3 stays the same even at +30% repairs, so the stress test now also covers a lower resale value.
- None of the 30 listings has missing data, so it suggested adding 10 test listings with known problems.

Recommended Next.js, Vercel and Neon.

### Dec 22, 9:53 PM

**Me:** i think next.js.. deployment and databse shld be easy.. no big work shld be done.. wat do u mean by API key.? can i get claude API/??

**Claude:** Explained what an API key is, how to get one and roughly what it costs. Said to put it in Vercel's settings, and never in the chat or on GitHub.

---

## The 24 hours start: Dec 22, 9:55 PM

### Dec 22, 9:55 PM

**Me:** we can start building now..

**Claude:** Then built the first version:

- Deal math, data checks and the memo checker, with 23 tests. One test compares a listing with a calculation done by hand.
- Database tables, API routes and an anonymous ID for each browser.
- Home, house and comparison pages.
- 10 added listings with known problems.

Tested it in a browser, including restarting the server to check that saved data survives. Tested the AI memo with a stand-in server, not the real API.

**Problems found and fixed:** the comparison page scrolled sideways on phones, a "check first" line repeated the line above it, and $0 repairs showed the wrong label.

**Claude also said:** it had not tested Vercel, a real Neon database or a real Claude key.

### Dec 22, 10:08 PM

**Me:** its not really visually appealing.. can u change it? it looks really mid.. i wanna make it look the best.. that will easily help the investor analyze easier.. hes someone who doesnt know software engineering.. so we need to make sure its visually great and easy to analyze.. keep that in mind

**Claude:** Redesigned it with drawn houses on a street, a colored money bar, a "room for error" meter, a chart of every deal and a step-by-step picture of the math. Replaced investor terms with everyday words, such as "47¢ profit for every $1 you put in." Fixed a Save button that covered the address on phones. The math didn't change.

### Dec 22, 10:15 PM

**Me:** this looks toooo cartoonic with the houses and all.. change pls.. make it very professional.. and make sure to keep the ssence of it

**Claude:** Removed the drawings and switched to a navy and white investment-report style, with the top 3 lined up in columns. Kept the money bar, chart, stress test and everyday words. Fixed a header that promised "the most profit" when no house qualified. All 23 tests still passed.

### Dec 22, 10:31 PM

**Me:** wat next?

**Claude:** Gave steps for GitHub, Vercel and Neon, and checks for the live link.

### Dec 23, 4:29 PM

**Me:** Done with github, what are the next steps?

**Claude:** Gave the Vercel steps again with a schedule for the time left.

### Dec 23, 4:34 PM

**Me:** can u give me a transctipt? that i can upload?

**Claude:** Wrote this file.
