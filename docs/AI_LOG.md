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

- Claude: TODO: add share link. It covers planning, building and deployment.
- Gemini was only used through the app, so it has no chat to export. Its instructions are in `lib/ai.ts`.
