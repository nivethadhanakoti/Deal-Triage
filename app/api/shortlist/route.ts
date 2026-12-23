import { z } from "zod";
import { handler } from "@/lib/api";
import { setSaved } from "@/lib/db";

export const PUT = handler(z.object({ listingId: z.string(), saved: z.boolean() }), (b, visitor) =>
  setSaved(visitor, b.listingId, b.saved));
