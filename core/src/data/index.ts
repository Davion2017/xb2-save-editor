import rawTables from './tables.json';
import rawAffinity from './affinity.json';

export interface AffinityStage {
  effect: string;
  condition: string;
}
export interface AffinityData {
  blades: Record<string, Record<string, Record<string, AffinityStage>>>;
  nodes: Record<string, Record<string, AffinityStage>>;
}
export const AFFINITY_DATA = rawAffinity as unknown as AffinityData;

export type LANG = 'EN' | 'CN';

let CURRENT_LANG: LANG = 'CN';
export function setDataLang(l: LANG): void {
  CURRENT_LANG = l;
}
export function getDataLang(): LANG {
  return CURRENT_LANG;
}

interface RawTable {
  columns: string[];
  rows: (string | number | null)[][];
}
const TABLES = rawTables as unknown as Record<string, RawTable>;

export interface IdName {
  id: number;
  name: string;
}

type Row = Record<string, string | number | null>;

function rows(table: string): Row[] {
  const t = TABLES[table];
  if (!t) return [];
  return t.rows.map((r) => {
    const o: Row = {};
    t.columns.forEach((c, i) => (o[c] = r[i]));
    return o;
  });
}

function localized(row: Row, prefix: 'Name' | 'Desc' | 'Text', l: LANG): string {
  const v = row[`${prefix}_${l}`];
  if (v !== undefined && v !== null && String(v) !== '') return String(v);
  if (l !== 'EN') {
    const en = row[`${prefix}_EN`];
    if (en !== undefined && en !== null) return String(en);
  }
  return '';
}

function nameOf(row: Row, l: LANG): string {
  return localized(row, 'Name', l);
}

function idNameTable(table: string, l: LANG, suffixId = false): IdName[] {
  return rows(table).map((r) => {
    const id = Number(r.ID);
    const name = nameOf(r, l);
    return { id, name: suffixId ? `${name} [${id}]` : name };
  });
}

let ITEM_ROWS_CACHE: Row[] | null = null;
let ITEM_BY_ID: Map<number, Row> | null = null;
function itemRows(): Row[] {
  if (!ITEM_ROWS_CACHE) {
    ITEM_ROWS_CACHE = rows('Items');
    ITEM_BY_ID = new Map();
    for (const r of ITEM_ROWS_CACHE) ITEM_BY_ID.set(Number(r.ID), r);
  }
  return ITEM_ROWS_CACHE;
}
function itemName(id: number, l: LANG): string {
  itemRows();
  const row = ITEM_BY_ID!.get(id);
  return row ? nameOf(row, l) : '';
}
function getItem(id: number): Row | undefined {
  itemRows();
  return ITEM_BY_ID!.get(id);
}

