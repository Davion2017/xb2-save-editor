import { IXC2SaveObject, ItemHandle, ItemHandle32 } from '../binary';
import {
  concatBytes,
  getByteSubArray,
  readF32,
  readI16,
  readU16,
  readU32,
  writeF32,
  writeI16,
  writeU16,
  writeU32,
} from '../binary';

export class DriverSkill implements IXC2SaveObject {
  static readonly SIZE = 0xa;
  ids: number[] = [0, 0, 0];
  columnNo = 0;
  level = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    for (let i = 0; i < 3; i++) this.ids[i] = readU16(data, i * 2);
    this.columnNo = readU16(data, 6);
    this.level = readU16(data, 8);
  }

  toRawData(): Uint8Array {
    return concatBytes([
      writeU16(this.ids[0]),
      writeU16(this.ids[1]),
      writeU16(this.ids[2]),
      writeU16(this.columnNo),
      writeU16(this.level),
    ]);
  }
}

export class Pouch implements IXC2SaveObject {
  static readonly SIZE = 0x8;
  static readonly COUNT = 3;
  time = 0;
  itemId = 0;
  isEnabled = false;

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.time = readF32(data, 0);
    this.itemId = readU16(data, 4);
    this.isEnabled = readU16(data, 6) === 1;
  }

  toRawData(): Uint8Array {
    return concatBytes([writeF32(this.time), writeU16(this.itemId), writeU16(this.isEnabled ? 1 : 0)]);
  }
}

export class Weapon implements IXC2SaveObject {
  static readonly SIZE = 0x14;
  artIds: number[] = [0, 0, 0];
  weaponPoints = 0;
  totalWeaponPoints = 0;

  constructor(data?: Uint8Array) {
    if (!data) return;
    for (let i = 0; i < 3; i++) this.artIds[i] = readU32(data, i * 4);
    this.weaponPoints = readU32(data, 0xc);
    this.totalWeaponPoints = readU32(data, 0x10);
  }

  toRawData(): Uint8Array {
    return concatBytes([
      writeU32(this.artIds[0]),
      writeU32(this.artIds[1]),
      writeU32(this.artIds[2]),
      writeU32(this.weaponPoints),
      writeU32(this.totalWeaponPoints),
    ]);
  }
}

export class Driver implements IXC2SaveObject {
  static SIZE: number = 0x5a0;
  static readonly DRIVER_ARTS_COUNT = 640;
  static readonly WEAPONS_COUNT: number = 27;

