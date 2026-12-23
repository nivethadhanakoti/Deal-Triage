# AI log

DRAFT. Read it, correct it and put it in your own words before you submit.

## Tools

- Claude: planning, checking hosting options, writing code and tests, and testing the app in a browser
- Gemini API (gemini-3.1-flash-lite): writes the summary inside the app
- TO FILL IN: any other tools

## Who did what

- **My ideas:** the repair-shock test, the audited memo with citation chips, and the side-by-side War Room with "user-adjusted" overrides.
- **AI's suggestions:** let code check the memo instead of AI, add resale value to the stress test, and give each browser its own ID.
- **AI wrote** the first version of the code, tests and documents.

## Mistakes caught

| What was wrong | How it was caught | Fix |
| --- | --- | --- |
| AI said the top 3 would reshuffle at +20% repairs | Ran the math on the real listings. The flip top 3 holds even at +30% | Added a resale-value stress test |
| The planned missing-data feature had nothing to show | Checked the file: none of the 30 listings has a gap | Added 10 listings with known problems |
| The comparison page scrolled sideways on a phone | Measured the page at 375 px wide | Contained hidden labels inside the table |
| "Check first" repeated the line above it | Read the screenshots | Rewrote it as something Maya can do |
| $0 repairs showed "Can't judge" in the comparison | Reviewed the edge cases | Now says "No repairs listed" |
| The first design was correct but looked plain, and was full of investor jargon | I rejected it: Maya isn't technical | Redesigned with house drawings, a deal map, a money bar and everyday words |
| The second design used cartoon houses | I rejected it: it didn't look like something to trust with real money | Removed the drawings, kept the easy-to-read parts, and used an investment-report style |
| Gemini wrote $58520 with no comma on the live site | Read the first real AI summary after deploying | Gave the AI the exact way to write each number |

TO FILL IN: other mistakes you caught yourself.

## How the work was checked

- One deal worked out by hand and compared with the app
- 24 automated tests, including wrong memo claims that must be blocked
- A browser run covering the shortlist, corrections, a restart, a second visitor and phone sizes
- The AI summary was first tested with a stand-in server, then with real Gemini on the live site
