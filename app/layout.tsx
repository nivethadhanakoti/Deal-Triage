import "@fontsource-variable/instrument-sans/wght.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Shell } from "@/components/shell";
import { StoreProvider } from "@/components/store";
import { visitorId } from "@/lib/api";
import { loadState } from "@/lib/db";

export const metadata: Metadata = {
  title: "First Three: which houses to look at first",
  description: "Ranks a week of property listings and explains the three worth a closer look.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#14263d" };
export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const state = await loadState(await visitorId());
  return (
    <html lang="en">
      <body>
        <StoreProvider initial={state}>
          <Shell>{children}</Shell>
        </StoreProvider>
      </body>
    </html>
  );
}
