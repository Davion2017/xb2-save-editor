// Imports official Simplified Chinese names from the Xenoblade 2 BDAT data tables
// published at https://xenoblade.github.io/xb2_cn/bdat/ (IDs align with XC2Data.db).
// Usage: node tools/import-cn-from-bdat.mjs
import { DatabaseSync } from 'node:sqlite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(here, '../../XC2SaveNETThingy/XC2Data.db');
const BASE = 'https://xenoblade.github.io/xb2_cn/bdat/common/';

const TABLES = [
  'BTL_Arts_Bl', 'BTL_Arts_BlSp', 'BTL_Arts_Dr', 'BTL_Skill_Bl', 'BTL_Skill_Dr',
  'BTL_Buff', 'FLD_FieldSkillList',
  'ITM_PcWpnChip', 'ITM_PcEquip', 'ITM_OrbEquip', 'ITM_SalvageList', 'ITM_PreciousList',
  'ITM_CollectionList', 'ITM_TresureList', 'ITM_Orb', 'ITM_FavoriteList', 'ITM_CrystalList',
  'ITM_BoosterList', 'ITM_InfoList', 'ITM_HanaRole', 'ITM_HanaAtr', 'ITM_HanaArtsEnh',
  'ITM_HanaNArtsSet', 'ITM_HanaAssist', 'ITM_PcWpn', 'ITM_PcWpnType',
  'CHR_Dr', 'CHR_Bl', 'BLD_NameList',
];

function decodeEntities(s) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}

function parseBdat(html) {
  const headerMatch = /<tr id="header">([\s\S]*?)<\/tr>/.exec(html);
  const headers = headerMatch
    ? [...headerMatch[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map((m) =>
        decodeEntities(m[1].replace(/<[^>]+>/g, '')).trim(),
      )
    : [];
  const rows = new Map();
  const rowRe = /<tr id="([^"]+)">([\s\S]*?)<\/tr>/g;
  let m;
  while ((m = rowRe.exec(html))) {
    if (!/^\d+$/.test(m[1])) continue;
    const cells = [...m[2].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) =>
      decodeEntities(c[1].replace(/<[^>]+>/g, '')).trim(),
    );
    const rec = {};
    headers.forEach((h, i) => {
      if (i < cells.length) rec[h] = cells[i];
    });
    rows.set(Number(m[1]), rec);
  }
  return rows;
}

async function fetchTable(name) {
  const url = BASE + name + '.html';
  let lastErr;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': 'xc2-save-web-import/1.0' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const html = await res.text();
      const rows = parseBdat(html);
      console.log(`Fetched ${name}: ${rows.size} rows`);
      return rows;
    } catch (e) {
      lastErr = e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw new Error(`Failed to fetch ${name}: ${lastErr}`);
}

console.log('Fetching Chinese BDAT tables…');
const data = {};
for (const t of TABLES) data[t] = await fetchTable(t);
// English CHR_Bl is used to map BladeRareNames (their IDs do not match CHR_Bl IDs)
let chrBlEn = new Map();
{
  const res = await fetch('https://xenoblade.github.io/xb2/bdat/common/CHR_Bl.html', {
    headers: { 'User-Agent': 'xc2-save-web-import/1.0' },
  });
  if (!res.ok) throw new Error('Failed to fetch English CHR_Bl');
  chrBlEn = parseBdat(await res.text());
  console.log(`Fetched English CHR_Bl: ${chrBlEn.size} rows`);
}

const db = new DatabaseSync(dbPath);
const updates = [];
const set = (table, id, cn, col = 'Name_CN') => updates.push({ table, id, cn, col });

