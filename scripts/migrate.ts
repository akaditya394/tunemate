/**
 * Applies supabase/migrations/*.sql in order, once each. Usage: npm run migrate
 * Needs SUPABASE_DB_URL (Supabase → Connect → "Session pooler" connection string).
 */
import "./env";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";

async function main() {
  const url = process.env.SUPABASE_DB_URL;
  if (!url || url.includes("[YOUR-PASSWORD]")) {
    throw new Error("Set SUPABASE_DB_URL in .env.local (with your database password filled in).");
  }
  // Supabase requires TLS; its pooler certificate isn't in Node's default CA store.
  const client = new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await client.connect();
  try {
    await client.query(
      "create table if not exists public._tunemate_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    await client.query("alter table public._tunemate_migrations enable row level security");
    const { rows } = await client.query("select name from public._tunemate_migrations");
    const done = new Set(rows.map((r) => r.name));

    const dir = path.join(process.cwd(), "supabase", "migrations");
    const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
    for (const file of files) {
      if (done.has(file)) {
        console.log(`  · ${file} (already applied)`);
        continue;
      }
      const sql = readFileSync(path.join(dir, file), "utf8");
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query("insert into public._tunemate_migrations (name) values ($1)", [file]);
        await client.query("commit");
        console.log(`  ✓ ${file}`);
      } catch (e) {
        await client.query("rollback");
        throw e;
      }
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
