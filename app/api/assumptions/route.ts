import { z } from "zod";
import { handler } from "@/lib/api";
import { setAssumptions } from "@/lib/db";

const share = z.number().min(0).max(90);
const body = z.object({
  buyPct: share, holdPctPerMonth: z.number().min(0).max(10), holdMonths: z.number().min(0).max(36), sellPct: share, rentCostPct: share,
});

export const PUT = handler(body, (b, visitor) => setAssumptions(visitor, b));