  braveryPoints = 0;
  braveryLevel = 0;
  truthPoints = 0;
  truthLevel = 0;
  compassionPoints = 0;
  compassionLevel = 0;
  justicePoints = 0;
  justiceLevel = 0;
  isInParty = false;
  id = 0;
  setBlade = 0;
  equippedBlades: number[] = [0, 0, 0];
  unk0x002C: Uint8Array = new Uint8Array(4);
  overtSkills: DriverSkill[] = [];
  hiddenSkills: DriverSkill[] = [];
  level = 0;
  hp = 0;
  strength = 0;
  ether = 0;
  dexterity = 0;
  agility = 0;
  luck = 0;
  physDef = 0;
  etherDef = 0;
  criticalRate = 0;
  guardRate = 0;
  unk0x00A8: Uint8Array = new Uint8Array(8);
  bonusExp = 0;
  battleExp = 0;
  currentSkillPoints = 0;
  totalSkillPoints = 0;
  weapons: Weapon[] = [];
  unk0x02DC: Uint8Array = new Uint8Array(12);
  accessoryId2 = 0;
  unk0x02EA: Uint8Array = new Uint8Array(2);
  accessoryHandle2: ItemHandle = new ItemHandle32(new Uint8Array(4));
  driverArtLevels: number[] = [];
  unk0x0570: Uint8Array = new Uint8Array(4);
  accessoryHandle0: ItemHandle = new ItemHandle32(new Uint8Array(4));
  accessoryId0 = 0;
  unk0x057A: Uint8Array = new Uint8Array(2);
  accessoryHandle1: ItemHandle = new ItemHandle32(new Uint8Array(4));
  accessoryId1 = 0;
  unk0x0582: Uint8Array = new Uint8Array(2);
  pouchInfo: Pouch[] = [];
  unk0x059C: Uint8Array = new Uint8Array(4);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.braveryPoints = readU32(data, 0x0);
    this.braveryLevel = readU32(data, 0x4);
    this.truthPoints = readU32(data, 0x8);
    this.truthLevel = readU32(data, 0xc);
    this.compassionPoints = readU32(data, 0x10);
    this.compassionLevel = readU32(data, 0x14);
    this.justicePoints = readU32(data, 0x18);
    this.justiceLevel = readU32(data, 0x1c);
    this.isInParty = readU16(data, 0x20) === 1;
    this.id = readU16(data, 0x22);
    this.setBlade = readI16(data, 0x24);
    this.equippedBlades = [readU16(data, 0x26), readU16(data, 0x28), readU16(data, 0x2a)];
    this.unk0x002C = getByteSubArray(data, 0x2c, 4);
    this.overtSkills = [];
    for (let i = 0; i < 5; i++)
      this.overtSkills.push(new DriverSkill(getByteSubArray(data, 0x30 + i * DriverSkill.SIZE, DriverSkill.SIZE)));
    this.hiddenSkills = [];
    for (let i = 0; i < 5; i++)
      this.hiddenSkills.push(new DriverSkill(getByteSubArray(data, 0x62 + i * DriverSkill.SIZE, DriverSkill.SIZE)));
    this.level = readU16(data, 0x94);
    this.hp = readU16(data, 0x96);
    this.strength = readU16(data, 0x98);
    this.ether = readU16(data, 0x9a);
    this.dexterity = readU16(data, 0x9c);
    this.agility = readU16(data, 0x9e);
    this.luck = readU16(data, 0xa0);
    this.physDef = readU16(data, 0xa2);
    this.etherDef = readU16(data, 0xa4);
    this.criticalRate = data[0xa6];
    this.guardRate = data[0xa7];
    this.unk0x00A8 = getByteSubArray(data, 0xa8, 8);
    this.bonusExp = readU32(data, 0xb0);
    this.battleExp = readU32(data, 0xb4);
    this.currentSkillPoints = readU32(data, 0xb8);
    this.totalSkillPoints = readU32(data, 0xbc);
    this.weapons = [];
    for (let i = 0; i < Driver.WEAPONS_COUNT; i++)
      this.weapons.push(new Weapon(getByteSubArray(data, 0xc0 + i * Weapon.SIZE, Weapon.SIZE)));
    this.unk0x02DC = getByteSubArray(data, 0x2dc, 12);
    this.accessoryId2 = readU16(data, 0x2e8);
    this.unk0x02EA = getByteSubArray(data, 0x2ea, 2);
    this.accessoryHandle2 = new ItemHandle32(getByteSubArray(data, 0x2ec, ItemHandle32.SIZE));
    this.driverArtLevels = Array.from(getByteSubArray(data, 0x2f0, Driver.DRIVER_ARTS_COUNT));
    this.unk0x0570 = getByteSubArray(data, 0x570, 4);
    this.accessoryHandle0 = new ItemHandle32(getByteSubArray(data, 0x574, ItemHandle32.SIZE));
    this.accessoryId0 = readU16(data, 0x578);
    this.unk0x057A = getByteSubArray(data, 0x57a, 2);
    this.accessoryHandle1 = new ItemHandle32(getByteSubArray(data, 0x57c, ItemHandle32.SIZE));
    this.accessoryId1 = readU16(data, 0x580);
    this.unk0x0582 = getByteSubArray(data, 0x582, 2);
    this.pouchInfo = [];
    for (let i = 0; i < 3; i++)
      this.pouchInfo.push(new Pouch(getByteSubArray(data, 0x584 + i * Pouch.SIZE, Pouch.SIZE)));
    this.unk0x059C = getByteSubArray(data, 0x59c, 4);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [];
    chunks.push(
      writeU32(this.braveryPoints),
      writeU32(this.braveryLevel),
      writeU32(this.truthPoints),
      writeU32(this.truthLevel),
      writeU32(this.compassionPoints),
      writeU32(this.compassionLevel),
      writeU32(this.justicePoints),
      writeU32(this.justiceLevel),
      writeU16(this.isInParty ? 1 : 0),
      writeU16(this.id),
      writeI16(this.setBlade),
      writeU16(this.equippedBlades[0]),
      writeU16(this.equippedBlades[1]),
      writeU16(this.equippedBlades[2]),
      this.unk0x002C,
    );
    for (const s of this.overtSkills) chunks.push(s.toRawData());
    for (const s of this.hiddenSkills) chunks.push(s.toRawData());
    chunks.push(
      writeU16(this.level),
      writeU16(this.hp),
      writeU16(this.strength),
      writeU16(this.ether),
      writeU16(this.dexterity),
      writeU16(this.agility),
      writeU16(this.luck),
      writeU16(this.physDef),
      writeU16(this.etherDef),
      new Uint8Array([this.criticalRate, this.guardRate]),
      this.unk0x00A8,
      writeU32(this.bonusExp),
      writeU32(this.battleExp),
      writeU32(this.currentSkillPoints),
      writeU32(this.totalSkillPoints),
    );
    for (let i = 0; i < Driver.WEAPONS_COUNT; i++) chunks.push(this.weapons[i].toRawData());
    chunks.push(
      this.unk0x02DC,
      writeU16(this.accessoryId2),
      this.unk0x02EA,
      this.accessoryHandle2.toRawData(),
      new Uint8Array(this.driverArtLevels.slice(0, Driver.DRIVER_ARTS_COUNT)),
      this.unk0x0570,
      this.accessoryHandle0.toRawData(),
      writeU16(this.accessoryId0),
      this.unk0x057A,
      this.accessoryHandle1.toRawData(),
      writeU16(this.accessoryId1),
      this.unk0x0582,
    );
    for (const p of this.pouchInfo) chunks.push(p.toRawData());
    chunks.push(this.unk0x059C);
    const out = concatBytes(chunks);
    if (out.length !== Driver.SIZE) throw new Error(`Driver: SIZE ALL WRONG!!! got ${out.length}`);
    return out;
  }
}