export const XC2Data = {
  LANG_STR: { EN: 'EN' } as Record<LANG, string>,

  Elements(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('Elements', l);
  },
  Drivers(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('Drivers', l);
  },
  DriversIra(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('Drivers', l).filter((d) => d.id >= 17);
  },
  ContainsDriver(id: number): boolean {
    return rows('Drivers').some((r) => Number(r.ID) === id);
  },
  DriverBladeSetStatus(l: LANG = CURRENT_LANG): { id: number; desc: string }[] {
    return rows('DriverBladeSetStatus').map((r) => ({
      id: Number(r.ID),
      desc: localized(r, 'Desc', l),
    }));
  },
  DriverArts(argsBits: number, l: LANG = CURRENT_LANG): IdName[] {
    const driverById = new Map(rows('Drivers').map((r) => [Number(r.ID), nameOf(r, l)]));
    const weaponTypeById = new Map(rows('WeaponTypes').map((r) => [Number(r.ID), nameOf(r, l)]));
    const friendly = (r: Row): IdName => {
      const id = Number(r.ID);
      const name = nameOf(r, l);
      if (id === 0) return { id, name };
      const wt = weaponTypeById.get(Number(r.WeaponTypeID)) ?? '';
      const dr = driverById.get(Number(r.DriverID)) ?? '';
      return { id, name: `${name} [${wt}] (${dr})` };
    };
    const all = rows('DriverArts').sort((a, b) => Number(a.ID) - Number(b.ID));
    const out: IdName[] = [];
    const add = (pred: (id: number) => boolean) => {
      for (const r of all) if (pred(Number(r.ID))) out.push(friendly(r));
    };
    if (argsBits & 1) add((id) => id === 0);
    if (argsBits & 2) add((id) => id >= 1 && id < 582);
    if (argsBits & 4) add((id) => id >= 582 && id < 672);
    if (argsBits & 8) add((id) => id >= 672 && id < 678);
    if (argsBits & 16) add((id) => id >= 678 && id < 687);
    if (argsBits & 32) add((id) => id >= 687);
    return out;
  },
  DriverArtEntries(l: LANG = CURRENT_LANG): { id: number; weaponTypeId: number; driverId: number; name: string }[] {
    const driverById = new Map(rows('Drivers').map((r) => [Number(r.ID), nameOf(r, l)]));
    const weaponTypeById = new Map(rows('WeaponTypes').map((r) => [Number(r.ID), nameOf(r, l)]));
    return rows('DriverArts')
      .map((r) => {
        const id = Number(r.ID);
        const name = nameOf(r, l);
        const weaponTypeId = Number(r.WeaponTypeID);
        const driverId = Number(r.DriverID);
        let friendly = name;
        if (id !== 0) {
          const wt = weaponTypeById.get(weaponTypeId) ?? '';
          const dr = driverById.get(driverId) ?? '';
          friendly = `${name} [${wt}] (${dr})`;
        }
        return { id, weaponTypeId, driverId, name: friendly };
      })
      .sort((a, b) => a.id - b.id);
  },
  DriverSkills(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('DriverSkills', l, true);
  },
  WeaponTypes(argsBits: number, l: LANG = CURRENT_LANG): IdName[] {
    const all = rows('WeaponTypes').map((r) => ({ id: Number(r.ID), name: nameOf(r, l) }));
    const out: IdName[] = all.filter((w) => w.id === 0);
    const add = (pred: (id: number) => boolean) => {
      for (const w of all) if (pred(w.id)) out.push(w);
    };
    if (argsBits & 1) add((id) => id >= 1 && id < 27);
    if (argsBits & 2) add((id) => id === 27);
    if (argsBits & 4) add((id) => id >= 28 && id < 33);
    if (argsBits & 8) add((id) => id >= 33);
    return out;
  },
  Weapons(l: LANG = CURRENT_LANG): IdName[] {
    return rows('Weapons').map((r) => {
      const id = Number(r.ID);
      const name = nameOf(r, l);
      if (id === 0) return { id, name };
      const chip = itemName(Number(r.CoreChipID), l);
      return { id, name: `${name} [${chip}]` };
    });
  },
  BladeCommonNames(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('BladeCommonNames', l);
  },
  BladeRareNames(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('BladeRareNames', l);
  },
  BladeTrustRanks(): IdName[] {
    return idNameTable('BladeTrustRanks', 'EN');
  },
  BladeSpecials(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('BladeSpecials', l, true);
  },
  BladeSpecialsLv4(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('BladeSpecialsLv4', l, true);
  },
  BladeArts(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('BladeArts', l, true);
  },
  BladeSkills(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('BladeSkills', l, true);
  },
  BladeFieldSkills(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('BladeFieldSkills', l, true);
  },
  PoppiPowerLevels(): { id: number; values: number[] }[] {
    return rows('PoppiPowerLevels').map((r) => ({
      id: Number(r.ID),
      values: [Number(r['1005']), Number(r['1006']), Number(r['1007'])],
    }));
  },
  Items(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('Items', l, true);
  },
  ItemTypes(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('ItemTypes', l);
  },
  FavCategories(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('FavCategories', l);
  },
  FavCategoriesIra(l: LANG = CURRENT_LANG): IdName[] {
    return idNameTable('FavCategoriesIra', l);
  },

  _itemBoxList(itemTypeId: number, offset: number, l: LANG): IdName[] {
    const out: IdName[] = [];
    for (const r of itemRows()) {
      if (Number(r.ItemTypeID) === 0) out.push({ id: Number(r.ID), name: nameOf(r, l) });
    }
    for (const r of itemRows()) {
      if (Number(r.ItemTypeID) === itemTypeId) {
        const id = Number(r.ID) - offset;
        out.push({ id, name: `${nameOf(r, l)} [${id}]` });
      }
    }
    return out;
  },
  GetCoreChips(l: LANG = CURRENT_LANG) { return this._itemBoxList(1, 10000, l); },
  GetAccessories(l: LANG = CURRENT_LANG) { return this._itemBoxList(2, 0, l); },
  GetAuxCores(l: LANG = CURRENT_LANG) { return this._itemBoxList(3, 17000, l); },
  GetCylinders(l: LANG = CURRENT_LANG) { return this._itemBoxList(5, 20000, l); },
  GetKeyItems(l: LANG = CURRENT_LANG) { return this._itemBoxList(6, 25000, l); },
  GetCollectibles(l: LANG = CURRENT_LANG) { return this._itemBoxList(7, 30000, l); },
  GetTreasure(l: LANG = CURRENT_LANG) { return this._itemBoxList(8, 35000, l); },
  GetUnrefinedAuxCores(l: LANG = CURRENT_LANG) { return this._itemBoxList(9, 15000, l); },
  GetPouchItems(l: LANG = CURRENT_LANG) { return this._itemBoxList(10, 40000, l); },
  GetCoreCrystals(l: LANG = CURRENT_LANG) { return this._itemBoxList(11, 45000, l); },
  GetBoosters(l: LANG = CURRENT_LANG) { return this._itemBoxList(12, 50000, l); },
  GetInfoItems(l: LANG = CURRENT_LANG) { return this._itemBoxList(14, 26000, l); },
  GetPoppiRoleCPU(l: LANG = CURRENT_LANG) { return this._itemBoxList(16, 56000, l); },
  GetPoppiElementCores(l: LANG = CURRENT_LANG) { return this._itemBoxList(17, 57000, l); },
  GetPoppiSpecialsEnhancingRAM(l: LANG = CURRENT_LANG) { return this._itemBoxList(18, 58000, l); },
  GetPoppiArtsCards(l: LANG = CURRENT_LANG) { return this._itemBoxList(19, 59000, l); },
  GetPoppiSkillRAM(l: LANG = CURRENT_LANG) { return this._itemBoxList(20, 60000, l); },

  _flagDict(table: string, l: LANG): Map<number, string> {
    const m = new Map<number, string>();
    for (const r of rows(table)) m.set(Number(r.ID), nameOf(r, l));
    return m;
  },
  Flags1Bit(l: LANG = CURRENT_LANG) { return this._flagDict('Flags1Bit', l); },
  Flags8Bit(l: LANG = CURRENT_LANG) { return this._flagDict('Flags8Bit', l); },
  Flags16Bit(l: LANG = CURRENT_LANG) { return this._flagDict('Flags16Bit', l); },
  Flags32Bit(l: LANG = CURRENT_LANG) { return this._flagDict('Flags32Bit', l); },

  _textDict(table: string, keyCol: string, l: LANG): Map<string, string> {
    const m = new Map<string, string>();
    for (const r of rows(table)) m.set(String(r[keyCol]), localized(r, 'Text', l));
    return m;
  },
  GetFrmAboutText(l: LANG = CURRENT_LANG) { return this._textDict('FrmAboutText', 'ControlName', l); },
  GetFrmFAQText(l: LANG = CURRENT_LANG) { return this._textDict('FrmFAQText', 'ControlName', l); },
  GetFrmMainText(l: LANG = CURRENT_LANG) { return this._textDict('FrmMainText', 'ControlName', l); },
  GetFrmMainInternalText(l: LANG = CURRENT_LANG) { return this._textDict('FrmMainInternalText', 'Name', l); },
};

export { getItem };
