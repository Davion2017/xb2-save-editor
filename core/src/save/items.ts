import {
  IXC2SaveObject,
  ElapseTime,
  concatBytes,
  getByteSubArray,
  readU16,
  readU32,
  writeU16,
  writeU32,
} from '../binary';

export const enum ItemCmpField {
  ID = 'ID',
  NAME = 'NAME',
  QTY = 'QTY',
  EQUIPPED = 'EQUIPPED',
  TIME = 'TIME',
  SERIAL = 'SERIAL',
}

export class Item implements IXC2SaveObject {
  static readonly SIZE = 0xc;
  static readonly ID_BITS = 13;
  static readonly TYPE_BITS = 6;
  static readonly QTY_BITS = 10;
  static readonly UNK1_BITS = 1;
  static readonly EQUIPPED_BITS = 1;
  static readonly UNK2_BITS = 1;
  static readonly SERIAL_BITS = 26;
  static readonly UNK3_BITS = 6;

  id = 0;
  type = 0;
  qty = 0;
  unk1 = false;
  equipped = false;
  unk2 = false;
  time: ElapseTime = new ElapseTime();
  serial = 0;
  unk3 = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    const pt1 = readU32(data, 0);
    this.id = pt1 & ((1 << Item.ID_BITS) - 1);
    this.type = (pt1 >>> Item.ID_BITS) & ((1 << Item.TYPE_BITS) - 1);
    this.qty = (pt1 >>> (Item.ID_BITS + Item.TYPE_BITS)) & ((1 << Item.QTY_BITS) - 1);
    this.unk1 = ((pt1 >>> (Item.ID_BITS + Item.TYPE_BITS + Item.QTY_BITS)) & 1) === 1;
    this.equipped = ((pt1 >>> (Item.ID_BITS + Item.TYPE_BITS + Item.QTY_BITS + Item.UNK1_BITS)) & 1) === 1;
    this.unk2 = (pt1 >>> 31) === 1;
    this.time = new ElapseTime(getByteSubArray(data, 4, 4));
    const pt2 = readU32(data, 8);
    this.serial = pt2 & ((1 << Item.SERIAL_BITS) - 1);
    this.unk3 = pt2 >>> (32 - Item.UNK3_BITS);
  }

  get timeHours(): number {
    return this.time.hours;
  }
  set timeHours(v: number) {
    this.time.hours = v;
  }
  get timeMinutes(): number {
    return this.time.minutes;
  }
  set timeMinutes(v: number) {
    this.time.minutes = v;
  }
  get timeSeconds(): number {
    return this.time.seconds;
  }
  set timeSeconds(v: number) {
    this.time.seconds = v;
  }

  toRawData(): Uint8Array {
    const pt1 =
      ((this.unk2 ? 1 : 0) << 31) |
      ((this.equipped ? 1 : 0) << (Item.ID_BITS + Item.TYPE_BITS + Item.QTY_BITS + Item.UNK1_BITS)) |
      ((this.unk1 ? 1 : 0) << (Item.ID_BITS + Item.TYPE_BITS + Item.QTY_BITS)) |
      ((this.qty & 0x3ff) << (Item.ID_BITS + Item.TYPE_BITS)) |
      ((this.type & 0x3f) << Item.ID_BITS) |
      (this.id & 0x1fff);
    const pt2 = (((this.unk3 & 0x3f) << Item.SERIAL_BITS) | (this.serial & 0x3ffffff)) >>> 0;
    return concatBytes([writeU32(pt1 >>> 0), this.time.toRawData(), writeU32(pt2)]);
  }

  isEmptyItem(): boolean {
    return (
      this.id === 0 &&
      this.type === 0 &&
      this.qty === 0 &&
      !this.unk1 &&
      !this.equipped &&
      !this.unk2 &&
      this.time.hours === 0 &&
      this.time.minutes === 0 &&
      this.time.seconds === 0 &&
      this.serial === 0 &&
      this.unk3 === 0
    );
  }
}

export type ItemComparer = (a: Item, b: Item, nameA?: string, nameB?: string) => number;

function emptyLast(a: Item, b: Item): number | null {
  if (a.isEmptyItem()) return 1;
  if (b.isEmptyItem()) return -1;
  return null;
}

export function getItemComparer(field: ItemCmpField, desc: boolean): ItemComparer {
  const dir = desc ? -1 : 1;
  switch (field) {
    case ItemCmpField.ID:
      return (x, y) => {
        const e = emptyLast(x, y);
        if (e !== null) return e;
        return x.id < y.id ? -dir : x.id > y.id ? dir : 0;
      };
    case ItemCmpField.NAME:
      return (_x, _y, nameX = '', nameY = '') => {
        // matches Item.ItemComparerNameAsc/Desc: empties and "(...)" names sort last
        const xEmpty = nameX === '' || nameX.startsWith('(');
        const yEmpty = nameY === '' || nameY.startsWith('(');
        if (xEmpty) return 1;
        if (yEmpty) return -1;
        const a = nameX.toLowerCase();
        const b = nameY.toLowerCase();
        return a < b ? -dir : a > b ? dir : 0;
      };
    case ItemCmpField.QTY:
      return (x, y) => {
        const e = emptyLast(x, y);
        if (e !== null) return e;
        return x.qty < y.qty ? -dir : x.qty > y.qty ? dir : 0;
      };
    case ItemCmpField.EQUIPPED:
      return (x, y) => {
        const e = emptyLast(x, y);
        if (e !== null) return e;
        if (desc) {
          // NotEquip comparer: unequipped first
          if (!x.equipped && !y.equipped) return 0;
          return !x.equipped ? -1 : 1;
        }
        if (x.equipped && y.equipped) return 0;
        return x.equipped ? -1 : 1;
      };
    case ItemCmpField.TIME:
      return (x, y) => {
        const e = emptyLast(x, y);
        if (e !== null) return e;
        return x.time.compareTo(y.time) * dir;
      };
    case ItemCmpField.SERIAL:
      return (x, y) => {
        const e = emptyLast(x, y);
        if (e !== null) return e;
        return x.serial < y.serial ? -dir : x.serial > y.serial ? dir : 0;
      };
  }
}

