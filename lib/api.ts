import "server-only";
import { cookies } from "next/headers";
import type { z } from "zod";
import { listingExists } from "./db";

export async function visitorId(): Promise<string> {
  const id = (await cookies()).get("visitor")?.value;
  if (!id) throw new Error("Missing visitor cookie");
  return id;
}

/** Shared shape for every write: validate the body, check the listing, run, answer in JSON. */
export function handler<T extends z.ZodType>(schema: T, run: (body: z.infer<T>, visitor: string) => Promise<unknown>) {
  return async (request: Request) => {
    const parsed = schema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 400 });
    try {
      const listingId = (parsed.data as { listingId?: string }).listingId;
      if (listingId && !(await listingExists(listingId))) return Response.json({ error: "No such listing" }, { status: 404 });
      return Response.json((await run(parsed.data, await visitorId())) ?? { ok: true });
    } catch (error) {
      console.error(error);
      return Response.json({ error: "The change wasn't saved. Try again." }, { status: 500 });
    }
  };
}
