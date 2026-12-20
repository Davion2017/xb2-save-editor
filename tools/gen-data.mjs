// Generates web/core/src/data/tables.json from the original SQLite database.
// Usage: node tools/gen-data.mjs
import { DatabaseSync } from 'node:sqlite';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(here, '../../XC2SaveNETThingy/XC2Data.db');
const outPath = resolve(here, '../core/src/data/tables.json');

const db = new DatabaseSync(dbPath, { readOnly: true });
const tables = db
  .prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
  .all()
  .map((r) => r.name);

const out = {};
for (const t of tables) {
  const cols = db.prepare(`PRAGMA table_info(${t})`).all().map((c) => c.name);
  const rows = db.prepare(`SELECT * FROM ${t}`).all();
  out[t] = { columns: cols, rows: rows.map((r) => cols.map((c) => r[c])) };
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify(out));
console.log(`Wrote ${tables.length} tables to ${outPath}`);
for (const t of tables) console.log(`  ${t}: ${out[t].rows.length} rows`);
