import "server-only";
import seed from "@/data/properties.json";
import added from "@/data/added-listings.json";
import { DEFAULT_ASSUMPTIONS } from "./engine";
import type { AppState, Assumptions, EditableField, Listing, Overrides } from "./types";

type Row = Record<string, unknown>;
type Query = (text: string, params?: unknown[]) => Promise<Row[]>;

const COLUMNS = [
  "id", "address", "city", "state", "zip", "property_type", "beds", "baths", "sqft", "year_built", "lot_sqft",
  "list_price", "arv_estimate", "repair_estimate", "rent_estimate_monthly", "days_listed", "status", "source",
] as const;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS listings (
    id text PRIMARY KEY, address text NOT NULL, city text NOT NULL, state text NOT NULL, zip text,
    property_type text NOT NULL, beds real, baths real, sqft integer, year_built integer, lot_sqft integer,
    list_price double precision, arv_estimate double precision, repair_estimate double precision,
    rent_estimate_monthly double precision, days_listed integer, status text NOT NULL, source text NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS shortlist (
    visitor uuid NOT NULL, listing_id text NOT NULL REFERENCES listings(id),
    created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (visitor, listing_id))`,
  `CREATE TABLE IF NOT EXISTS overrides (
    visitor uuid NOT NULL, listing_id text NOT NULL REFERENCES listings(id), field text NOT NULL,
    value double precision NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (visitor, listing_id, field))`,
  `CREATE TABLE IF NOT EXISTS assumptions (visitor uuid PRIMARY KEY, value jsonb NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS memos (cache_key text PRIMARY KEY, claims jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS ai_requests (id bigserial PRIMARY KEY, visitor uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`,
];

async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (url) {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(url);
    return (text, params = []) => sql.query(text, params) as Promise<Row[]>;
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is not set. Add Neon to this project in Vercel, then redeploy.");
  const { PGlite } = await import("@electric-sql/pglite");
  const db = new PGlite(".local-db");
  return async (text, params = []) => (await db.query(text, params)).rows as Row[];
}

async function prepare(query: Query) {
  for (const statement of SCHEMA) await query(statement);
  const listings = [...seed, ...added] as Listing[];
  const [{ count }] = await query("SELECT count(*)::int AS count FROM listings");
  if (Number(count) >= listings.length) return;
  const params: unknown[] = [];
  const rows = listings.map((l) => `(${COLUMNS.map((c) => `$${params.push(l[c])}`).join(",")})`);
  await query(`INSERT INTO listings (${COLUMNS.join(",")}) VALUES ${rows.join(",")} ON CONFLICT (id) DO NOTHING`, params);
}

// Kept on globalThis so hot reloads in development reuse one connection.
const store = globalThis as unknown as { __db?: Promise<Query> };

function db(): Promise<Query> {
  store.__db ??= (async () => {
    const query = await connect();
    try {
      await prepare(query);
    } catch {
      // Two servers starting at once can collide while creating tables. The second try finds them in place.
      await prepare(query);
    }
    return query;
  })().catch((error) => {
    store.__db = undefined; // Don't remember a failed connection.
    throw error;
  });
  return store.__db;
}

const LISTING_ORDER = `SELECT ${COLUMNS.join(",")} FROM listings ORDER BY id`;

export async function loadState(visitor: string): Promise<AppState> {
  const query = await db();
  const [listings, overrideRows, saved, assumptionRows] = await Promise.all([
    query(LISTING_ORDER),
    query("SELECT listing_id, field, value FROM overrides WHERE visitor = $1", [visitor]),
    query("SELECT listing_id FROM shortlist WHERE visitor = $1 ORDER BY created_at", [visitor]),
    query("SELECT value FROM assumptions WHERE visitor = $1", [visitor]),
  ]);
  const overrides: Overrides = {};
  for (const row of overrideRows) (overrides[row.listing_id as string] ??= {})[row.field as EditableField] = Number(row.value);
  return {
    listings: listings as unknown as Listing[],
    overrides,
    shortlist: saved.map((r) => r.listing_id as string),
    assumptions: { ...DEFAULT_ASSUMPTIONS, ...(assumptionRows[0]?.value as Partial<Assumptions> | undefined) },
  };
}

export async function listingExists(id: string) {
  return (await (await db())("SELECT 1 FROM listings WHERE id = $1", [id])).length > 0;
}

export async function setSaved(visitor: string, id: string, saved: boolean) {
  const query = await db();
  if (saved) await query("INSERT INTO shortlist (visitor, listing_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [visitor, id]);
  else await query("DELETE FROM shortlist WHERE visitor = $1 AND listing_id = $2", [visitor, id]);
}

export async function setOverride(visitor: string, id: string, field: EditableField, value: number | null) {
  const query = await db();
  if (value === null) {
    await query("DELETE FROM overrides WHERE visitor = $1 AND listing_id = $2 AND field = $3", [visitor, id, field]);
  } else {
    await query(
      `INSERT INTO overrides (visitor, listing_id, field, value) VALUES ($1, $2, $3, $4)
       ON CONFLICT (visitor, listing_id, field) DO UPDATE SET value = $4, updated_at = now()`,
      [visitor, id, field, value],
    );
  }
}

export async function setAssumptions(visitor: string, value: Assumptions) {
  await (await db())(
    "INSERT INTO assumptions (visitor, value) VALUES ($1, $2::jsonb) ON CONFLICT (visitor) DO UPDATE SET value = $2::jsonb",
    [visitor, JSON.stringify(value)],
  );
}

export async function getMemo(key: string): Promise<unknown | null> {
  return (await (await db())("SELECT claims FROM memos WHERE cache_key = $1", [key]))[0]?.claims ?? null;
}

export async function saveMemo(key: string, claims: unknown) {
  await (await db())("INSERT INTO memos (cache_key, claims) VALUES ($1, $2::jsonb) ON CONFLICT DO NOTHING", [key, JSON.stringify(claims)]);
}

/** Counts this request, unless the visitor or the whole site is over its limit. */
export async function allowAiRequest(visitor: string, perVisitorHourly = 15, siteDaily = 200): Promise<boolean> {
  const rows = await (await db())(
    `INSERT INTO ai_requests (visitor)
     SELECT $1::uuid
     WHERE (SELECT count(*) FROM ai_requests WHERE visitor = $1::uuid AND created_at > now() - interval '1 hour') < $2::int
       AND (SELECT count(*) FROM ai_requests WHERE created_at > now() - interval '1 day') < $3::int
     RETURNING id`,
    [visitor, perVisitorHourly, siteDaily],
  );
  return rows.length > 0;
}
