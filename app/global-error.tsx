"use client";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", maxWidth: 520, margin: "15vh auto", padding: 20 }}>
        <h1>The listings didn&apos;t load</h1>
        <p>The app couldn&apos;t reach its database. If you just deployed it, check that DATABASE_URL is set in Vercel and redeploy.</p>
        <button onClick={reset}>Try again</button>
      </body>
    </html>
  );
}
