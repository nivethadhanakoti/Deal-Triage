"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useStore } from "./store";

export function Shell({ children }: { children: React.ReactNode }) {
  const { shortlist, error, clearError } = useStore();
  const path = usePathname();
  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M2 4h20v4H2zM2 10h13v4H2zM2 16h7v4H2z" fill="currentColor" /></svg>First Three</Link>
        <nav aria-label="Main">
          <Link href="/" aria-current={path === "/" ? "page" : undefined}>This week</Link>
          <Link href="/compare" aria-current={path === "/compare" ? "page" : undefined}>Saved ({shortlist.length})</Link>
        </nav>
      </header>
      <main>{children}</main>
      <div aria-live="polite">
        {error && <div className="toast">{error} <button onClick={clearError}>Dismiss</button></div>}
      </div>
    </>
  );
}