// ---------------- Items ----------------
const itemTableByType = {
  1: 'ITM_PcWpnChip',
  2: 'ITM_PcEquip',
  3: 'ITM_OrbEquip',
  5: 'ITM_SalvageList',
  6: 'ITM_PreciousList',
  7: 'ITM_CollectionList',
  8: 'ITM_TresureList',
  9: 'ITM_Orb',
  10: 'ITM_FavoriteList',
  11: 'ITM_CrystalList',
  12: 'ITM_BoosterList',
  14: 'ITM_InfoList',
  16: 'ITM_HanaRole',
  17: 'ITM_HanaAtr',
  18: 'ITM_HanaArtsEnh',
  19: 'ITM_HanaNArtsSet',
  20: 'ITM_HanaAssist',
};
const diamonds = { Common: '◆', Rare: '◆◆', Legendary: '◆◆◆' };
// Torna key items whose names live in message files rather than ITM_PreciousListIra
const tornaKeyItems = {
  25501: '暴食面具', 25502: '苍穹戒指', 25503: '消失之镜', 25504: '评论家之扇',
  25505: '军团之箱', 25506: '繁荣之梳', 25507: '多彩之链',
  25515: '白银探索者', 25516: '黄金探索者', 25517: '棱镜镐', 25518: '芳香剂',
  25519: '坚硬灰泥', 25520: '电气石', 25521: '滴滴石',
  25529: '能量腌菜', 25530: '米蕾的泥铃', 25531: '秘密旗帜设计图', 25532: '秘密铃铛设计图',
  25533: '秘密壶设计图', 25534: '秘密翅膀设计图', 25535: '沙漠药',
  25541: '幽界连接中继器', 25543: '诺彭的邀请函 第2部分',
};
const itemRows = db.prepare('SELECT ID, ItemTypeID, Name_EN, Name_CN FROM Items').all();
let itemsDone = 0;
for (const row of itemRows) {
  if (row.ID === 0) {
    set('Items', 0, '（无）');
    continue;
  }
  const table = itemTableByType[row.ItemTypeID];
  if (!table) continue;
  let name = data[table].get(row.ID)?.Name ?? '';
  if (!name) name = tornaKeyItems[row.ID] ?? '';
  if (!name && /^UNKNOWN_\d+/.test(String(row.Name_EN))) name = `未知道具 ${row.ID}`;
  if (!name) continue;
  if (row.ItemTypeID === 2) {
    const m = /\[(Common|Rare|Legendary)\]$/.exec(String(row.Name_EN));
    if (m) name += diamonds[m[1]];
  }
  set('Items', row.ID, name);
  itemsDone++;
}
console.log(`Items mapped from BDAT: ${itemsDone}`);

// ---------------- Weapons / types ----------------
for (const row of db.prepare('SELECT ID, Name_EN, Name_CN FROM Weapons').all()) {
  if (row.ID === 0) { set('Weapons', 0, '（无）'); continue; }
  let name = data['ITM_PcWpn'].get(row.ID)?.Name;
  if (!name && /^UNKNOWN_\d+/.test(String(row.Name_EN))) name = `未知武器 ${row.ID}`;
  if (name) set('Weapons', row.ID, name);
}
for (const row of db.prepare('SELECT ID, Name_EN FROM WeaponTypes').all()) {
  if (row.ID === 0) { set('WeaponTypes', 0, '（无）'); continue; }
  const name = data['ITM_PcWpnType'].get(row.ID)?.Name;
  if (name) set('WeaponTypes', row.ID, name);
}

// ---------------- Drivers ----------------
const driverRows = db.prepare('SELECT ID, Name_EN FROM Drivers').all();
for (const row of driverRows) {
  if (row.ID === 0) { set('Drivers', 0, '（无）'); continue; }
  const rec = data['CHR_Dr'].get(row.ID);
  const name = rec?.Name ?? '';
  if (name) set('Drivers', row.ID, name);
  else if (String(row.Name_EN).startsWith('DUMMY')) set('Drivers', row.ID, '占位');
}

// ---------------- Blades ----------------
// BladeRareNames IDs are NOT CHR_Bl IDs; map by English name using CHR_Bl (EN) -> CHR_Bl (CN)
const chrBlZhByEn = new Map();
for (const [chrId, zhRec] of data['CHR_Bl']) {
  const enName = String(chrBlEn.get(chrId)?.Name ?? '').trim();
  const zhName = String(zhRec.Name ?? '').trim();
  if (enName && zhName && !chrBlZhByEn.has(enName.toLowerCase())) {
    chrBlZhByEn.set(enName.toLowerCase(), zhName);
  }
}
const bladeRareRows = db.prepare('SELECT ID, Name_EN FROM BladeRareNames').all();
for (const row of bladeRareRows) {
  if (row.ID === 0) { set('BladeRareNames', 0, '（无）'); continue; }
  const zh = chrBlZhByEn.get(String(row.Name_EN).trim().toLowerCase());
  if (zh) set('BladeRareNames', row.ID, zh);
  else set('BladeRareNames', row.ID, `占位异刃 ${row.ID}`);
}
// Common blade placeholder names (Japanese-only in CHR_Bl) translated manually
const rarePlaceholders = {
  80: '男型·战斧', 81: '男型·长枪', 82: '男型·加农炮', 83: '男型·盾', 84: '男型·日本刀',
  85: '男型·球', 86: '男型·拳套',
  87: '强壮型·战斧', 88: '强壮型·长枪', 89: '强壮型·加农炮', 90: '强壮型·盾',
  91: '强壮型·日本刀', 92: '强壮型·球', 93: '强壮型·拳套',
  94: '女型·战斧', 95: '女型·长枪', 96: '女型·以太加农炮', 97: '女型·战锤',
  98: '女型·日本刀', 99: '女型·弹击球', 100: '女型·钩爪拳套', 101: '四足型·双环刃',
};
for (const [id, zh] of Object.entries(rarePlaceholders)) set('BladeRareNames', Number(id), zh);
// Pneuma placeholder name in CHR_Bl is "[ML:HomuriName ]"; the mirror wiki calls it 觉醒圣杯
set('BladeRareNames', 3, '觉醒圣杯');

