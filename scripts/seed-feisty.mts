/**
 * Turns the store in your Supabase project into the Feisty™ store: adds the
 * three kits and their category, takes out Halden's 30 demo products, and
 * gives the store Feisty™'s name, colours, delivery and homepage.
 *
 *   npm run db:seed:feisty                    do it (asks nothing)
 *   npm run db:seed:feisty -- --dry-run       only say what it would do
 *   npm run db:seed:feisty -- --update        also put kits you already have
 *                                             back to the catalog's version
 *                                             (prices, options, photos, copy)
 *   npm run db:seed:feisty -- --settings      use Feisty™'s settings even if the
 *                                             store already has its own name
 *   npm run db:seed:feisty -- --keep-demo     leave the demo products in
 *
 * Safe to run any number of times:
 *   • a kit that is already in the store is left exactly as it is (your
 *     price, stock and photo changes stay) unless you pass --update;
 *   • only rows marked as demo content are removed — never anything you
 *     created, and never an order;
 *   • the store settings are replaced only while the store is still called
 *     "Halden" (or has no name), unless you pass --settings. The shop address
 *     and logo you set in the dashboard are kept either way.
 *
 * Reads SUPABASE_URL and SUPABASE_SECRET_KEY from your environment or
 * .env.local; the secret key is used only on this computer.
 */

import { createClient } from "@supabase/supabase-js";
import { parseSettings } from "@/lib/domain/settings";
import type { Grouping, Product } from "@/lib/domain/types";
import { brandedSettings, feistyCatalog, isUnbranded } from "@/lib/feisty/seed";
import { fromGrouping, fromProduct } from "@/server/backend/supabase/mappers";
import { env, fail, loadEnv } from "./lib.mjs";

type Table = "categories" | "collections" | "products";
type Existing = { id: string; slug: string; is_demo: boolean };

loadEnv();
const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const say = (line: string) => console.log(dryRun ? `[dry run] ${line}` : line);

const url = env("SUPABASE_URL")?.replace(/\/+$/, "");
const secret = env("SUPABASE_SECRET_KEY") ?? env("SUPABASE_SERVICE_ROLE_KEY");
if (!url || !secret) {
  fail("SUPABASE_URL and SUPABASE_SECRET_KEY must be set (in .env.local). Run `npm run setup` first.");
}

const supabase = createClient(url!, secret!, { auth: { persistSession: false, autoRefreshToken: false } });

async function existing(table: Table): Promise<Existing[]> {
  const { data, error } = await supabase.from(table).select("id, slug, is_demo");
  if (error) {
    fail(
      /does not exist|schema cache/i.test(error.message)
        ? "The database tables are missing. Run `npm run db:migrate` (or `npm run setup`) first."
        : `Could not read ${table}: ${error.message}`,
    );
  }
  return (data ?? []) as Existing[];
}

/* ------------------------------------------------------- 1. demo content */

async function removeDemo() {
  if (args.has("--keep-demo")) {
    say("  Demo products left in (--keep-demo).");
    return;
  }
  const counts: Record<Table, number> = { products: 0, collections: 0, categories: 0 };
  // Products first: categories and collections are only removed once nothing points at them.
  for (const table of ["products", "collections", "categories"] as const) {
    if (dryRun) {
      counts[table] = (await existing(table)).filter((row) => row.is_demo).length;
      continue;
    }
    const { error, count } = await supabase.from(table).delete({ count: "exact" }).eq("is_demo", true);
    if (error) fail(`Could not remove the demo ${table}: ${error.message}`);
    counts[table] = count ?? 0;
  }
  say(
    `✓ Removed ${counts.products} demo products, ${counts.categories} demo categories and ${counts.collections} demo collections.`,
  );
}

/* ------------------------------------------------------------ 2. catalog */

/**
 * Which catalog rows to write. A row already in the store is skipped unless
 * --update; a handle that belongs to something else stops the script rather
 * than renaming or replacing it.
 */
function plan<T extends { id: string; slug: string; name: string }>(items: T[], current: Existing[], what: string) {
  const rows: T[] = [];
  const kept: string[] = [];
  for (const item of items) {
    const clash = current.find((row) => row.slug === item.slug && row.id !== item.id && !row.is_demo);
    if (clash) {
      fail(
        `The ${what} handle "${item.slug}" is already used by something else in your store. ` +
          `Rename that ${what} in the dashboard (or delete it), then run this again.`,
      );
    }
    if (current.some((row) => row.id === item.id) && !args.has("--update")) kept.push(item.name);
    else rows.push(item);
  }
  return { rows, kept };
}

async function write(table: Table, rows: Record<string, unknown>[]) {
  if (rows.length === 0 || dryRun) return;
  const { error } = await supabase.from(table).upsert(rows, { onConflict: "id" });
  if (error) fail(`Could not write the Feisty™ ${table}: ${error.message}`);
}

async function seedCatalog() {
  const feisty = feistyCatalog();
  // After removeDemo, so demo rows no longer count as handle clashes.
  const [categories, products] = await Promise.all([existing("categories"), existing("products")]);

  const plannedCategories = plan(feisty.categories, categories, "category");
  const plannedProducts = plan(feisty.products, products, "product");

  const groupingRow = (item: Grouping) => ({ ...fromGrouping(item), created_at: item.createdAt });
  const productRow = (item: Product) => ({ ...fromProduct(item), created_at: item.createdAt });

  await write("categories", plannedCategories.rows.map(groupingRow));
  await write("products", plannedProducts.rows.map(productRow));

  for (const product of plannedProducts.rows) {
    const price = product.variants[0].price;
    const was = product.variants[0].compareAtPrice;
    say(`✓ ${product.name}: R${price.toLocaleString("en")}${was ? ` (was R${was.toLocaleString("en")})` : ""}, ${product.variants.length} options`);
  }
  if (plannedProducts.kept.length > 0) {
    say(`  Already in your store, left as they are: ${plannedProducts.kept.join(", ")} (pass --update to reset them).`);
  }
}

/* ----------------------------------------------------------- 3. settings */

async function seedSettings() {
  const { data, error } = await supabase.from("store_settings").select("data").eq("id", 1).maybeSingle();
  if (error) fail(`Could not read the store settings: ${error.message}`);
  const raw = data?.data as Record<string, unknown> | undefined;
  const current = raw && Object.keys(raw).length > 0 ? parseSettings(raw) : null;

  if (!isUnbranded(current) && !args.has("--settings")) {
    say(`  Store settings left as they are: the store is already called "${current!.store.name}" (pass --settings to replace them).`);
    return;
  }
  const next = brandedSettings(current);
  if (!dryRun) {
    const { error: writeError } = await supabase.from("store_settings").upsert({ id: 1, data: next }, { onConflict: "id" });
    if (writeError) fail(`Could not write the store settings: ${writeError.message}`);
  }
  say(`✓ Store settings: ${next.store.name}, ${next.store.currency}, Feisty Pink, Cormorant Garamond headings, delivery in South Africa.`);
}

await removeDemo();
await seedCatalog();
await seedSettings();
say("Done. The shop shows the changes within a minute (or restart `npm run dev`).");
