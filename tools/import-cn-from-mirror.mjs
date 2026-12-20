// Imports Simplified Chinese names from the offline xenoblade2.cn mirror into XC2Data.db.
// Usage: node tools/import-cn-from-mirror.mjs [mirror-dir]
// Default mirror dir: ../../xenoblade2-mirror (sibling of this repo's parent)
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const mirrorDir = resolve(process.argv[2] ?? resolve(here, '../../../xenoblade2-mirror'));
const pagesDir = join(mirrorDir, 'pages');
const dbPath = resolve(here, '../../XC2SaveNETThingy/XC2Data.db');
if (!existsSync(pagesDir)) {
  console.error(`Mirror pages directory not found: ${pagesDir}`);
  process.exit(1);
}

const PREFIXES = ['物品-', '花的零件-', '黄金之国物品-', '武器-', '异刃-', '黄金之国伊拉-'];

function cleanHtml(x) {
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

function parsePage(path) {
  const html = readFileSync(path, 'utf8');
  const fields = {};
  const re = /<tr>\s*<t[dh][^>]*>([\s\S]*?)<\/t[dh]>\s*<t[dh][^>]*>([\s\S]*?)<\/t[dh]>\s*<\/tr>/g;
  let m;
  while ((m = re.exec(html))) {
    const k = cleanHtml(m[1]);
    const v = cleanHtml(m[2]);
    if (k && k.length < 30 && !(k in fields)) fields[k] = v;
  }
  return fields;
}

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (entry.endsWith('.html')) out.push(p);
  }
  return out;
}

console.log('Scanning mirror pages…');
const records = [];
for (const abs of walk(pagesDir)) {
  const rel = relative(pagesDir, abs).split('\\').join('/');
  if (!PREFIXES.some((p) => rel.startsWith(p))) continue;
  const fields = parsePage(abs);
  let title = rel.slice(0, -5);
  for (const p of PREFIXES) {
    if (title.startsWith(p)) {
      title = title.slice(p.length);
      break;
    }
  }
  records.push({
    file: rel,
    zh: title,
    en: (fields['英文名'] ?? '').trim(),
    ja: (fields['日文名'] ?? '').trim(),
    fields,
  });
}
console.log(`Parsed ${records.length} relevant pages`);

