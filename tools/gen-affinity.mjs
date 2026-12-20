// Generates core/src/data/affinity.json from the offline xenoblade2.cn mirror's
// 牵绊圆环 pages (one page per blade). Each page has h3 sections (node names) with
// a table of stage / effect / condition rows.
// Usage: node tools/gen-affinity.mjs [mirror-dir]
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const mirrorDir = resolve(process.argv[2] ?? resolve(here, '../../../xenoblade2-mirror'));
const pagesDir = join(mirrorDir, 'pages');
const outPath = resolve(here, '../core/src/data/affinity.json');
if (!existsSync(pagesDir)) {
  console.error('Mirror pages directory not found:', pagesDir);
  process.exit(1);
}

function clean(x) {
  return x
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/\s+/g, ' ')
    .trim();
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (entry.endsWith('.html')) out.push(p);
  }
  return out;
}

const SKIP_HEADS = new Set([
  '未登录', '搜索', '命名空间', '更多', '页面操作', '导航', 'wiki工具',
  '页面工具', '用户页面工具', '目录', '刷新',
]);

const blades = {};
const nodes = {};
let pages = 0;
let conflicts = 0;

for (const abs of walk(pagesDir)) {
  const rel = relative(pagesDir, abs).split('\\').join('/');
  if (!rel.endsWith('/牵绊圆环.html')) continue;
  let title = rel.slice(0, -'/牵绊圆环.html'.length);
  let key;
  if (title.startsWith('异刃-')) key = title.slice('异刃-'.length);
  else if (title.startsWith('黄金之国伊拉-')) key = 'ira:' + title.slice('黄金之国伊拉-'.length);
  else continue;
  const html = readFileSync(abs, 'utf8');
  pages++;
  const bladeNodes = {};
  const parts = html.split(/(<h3[^>]*>[\s\S]*?<\/h3>)/);
  for (let i = 1; i < parts.length; i += 2) {
    const head = clean(parts[i]);
    if (!head || SKIP_HEADS.has(head)) continue;
    const body = parts[i + 1] ?? '';
    const tableMatch = /<table[\s\S]*?<\/table>/.exec(body);
    if (!tableMatch) continue;
    const rows = [...tableMatch[0].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) =>
      [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map((c) => clean(c[1])),
    );
    if (!rows.length || rows[0][0] !== '阶段') continue;
    const stages = {};
    for (const r of rows.slice(1)) {
      if (r.length < 3) continue;
      const stage = String(Number(r[0]));
      if (!/^\d+$/.test(stage)) continue;
      stages[stage] = { effect: r[1] ?? '', condition: r[2] ?? '' };
    }
    if (!Object.keys(stages).length) continue;
    bladeNodes[head] = stages;
    // Global node-name fallback (first occurrence wins; conflicting duplicates are common for generic skills)
    const existing = nodes[head];
    if (existing) {
      for (const [st, info] of Object.entries(stages)) {
        if (existing[st] && (existing[st].effect !== info.effect || existing[st].condition !== info.condition)) {
          conflicts++;
        } else if (!existing[st]) {
          existing[st] = info;
        }
      }
    } else {
      nodes[head] = stages;
    }
  }
  blades[key] = bladeNodes;
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, JSON.stringify({ blades, nodes }));
console.log(`Parsed ${pages} affinity chart pages -> ${Object.keys(blades).length} blades, ${Object.keys(nodes).length} node names`);
if (conflicts) console.log(`Kept first version for ${conflicts} differing duplicate stage(s)`);
console.log('Written to', outPath);