// Common blade names: BLD_NameList ID 1..324 maps to DB ID 2..325 (DB ID 1 is "Team")
set('BladeCommonNames', 0, '（无）');
set('BladeCommonNames', 1, '队伍');
for (let i = 1; i <= 324; i++) {
  const name = data['BLD_NameList'].get(i)?.Category;
  if (name) set('BladeCommonNames', i + 1, name);
}

// ---------------- Battle arts / skills ----------------
for (const row of db.prepare('SELECT ID, Name_EN FROM BladeSpecials').all()) {
  if (row.ID === 0) { set('BladeSpecials', 0, '（无）'); continue; }
  const rec = data['BTL_Arts_Bl'].get(row.ID);
  let name = rec?.Name ?? '';
  if (!name && rec?.DebugName) name = rec.DebugName.replace(/出現攻撃・範囲/g, '出现攻击·范围');
  if (name) set('BladeSpecials', row.ID, name);
}

// English -> Chinese lookups for pattern-generated names like [Greataxe - Rex]
const weaponTypeEnCn = new Map();
for (const row of db.prepare('SELECT ID, Name_EN FROM WeaponTypes').all()) {
  const cn = data['ITM_PcWpnType'].get(row.ID)?.Name;
  if (cn) weaponTypeEnCn.set(String(row.Name_EN), cn);
}
const driverEnCn = new Map();
for (const row of db.prepare('SELECT ID, Name_EN FROM Drivers').all()) {
  const cn = data['CHR_Dr'].get(row.ID)?.Name ?? (String(row.Name_EN).startsWith('DUMMY') ? '占位' : '');
  if (cn) driverEnCn.set(String(row.Name_EN), cn);
}
for (const row of db.prepare('SELECT ID, Name_EN FROM BladeSpecialsLv4').all()) {
  if (row.ID === 0) { set('BladeSpecialsLv4', 0, '（无）'); continue; }
  let name = data['BTL_Arts_BlSp'].get(row.ID)?.Name ?? '';
  if (!name) {
    const m = /^\[(.+) - (.+)\]$/.exec(String(row.Name_EN));
    if (m) name = `[${weaponTypeEnCn.get(m[1]) ?? m[1]} - ${driverEnCn.get(m[2]) ?? m[2]}]`;
  }
  if (name) set('BladeSpecialsLv4', row.ID, name);
}

const jpDriverToCn = {
  レックス: '莱克斯', ニア: '尼娅', ジーク: '齐格', メレフ: '梅勒芙', トラ: '虎',
  ヴァンダム: '凡达姆', シン: '真', 通常攻撃: '普通攻击',
};
function translateNormalAttack(debugName) {
  if (!debugName) return '';
  let s = debugName.replace(/\u3000/g, '').replace(/\s+/g, '');
  s = s.replace(/通常攻撃(\d+)/, '普通攻击 $1');
  for (const [jp, cn] of Object.entries(jpDriverToCn)) s = s.split(jp).join(cn);
  return s;
}
for (const row of db.prepare('SELECT ID, Name_EN FROM DriverArts').all()) {
  if (row.ID === 0) { set('DriverArts', 0, '（无）'); continue; }
  const rec = data['BTL_Arts_Dr'].get(row.ID);
  let name = rec?.Name ?? '';
  if (!name) name = translateNormalAttack(rec?.DebugName ?? '');
  if (name) set('DriverArts', row.ID, name);
}