const norm = (s) =>
  String(s ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const byEn = new Map();
const byJa = new Map();
for (const r of records) {
  if (r.en) {
    const k = norm(r.en);
    if (!byEn.has(k)) byEn.set(k, []);
    byEn.get(k).push(r);
  }
  if (r.ja) {
    const k = norm(r.ja);
    if (!byJa.has(k)) byJa.set(k, []);
    byJa.get(k).push(r);
  }
}

const db = new DatabaseSync(dbPath);
const updates = [];
function setCn(table, id, cn, col = 'Name_CN') {
  updates.push({ table, id, cn, col });
}

function pickByCategory(cands, cats) {
  if (!cats || cands.length <= 1) return cands[0];
  const hit = cands.find((r) => cats.some((c) => (r.fields['分类'] ?? '').includes(c)));
  return hit ?? cands[0];
}

// ---------------- Blade rare names (also used for core crystal names) ----------------
const bladeZhById = new Map();
const bladeZhByEn = new Map();
for (const row of db.prepare('SELECT ID, Name_EN FROM BladeRareNames').all()) {
  const id = row.ID;
  const name = row.Name_EN;
  const cands = (byEn.get(norm(name)) ?? []).concat(byJa.get(norm(name)) ?? []);
  if (!cands.length) continue;
  const pref =
    cands.filter((r) => r.file.startsWith('异刃-') && !r.file.includes('/')) ?? [];
  const chosen = (pref.length ? pref : cands)[0];
  if (chosen) {
    bladeZhById.set(id, chosen.zh);
    bladeZhByEn.set(norm(name), chosen.zh);
  }
}

// ---------------- Items ----------------
const itemCategories = {
  1: ['核心晶片'],
  2: ['饰品'],
  3: ['辅助核心'],
  6: ['贵重品'],
  7: ['收藏道具'],
  8: ['宝藏'],
  9: ['辅助核心'],
  10: ['收纳包道具'],
  14: ['情报道具'],
  16: ['战斗类别CPU'],
  17: ['属性核心'],
  18: ['必杀技强化RAM'],
  19: ['武技卡'],
  20: ['技能RAM'],
};
const accessoryDiamonds = { Common: 1, Rare: 2, Legendary: 3 };
const itemTitles = new Set(records.filter((r) => r.file.startsWith('物品-')).map((r) => r.zh));
const itemManual = {
  'Common Core Crystal': '普通核心水晶',
  'Rare Core Crystal': '稀有核心水晶',
  'Legendary Core Crystal': '史诗核心水晶',
  'Divine Core Crystal': '传神的核心水晶',
  'Ebullient Core Crystal': '庄严的核心水晶',
  'Bravery Booster': '勇气增幅器',
  'Truth Booster': '诚实增幅器',
  'Compassion Booster': '慈悲增幅器',
  'Justice Booster': '正义增幅器',
  'Silver Cylinder': '白银气瓶',
};

const itemZhById = new Map();
for (const row of db.prepare('SELECT ID, ItemTypeID, Name_EN FROM Items').all()) {
  const id = row.ID;
  const type = row.ItemTypeID;
  const name = String(row.Name_EN ?? '');
  let zh = null;

  const acc = /^(.*?)\s*\[(Common|Rare|Legendary)\]$/.exec(name.trim());
  if (acc) {
    const cands = byEn.get(norm(acc[1])) ?? [];
    const want = accessoryDiamonds[acc[2]];
    const exact = cands.filter((r) => {
      const m = /◆+$/.exec(r.zh);
      return (m ? m[0].length : 0) === want;
    });
    if (exact.length) zh = exact[0].zh;
    else if (cands.length === 1) zh = cands[0].zh;
  }

  if (!zh) {
    const cands = byEn.get(norm(name));
    if (cands && cands.length) zh = pickByCategory(cands, itemCategories[type]).zh;
  }
  if (!zh) {
    const cands = byJa.get(norm(name));
    if (cands && cands.length) zh = pickByCategory(cands, itemCategories[type]).zh;
  }
  if (!zh && itemManual[name]) zh = itemManual[name];
  if (!zh && type === 11) {
    const m = /^(.+)'s Core Crystal$/.exec(name);
    if (m) {
      const bladeZh = bladeZhByEn.get(norm(m[1]));
      if (bladeZh && itemTitles.has(`${bladeZh}的核心水晶`)) zh = `${bladeZh}的核心水晶`;
    }
  }
  if (zh) {
    itemZhById.set(id, zh);
    setCn('Items', id, zh);
  }
}
console.log(`Items: ${itemZhById.size} / ${db.prepare('SELECT count(*) c FROM Items').get().c}`);

// ---------------- Weapons ----------------
const weaponTypeZh = new Map();
for (const row of db.prepare('SELECT ID, Name_EN FROM Weapons').all()) {
  const id = row.ID;
  const name = row.Name_EN;
  const cands = byEn.get(norm(name)) ?? [];
  if (cands.length === 1 && cands[0].fields['武器种类']) {
    weaponTypeZh.set(id, cands[0].fields['武器种类']);
  }
}
// infer type id -> chinese from weapon rows with unique wiki match
const weaponTypeZhById = new Map();
const wtManual = {
  0: '（无）',
  19: '旋棍',
  27: '圣杯之剑',
  28: '兔兔',
};
for (const row of db.prepare('SELECT ID, WeaponTypeID, CoreChipID, Name_EN FROM Weapons').all()) {
  const cands = byEn.get(norm(row.Name_EN)) ?? [];
  let pick = null;
  if (cands.length === 1) pick = cands[0];
  else if (cands.length > 1) {
    const chipZh = itemZhById.get(row.CoreChipID);
    if (chipZh) {
      const f = cands.filter((r) => norm(r.fields['对应核心晶片']) === norm(chipZh));
      if (f.length === 1) pick = f[0];
    }
    if (!pick) {
      const typeZh = weaponTypeZhById.get(row.WeaponTypeID);
      if (typeZh) {
        const f = cands.filter((r) => r.fields['武器种类'] === typeZh);
        if (f.length === 1) pick = f[0];
      }
    }
    if (!pick) pick = cands[0];
  }
  if (pick) {
    setCn('Weapons', row.ID, pick.zh);
    if (pick.fields['武器种类']) weaponTypeZhById.set(Number(row.WeaponTypeID), pick.fields['武器种类']);
  }
}
for (const [id, zh] of Object.entries(wtManual)) if (!weaponTypeZhById.has(Number(id))) weaponTypeZhById.set(Number(id), zh);
for (const [id, zh] of weaponTypeZhById) setCn('WeaponTypes', id, zh);

// ---------------- Simple manual tables ----------------
const driverZh = {
  0: '（无）',
  1: '莱克斯',
  2: '尼娅',
  3: '齐格',
  4: '虎',
  5: '凡达姆',
  6: '梅勒芙',
  7: '真（第1章客串）',
  8: '灭（第1章客串）',
  9: '真（第8章客串）',
  10: '齐格（兜帽）',
  11: '莱克斯（？）',
  12: '真（挑战模式）',
  13: '占位',
  14: '占位',
  15: '占位',
  16: '占位',
  17: '劳拉',
  18: '阿德尔',
  19: '雨果',
  20: '真',
  21: '霞',
  22: '光',
  23: '米诺奇',
  24: '迦具土',
  25: '绵津见',
};
for (const [id, zh] of Object.entries(driverZh)) setCn('Drivers', Number(id), zh);

const elementZh = ['（无）', '火', '水', '风', '地', '雷', '冰', '光', '暗'];
elementZh.forEach((zh, id) => setCn('Elements', id, zh));

const itemTypeZh = {
  0: '（无）',
  1: '核心晶片',
  2: '饰品',
  3: '辅助核心',
  4: '未知 4',
  5: '气瓶',
  6: '贵重品',
  7: '收藏道具',
  8: '宝藏',
  9: '未精炼辅助核心',
  10: '收纳包道具',
  11: '核心水晶',
  12: '增幅器',
  13: '未知 13',
  14: '情报道具',
  15: '未知 15',
  16: '战斗类别 CPU',
  17: '属性核心',
  18: '必杀技强化 RAM',
  19: '武技卡',
  20: '技能 RAM',
};
for (const [id, zh] of Object.entries(itemTypeZh)) setCn('ItemTypes', Number(id), zh);

const favZh = {
  0: '（无）',
  12: '主食',
  13: '蔬菜',
  14: '肉类',
  15: '鱼类',
  16: '甜品',
  17: '饮料',
  18: '乐器',
  19: '美术品',
  20: '书籍',
  21: '桌游',
  22: '化妆品',
  23: '纺织品',
};
for (const [id, zh] of Object.entries(favZh)) setCn('FavCategories', Number(id), zh);
const favIraZh = {
  0: '（无）',
  12: '主食',
  13: '蔬菜',
  14: '肉类',
  15: '鱼类',
  16: '甜品',
  17: '饮料',
  18: '乐器',
  19: '护符',
  20: '剧本',
  21: '桌游',
  22: '香水',
  23: '护身符',
};
for (const [id, zh] of Object.entries(favIraZh)) setCn('FavCategoriesIra', Number(id), zh);

const bladeSetZh = {
  '-1': '（无）',
  0: '第一异刃',
  1: '第二异刃',
  2: '第三异刃',
  3: '未知（仅光+雷克斯？）',
};
for (const [id, zh] of Object.entries(bladeSetZh)) setCn('DriverBladeSetStatus', Number(id), zh, 'Desc_CN');

// Blade field skills: high-confidence official names from the mirror wiki pages
const fieldSkillZh = {
  2: '森林学', 3: '植物学', 4: '农学', 5: '昆虫学', 6: '鱼类学', 7: '矿物学',
  9: '打捞技术',
  10: '火属性之力', 11: '水属性之力', 12: '地属性之力', 13: '风属性之力',
  14: '雷属性之力', 15: '冰属性之力', 16: '暗属性之力', 17: '光属性之力',
  18: '开锁', 19: '观察眼', 20: '跳跃', 21: '怪力', 22: '集中力',
  23: '古代文明的知识', 24: '诺彭的知识', 25: '忍耐力', 26: '料理',
  61: '怪力', 63: '采矿', 64: '开锁', 65: '观察眼', 66: '忍耐力', 67: '集中力',
  68: '森林学', 69: '植物学', 70: '昆虫学', 71: '鱼类学', 72: '矿物学', 73: '女孩谈话',
};
for (const [id, zh] of Object.entries(fieldSkillZh)) setCn('BladeFieldSkills', Number(id), zh);

// Blade arts (common blade arts documented on the mirror wiki)
const bladeArtZh = {
  1: '会心提升', 2: '命中提升', 3: '武技强化', 4: '填充量提升', 5: '伤害吸收',
  6: '反应动作无效', 7: '减益清除', 8: '背面攻击提升', 9: '获取仇恨值',
  10: '无敌', 11: '嘲讽', 12: '恶臭', 13: '封锁御刃者', 14: '封锁异刃',
  15: '回复无效', 16: '莫纳德装甲', 17: '超级力量',
  18: '印章 A', 19: '印章 B', 20: '印章 C',
  23: '物理防御下降', 24: '以太防御下降', 25: '抗性下降',
};
for (const [id, zh] of Object.entries(bladeArtZh)) setCn('BladeArts', Number(id), zh);

// ---------------- Apply updates ----------------
const allowedTables = new Set([
  'Items', 'Weapons', 'BladeRareNames', 'Drivers', 'Elements', 'WeaponTypes',
  'ItemTypes', 'FavCategories', 'FavCategoriesIra', 'DriverBladeSetStatus',
  'BladeFieldSkills', 'BladeArts',
]);
db.exec('BEGIN');
try {
  const stmts = new Map();
  for (const u of updates) {
    if (!allowedTables.has(u.table)) throw new Error('unexpected table ' + u.table);
    const key = `${u.table}:${u.col}`;
    if (!stmts.has(key)) {
      stmts.set(key, db.prepare(`UPDATE ${u.table} SET ${u.col} = ? WHERE ID = ?`));
    }
    stmts.get(key).run(u.cn, u.id);
  }
  // BladeRareNames updates were computed separately
  const bladeStmt = db.prepare('UPDATE BladeRareNames SET Name_CN = ? WHERE ID = ?');
  for (const [id, zh] of bladeZhById) bladeStmt.run(zh, id);
  // Translate common "(none)" placeholders in every table that has Name_CN
  for (const t of ['Items', 'Weapons', 'BladeRareNames', 'BladeCommonNames', 'Drivers', 'Elements', 'WeaponTypes', 'ItemTypes', 'FavCategories', 'FavCategoriesIra', 'BladeFieldSkills', 'BladeArts', 'BladeSkills', 'BladeSpecials', 'BladeSpecialsLv4', 'DriverSkills', 'DriverArts']) {
    db.prepare(`UPDATE ${t} SET Name_CN = '（无）' WHERE Name_EN = '(none)'`).run();
  }
  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}

// Report
for (const t of ['Items', 'Weapons', 'BladeRareNames', 'Drivers', 'Elements', 'WeaponTypes', 'ItemTypes', 'FavCategories', 'FavCategoriesIra', 'DriverBladeSetStatus', 'BladeFieldSkills', 'BladeArts']) {
  const col = t === 'DriverBladeSetStatus' ? 'Desc_CN' : 'Name_CN';
  const total = db.prepare(`SELECT count(*) c FROM ${t}`).get().c;
  const done = db.prepare(`SELECT count(*) c FROM ${t} WHERE ${col} IS NOT NULL AND ${col} != ''`).get().c;
  console.log(`${t}: ${done}/${total} translated`);
}
db.close();

// Regenerate tables.json
console.log('Regenerating core/src/data/tables.json…');
execFileSync(process.execPath, [resolve(here, 'gen-data.mjs')], { stdio: 'inherit' });