export class Driver150Ext implements IXC2SaveObject {
  static SIZE: number = 0x324;
  static readonly WEAPONS_COUNT = 9;
  static readonly DRIVER_ARTS_COUNT = 103;
  weapons150: Weapon[] = [];
  unk0x00B4: Uint8Array = new Uint8Array(0x12c);
  driverArtLevels150: number[] = [];
  unk0x0247: Uint8Array = new Uint8Array(0xdd);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.weapons150 = [];
    for (let i = 0; i < Driver150Ext.WEAPONS_COUNT; i++)
      this.weapons150.push(new Weapon(getByteSubArray(data, i * Weapon.SIZE, Weapon.SIZE)));
    this.unk0x00B4 = getByteSubArray(data, 0xb4, 0x12c);
    this.driverArtLevels150 = Array.from(getByteSubArray(data, 0x1e0, Driver150Ext.DRIVER_ARTS_COUNT));
    this.unk0x0247 = getByteSubArray(data, 0x247, 0xdd);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [];
    for (const w of this.weapons150) chunks.push(w.toRawData());
    chunks.push(this.unk0x00B4, new Uint8Array(this.driverArtLevels150), this.unk0x0247);
    return concatBytes(chunks);
  }
}

export class DriverIra extends Driver {
  static override SIZE: number = 0xdac;
  static override WEAPONS_COUNT: number = 37;
  accessoryWeaponHandle: ItemHandle = new ItemHandle32(new Uint8Array(4));
  accessoryWeaponID = 0;
  unk0x05A6: Uint8Array = new Uint8Array(0xa);
  weaponsRearGuard: Weapon[] = [];
  unk0x0894: Uint8Array = new Uint8Array(0x118);
  weaponsSwitchTalent: Weapon[] = [];
  unk0x0C90: Uint8Array = new Uint8Array(0x11c);

  constructor(data?: Uint8Array) {
    super(data);
    if (!data) return;
    this.accessoryWeaponHandle = new ItemHandle32(getByteSubArray(data, 0x5a0, ItemHandle32.SIZE));
    this.accessoryWeaponID = readU16(data, 0x5a4);
    this.unk0x05A6 = getByteSubArray(data, 0x5a6, 0xa);
    this.weaponsRearGuard = [];
    for (let i = 0; i < DriverIra.WEAPONS_COUNT; i++)
      this.weaponsRearGuard.push(new Weapon(getByteSubArray(data, 0x5b0 + i * Weapon.SIZE, Weapon.SIZE)));
    this.unk0x0894 = getByteSubArray(data, 0x894, 0x118);
    this.weaponsSwitchTalent = [];
    for (let i = 0; i < DriverIra.WEAPONS_COUNT; i++)
      this.weaponsSwitchTalent.push(new Weapon(getByteSubArray(data, 0x9ac + i * Weapon.SIZE, Weapon.SIZE)));
    this.unk0x0C90 = getByteSubArray(data, 0xc90, 0x11c);
  }

  override toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [super.toRawData()];
    chunks.push(
      this.accessoryWeaponHandle.toRawData(),
      writeU16(this.accessoryWeaponID),
      this.unk0x05A6,
    );
    for (const w of this.weaponsRearGuard) chunks.push(w.toRawData());
    chunks.push(this.unk0x0894);
    for (const w of this.weaponsSwitchTalent) chunks.push(w.toRawData());
    chunks.push(this.unk0x0C90);
    return concatBytes(chunks);
  }
}

export class DriverIraExt implements IXC2SaveObject {
  static SIZE = 0x324;
  static readonly WEAPONS_COUNT = 9;
  static readonly DRIVER_ARTS_COUNT = 103;
  unk0x0000: Uint8Array = new Uint8Array(4);
  weaponsIra: Weapon[] = [];
  unk0x00B8: Uint8Array = new Uint8Array(0x12c);
  driverArtLevelsIra: number[] = [];
  unk0x024B: Uint8Array = new Uint8Array(0xd9);

  constructor(data?: Uint8Array) {
    if (!data) return;
    this.unk0x0000 = getByteSubArray(data, 0x0, 4);
    this.weaponsIra = [];
    for (let i = 0; i < DriverIraExt.WEAPONS_COUNT; i++)
      this.weaponsIra.push(new Weapon(getByteSubArray(data, 0x4 + i * Weapon.SIZE, Weapon.SIZE)));
    this.unk0x00B8 = getByteSubArray(data, 0xb8, 0x12c);
    this.driverArtLevelsIra = Array.from(getByteSubArray(data, 0x1e4, DriverIraExt.DRIVER_ARTS_COUNT));
    this.unk0x024B = getByteSubArray(data, 0x24b, 0xd9);
  }

  toRawData(): Uint8Array {
    const chunks: Uint8Array[] = [this.unk0x0000];
    for (const w of this.weaponsIra) chunks.push(w.toRawData());
    chunks.push(this.unk0x00B8, new Uint8Array(this.driverArtLevelsIra), this.unk0x024B);
    return concatBytes(chunks);
  }
}