export interface ItemBoxLayout {
  key: string;
  label: string;
  offset: number;
  count: number;
}

export class ItemBox implements IXC2SaveObject {
  static readonly SIZE = 0x122ec;

  static readonly LAYOUT: ItemBoxLayout[] = [
    { key: 'coreChipBox', label: 'Core Chips', offset: 0x0, count: 200 },
    { key: 'accessoryBox', label: 'Accessories', offset: 0x960, count: 900 },
    { key: 'auxCoreBox', label: 'Aux Cores', offset: 0x3390, count: 500 },
    { key: 'cylinderBox', label: 'Cylinders', offset: 0x4b00, count: 200 },
    { key: 'keyItemBox', label: 'Key Items', offset: 0x5460, count: 500 },
    { key: 'infoItemBox', label: 'Info Items', offset: 0x6bd0, count: 200 },
    { key: 'eventBox', label: 'Event Items', offset: 0x7530, count: 100 },
    { key: 'collectibleBox', label: 'Collectibles', offset: 0x79e0, count: 500 },
    { key: 'treasureBox', label: 'Treasure', offset: 0x9150, count: 200 },
    { key: 'unrefinedAuxCoreBox', label: 'Unrefined Aux Cores', offset: 0x9ab0, count: 500 },
    { key: 'pouchItemBox', label: 'Pouch Items', offset: 0xb220, count: 500 },
    { key: 'coreCrystalBox', label: 'Core Crystals', offset: 0xc990, count: 200 },
    { key: 'boosterBox', label: 'Boosters', offset: 0xd2f0, count: 200 },
    { key: 'poppiRoleCPUBox', label: 'Poppi Role CPU', offset: 0xdc50, count: 200 },
    { key: 'poppiElementCoreBox', label: 'Poppi Element Cores', offset: 0xe5b0, count: 200 },
    {
      key: 'poppiSpecialsEnhancingRAMBox',
      label: 'Poppi Specials Enhancing RAM',
      offset: 0xef10,
      count: 200,
    },
    { key: 'poppiArtsCardBox', label: 'Poppi Arts Cards', offset: 0xf870, count: 200 },
    { key: 'poppiSkillRAMBox', label: 'Poppi Skill RAM', offset: 0x101d0, count: 700 },
  ];

  coreChipBox: Item[] = [];
  accessoryBox: Item[] = [];
  auxCoreBox: Item[] = [];
  cylinderBox: Item[] = [];
  keyItemBox: Item[] = [];
  infoItemBox: Item[] = [];
  eventBox: Item[] = [];
  collectibleBox: Item[] = [];
  treasureBox: Item[] = [];
  unrefinedAuxCoreBox: Item[] = [];
  pouchItemBox: Item[] = [];
  coreCrystalBox: Item[] = [];
  boosterBox: Item[] = [];
  poppiRoleCPUBox: Item[] = [];
  poppiElementCoreBox: Item[] = [];
  poppiSpecialsEnhancingRAMBox: Item[] = [];
  poppiArtsCardBox: Item[] = [];
  poppiSkillRAMBox: Item[] = [];
  serials: number[] = [];

  constructor(data?: Uint8Array) {
    if (!data) return;
    for (const layout of ItemBox.LAYOUT) {
      const items: Item[] = [];
      for (let i = 0; i < layout.count; i++) {
        items.push(
          new Item(
            getByteSubArray(data, layout.offset + i * Item.SIZE, Item.SIZE),
          ),
        );
      }
      (this as unknown as Record<string, Item[]>)[layout.key] = items;
    }
    this.serials = [];
    for (let i = 0; i < 19; i++) this.serials.push(readU32(data, 0x122a0 + i * 4));
  }

  getBox(key: string): Item[] {
    return (this as unknown as Record<string, Item[]>)[key];
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [];
    for (const layout of ItemBox.LAYOUT) {
      for (const item of this.getBox(layout.key)) chunks.push(item.toRawData());
    }
    for (const s of this.serials) chunks.push(writeU32(s));
    const out = concatBytes(chunks);
    if (out.length !== ItemBox.SIZE) throw new Error(`ItemBox: SIZE ALL WRONG!!! expected ${ItemBox.SIZE} got ${out.length}`);
    return out;
  }
}