for (const row of db.prepare('SELECT ID, Name_EN FROM DriverSkills').all()) {
  if (row.ID === 0) { set('DriverSkills', 0, '（无）'); continue; }
  const name = data['BTL_Skill_Dr'].get(row.ID)?.Name;
  if (name) set('DriverSkills', row.ID, name);
}

const bladeSkillFallback = {
  142: '真的占位技能 1', 143: '真的占位技能 2', 144: '真的占位技能 3',
  265: '技能 1', 266: '技能 2', 267: '技能 3',
};
for (const row of db.prepare('SELECT ID, Name_EN FROM BladeSkills').all()) {
  if (row.ID === 0) { set('BladeSkills', 0, '（无）'); continue; }
  const name = data['BTL_Skill_Bl'].get(row.ID)?.Name || bladeSkillFallback[row.ID];
  if (name) set('BladeSkills', row.ID, name);
}

// Blade arts (BTL_Buff): some rows only have a debug name / referenced driver art
const bladeArtFallback = {
  18: '印章 A', 19: '印章 B', 20: '印章 C', 22: '受伤时填充回复',
  26: '飞燕', 27: '超越者', 28: '帝王掌控', 29: '无尽', 31: '预知', 32: '决斗',
  33: '狱圆火', 34: '返波',
};
for (const row of db.prepare('SELECT ID, Name_EN FROM BladeArts').all()) {
  if (row.ID === 0) { set('BladeArts', 0, '（无）'); continue; }
  const name = data['BTL_Buff'].get(row.ID)?.Name || bladeArtFallback[row.ID];
  if (name) set('BladeArts', row.ID, name);
}

// Field skills
for (const row of db.prepare('SELECT ID, Name_EN FROM BladeFieldSkills').all()) {
  if (row.ID === 0) { set('BladeFieldSkills', 0, '（无）'); continue; }
  let name = data['FLD_FieldSkillList'].get(row.ID)?.Name ?? '';
  if (!name) {
    const m = /^UNKNOWN_(\d+)$/.exec(String(row.Name_EN));
    if (m) name = `未知技能 ${m[1]}`;
  }
  if (name) set('BladeFieldSkills', row.ID, name);
}

// ---------------- Favorite category placeholders ----------------
for (const t of ['FavCategories', 'FavCategoriesIra']) {
  for (const row of db.prepare(`SELECT ID, Name_EN FROM ${t}`).all()) {
    const m = /^UNKNOWN_(\d+)$/.exec(String(row.Name_EN));
    if (m) set(t, row.ID, `未知类别 ${m[1]}`);
  }
}

