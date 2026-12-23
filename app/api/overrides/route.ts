import { z } from "zod";
import { handler } from "@/lib/api";
import { setOverride } from "@/lib/db";
import { EDITABLE_FIELDS } from "@/lib/types";

const body = z.object({
  listingId: z.string(),
  field: z.enum(EDITABLE_FIELDS),
  value: z.number().min(0, "Enter 0 or more").max(50_000_000, "That figure is too large").nullable(),
});

export const PUT = handler(body, (b, visitor) => setOverride(visitor, b.listingId, b.field, b.value));