// ---------------- Flags (hand-translated; flag tables are not in BDAT) ----------------
const bladeEnCn = new Map();
for (const row of db.prepare('SELECT Name_EN, Name_CN FROM BladeRareNames').all()) {
  if (row.Name_CN) bladeEnCn.set(String(row.Name_EN), row.Name_CN);
}
const wtEnCnForFlags = {
  Greataxe: '战斧', Megalance: '长枪', 'Ether Cannon': '以太巨炮', 'Shield Hammer': '战锤',
  'Chroma Katana': '刀', Bitball: '弹击球', 'Knuckle Claws': '钩爪拳套', 'Twin Rings': '双环刃',
};
const raceEnCn = { Male: '男型', Female: '女型', Brute: '强壮型', Beast: '四足型' };
for (const row of db.prepare('SELECT ID, Name_EN FROM Flags1Bit').all()) {
  const en = String(row.Name_EN);
  let cn = '';
  if (en.startsWith('Pneuma Name')) cn = '天之圣杯形态（未勾选=焰，勾选=光）';
  else {
    const m = /^(.+)'s Awakening Viewed$/.exec(en);
    if (m) {
      if (bladeEnCn.has(m[1])) cn = `${bladeEnCn.get(m[1])}的觉醒已观看`;
      else {
        const m2 = /^(.+) (Male|Female|Brute|Beast)$/.exec(m[1]);
        if (m2 && wtEnCnForFlags[m2[1]] && raceEnCn[m2[2]]) {
          cn = `${wtEnCnForFlags[m2[1]]}${raceEnCn[m2[2]]}的觉醒已观看`;
        }
      }
    }
  }
  if (cn) set('Flags1Bit', row.ID, cn);
}
const flag32Manual = {
  258: '已创建异刃数量', 259: '获得金钱总额', 260: '步行步数', 261: '游泳步数',
  262: '击败敌人数量', 263: '造成暴击次数', 264: '统计 116', 265: '牵绊总值',
  266: '统计 120', 267: '完成御刃者连击终结次数', 268: '统计 124',
  269: '完成异刃连击次数', 270: '发动连锁攻击次数', 271: '完成按键挑战次数',
  272: '救起队友次数', 273: '获得回复瓶总数', 274: '回避攻击次数', 275: '格挡攻击次数',
  276: '切换异刃次数', 277: '追加伤害总量', 278: '造成伤害总量', 279: '统计 146',
  280: '回复总量', 281: '发现地标数量', 282: '发现地点数量', 283: '发现秘境数量',
  284: '对话次数', 285: '跳跃次数', 286: '打捞次数', 287: '首次对话次数',
  288: '佣兵团任务完成次数', 289: '购买次数', 290: '出售次数', 291: '采集总数',
  292: '宝箱采集总数', 293: '使用收纳包次数', 294: '完成任务数量', 295: '消费金钱总额',
  296: '出售获得金钱总额', 297: '打捞商店使用次数', 298: '购买气瓶次数', 299: '停留次数',
  300: '开启宝箱数量', 301: '战斗总数', 302: '获得采集品总数',
  303: '战斗次数 1', 304: '战斗次数 2', 305: '战斗次数 3', 306: '战斗次数 4',
  307: '凛音金币', 308: '焰制作的料理数量', 309: '戈尔制作的甜点数量',
  310: '韦驮天制作的团子数量', 311: '薇尔编织的布料数量', 312: '达莉娅制作的冰制品数量',
  313: '牵绊对话总数', 314: '挑战战斗水晶总数', 315: '挑战战斗总数',
};
for (const [id, cn] of Object.entries(flag32Manual)) set('Flags32Bit', Number(id), cn);
set('Flags16Bit', 1550, '七冰粉丝数量');
set('Flags8Bit', 2127, '七冰声乐等级');
set('Flags8Bit', 2128, '七冰外貌等级');
set('Flags8Bit', 2129, '七冰灵魂等级');
set('Flags8Bit', 2132, '打捞点数');

// ---------------- Apply ----------------
const allowed = new Set([
  'Items', 'Weapons', 'WeaponTypes', 'Drivers', 'BladeRareNames', 'BladeCommonNames',
  'BladeSpecials', 'BladeSpecialsLv4', 'DriverArts', 'DriverSkills', 'BladeSkills',
  'BladeArts', 'BladeFieldSkills', 'FavCategories', 'FavCategoriesIra',
  'Flags1Bit', 'Flags8Bit', 'Flags16Bit', 'Flags32Bit',
]);
db.exec('BEGIN');
try {
  const stmts = new Map();
  for (const u of updates) {
    if (!allowed.has(u.table)) throw new Error('unexpected table ' + u.table);
    const key = `${u.table}:${u.col}`;
    if (!stmts.has(key)) stmts.set(key, db.prepare(`UPDATE ${u.table} SET ${u.col} = ? WHERE ID = ?`));
    stmts.get(key).run(u.cn, u.id);
  }
  db.exec('COMMIT');
} catch (e) {
  db.exec('ROLLBACK');
  throw e;
}

for (const t of ['Items', 'Weapons', 'WeaponTypes', 'Drivers', 'BladeRareNames', 'BladeCommonNames',
  'BladeSpecials', 'BladeSpecialsLv4', 'DriverArts', 'DriverSkills', 'BladeSkills', 'BladeArts', 'BladeFieldSkills',
  'FavCategories', 'FavCategoriesIra', 'Flags1Bit', 'Flags8Bit', 'Flags16Bit', 'Flags32Bit']) {
  const total = db.prepare(`SELECT count(*) c FROM ${t}`).get().c;
  const done = db.prepare(`SELECT count(*) c FROM ${t} WHERE Name_CN IS NOT NULL AND Name_CN != ''`).get().c;
  console.log(`${t}: ${done}/${total} translated`);
}
db.close();

console.log('Regenerating core/src/data/tables.json…');
execFileSync(process.execPath, [resolve(here, 'gen-data.mjs')], { stdio: 'inherit' });
