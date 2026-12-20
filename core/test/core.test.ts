import { describe, it, expect } from 'vitest';
import { makeSave, emptySave } from './fixture';
import {
  XC2Save,
  XC2Save150,
  XC2SaveIra,
  XC2SaveSerialization,
  Blade,
  Item,
  ItemBox,
  ElapseTime,
  XC2Data,
  isXC2Save150,
  isXC2SaveIra,
  AFFINITY_DATA,
} from '../src/index';

function describeSave(save: XC2Save): Uint8Array {
  return XC2SaveSerialization.serialize(save, false);
}

describe('save round-trip', () => {
  it('old (pre-1.5.0) save parses and serializes byte-identically', () => {
    const raw = makeSave(XC2Save.SIZE, 111);
    const save = XC2SaveSerialization.deserialize(raw);
    expect(save).toBeInstanceOf(XC2Save);
    expect(save).not.toBeInstanceOf(XC2Save150);
    const out = describeSave(save);
    expect(out.length).toBe(raw.length);
    expect(Buffer.from(out).equals(Buffer.from(raw))).toBe(true);
  });

  it('1.5.0+ save parses and serializes byte-identically', () => {
    const raw = makeSave(XC2Save150.SIZE, 222);
    const save = XC2SaveSerialization.deserialize(raw);
    expect(isXC2Save150(save)).toBe(true);
    expect(isXC2SaveIra(save)).toBe(false);
    const out = describeSave(save);
    expect(out.length).toBe(raw.length);
    expect(Buffer.from(out).equals(Buffer.from(raw))).toBe(true);
  });

  it('Torna (Ira) save parses and serializes byte-identically', () => {
    const raw = makeSave(XC2SaveIra.SIZE, 333);
    const save = XC2SaveSerialization.deserialize(raw);
    expect(isXC2SaveIra(save)).toBe(true);
    const out = describeSave(save);
    expect(out.length).toBe(raw.length);
    expect(Buffer.from(out).equals(Buffer.from(raw))).toBe(true);
  });

  it('compressed save round-trips through zlib compression', () => {
    for (const [size, seed] of [
      [XC2Save.SIZE, 444],
      [XC2Save150.SIZE, 555],
      [XC2SaveIra.SIZE, 666],
    ] as const) {
      const raw = makeSave(size, seed);
      const compressed = XC2SaveSerialization.compress(raw);
      expect(XC2SaveSerialization.isCompressed(compressed)).toBe(true);
      const save = XC2SaveSerialization.deserialize(compressed);
      expect(Buffer.from(save.toRawData()).equals(Buffer.from(raw))).toBe(true);
      const recompressed = XC2SaveSerialization.serialize(save, true);
      const back = XC2SaveSerialization.decompress(recompressed);
      expect(Buffer.from(back).equals(Buffer.from(raw))).toBe(true);
    }
  });

  it('rejects bad magic and bad size with helpful errors', () => {
    const raw = makeSave(XC2Save.SIZE, 777);
    raw[0] = 0x00;
    expect(() => XC2SaveSerialization.deserialize(raw)).toThrow(/Magic 值不正确/);
    const short = makeSave(100, 888);
    short.set([0x5b, 0xa1, 0x03, 0x00], 0);
    expect(() => XC2SaveSerialization.deserialize(short)).toThrow(/大小不正确/);
  });
});

describe('field editing', () => {
  it('edits money, items, flags and blades and persists changes', () => {
    const raw = emptySave(XC2Save.SIZE);
    const save = XC2SaveSerialization.deserialize(raw);
    save.money = 9999999;
    save.etherCrystals = 12345;

    const item = save.itemBox.coreChipBox[0];
    expect(item.isEmptyItem()).toBe(true);
    item.id = 5;
    item.type = 1;
    item.qty = 99;
    item.equipped = true;
    item.serial = 123456;
    item.time = new ElapseTime();
    item.time.hours = 12;
    item.time.minutes = 34;
    item.time.seconds = 56;

    save.flags.flags1Bit[123] = 1;
    save.flags.flags32Bit[7] = 0xdeadbeef;

    const blade = save.blades[0];
    blade.trustPoints = 4321;
    blade.trustRank = 5;
    blade.rareNameId = 3;

    const out = save.toRawData();
    const reloaded = XC2SaveSerialization.deserialize(out);
    expect(reloaded.money).toBe(9999999);
    expect(reloaded.etherCrystals).toBe(12345);
    const ri = reloaded.itemBox.coreChipBox[0];
    expect(ri.id).toBe(5);
    expect(ri.type).toBe(1);
    expect(ri.qty).toBe(99);
    expect(ri.equipped).toBe(true);
    expect(ri.serial).toBe(123456);
    expect(ri.time.hours).toBe(12);
    expect(ri.time.minutes).toBe(34);
    expect(ri.time.seconds).toBe(56);
    expect(reloaded.flags.flags1Bit[123]).toBe(1);
    expect(reloaded.flags.flags32Bit[7]).toBe(0xdeadbeef);
    expect(reloaded.blades[0].trustPoints).toBe(4321);
    expect(reloaded.blades[0].trustRank).toBe(5);
    expect(reloaded.blades[0].rareNameId).toBe(3);
  });

  it('supports 1.5.0+ driver extension data sharing', () => {
    const raw = makeSave(XC2Save150.SIZE, 1212);
    const save = XC2SaveSerialization.deserialize(raw) as XC2Save150;
    expect(save.driver150Exts.length).toBe(16);
    expect(save.drivers[0].weapons.length).toBe(36);
    expect(save.drivers[0].driverArtLevels.length).toBe(743);
    save.drivers[0].weapons[30].weaponPoints = 777777;
    save.drivers[0].driverArtLevels[700] = 9;
    const reloaded = XC2SaveSerialization.deserialize(save.toRawData()) as XC2Save150;
    expect(reloaded.driver150Exts[0].weapons150[3].weaponPoints).toBe(777777);
    expect(reloaded.driver150Exts[0].driverArtLevels150[60]).toBe(9);
  });

  it('supports Torna driver data', () => {
    const raw = makeSave(XC2SaveIra.SIZE, 1313);
    const save = XC2SaveSerialization.deserialize(raw) as XC2SaveIra;
    expect(save.driversIra.length).toBe(16);
    expect(save.driverIraExts.length).toBe(16);
    expect(save.driversIra[0].weapons.length).toBe(27 + 9);
    save.driversIra[0].weaponsRearGuard[2].totalWeaponPoints = 55555;
    save.driversIra[0].driverArtLevels[700] = 4;
    const reloaded = XC2SaveSerialization.deserialize(save.toRawData()) as XC2SaveIra;
    expect(reloaded.driversIra[0].weaponsRearGuard[2].totalWeaponPoints).toBe(55555);
    expect(reloaded.driverIraExts[0].driverArtLevelsIra[60]).toBe(4);
  });

  it('preserves trailing garbage bytes in padded strings unless edited', () => {
    const raw = makeSave(XC2Save.SIZE, 4242);
    // Put a string with garbage after the terminator in blade 1's ModelResourceName
    const base = 0x5a3c + Blade.SIZE + 0x70c;
    raw.fill(0, base, base + 0x14);
    const s = 'bl/bl000201';
    for (let i = 0; i < s.length; i++) raw[base + i] = s.charCodeAt(i);
    raw[base + s.length] = 0x21; // garbage byte
    raw[base + 0x13] = 0x7f; // garbage in length upper bytes
    raw[base + 0x10] = s.length; // real length byte
    const save = XC2SaveSerialization.deserialize(raw);
    const blade = save.blades[1];
    expect(blade.modelResourceName.str).toBe(s);
    expect(Buffer.from(save.toRawData()).equals(Buffer.from(raw))).toBe(true);
    // Editing the string regenerates the field (zeroing garbage), like the original editor
    blade.modelResourceName.str = 'bl/bl000202';
    const reloaded = XC2SaveSerialization.deserialize(save.toRawData());
    expect(reloaded.blades[1].modelResourceName.str).toBe('bl/bl000202');
    expect(reloaded.blades[1].modelResourceName.toRawData()[base - base + 0x10]).toBe(s.length);
  });

  it('supports blade affinity chart export/import', () => {
    const blade = new Blade(new Uint8Array(Blade.SIZE));
    blade.bArtsAchieve[0].achieveQuests[1].count = 42;
    blade.keyAchievement.achieveQuests[4].achievementID = 7;
    const chart = blade.exportAffinityChart();
    expect(chart.length).toBe(Blade.AFF_CHART_SIZE);
    const blade2 = new Blade(new Uint8Array(Blade.SIZE));
    blade2.importAffinityChart(chart);
    expect(blade2.bArtsAchieve[0].achieveQuests[1].count).toBe(42);
    expect(blade2.keyAchievement.achieveQuests[4].achievementID).toBe(7);
  });
});

describe('data tables', () => {
  it('exposes drivers, items and flags from the original database', () => {
    expect(XC2Data.Drivers().length).toBe(26);
    expect(XC2Data.ContainsDriver(1)).toBe(true);
    expect(XC2Data.ContainsDriver(9999)).toBe(false);
    expect(XC2Data.DriversIra().every((d) => d.id >= 17)).toBe(true);
    expect(XC2Data.Items().length).toBe(4009);
    expect(XC2Data.Flags1Bit().size).toBe(61);
    expect(XC2Data.GetCoreChips().length).toBe(61);
    expect(XC2Data.GetAccessories().length).toBeGreaterThan(100);
    expect(XC2Data.DriverArts(1 | 2).length).toBe(1 + 581);
    expect(XC2Data.DriverArts(1 | 2 | 4 | 8 | 16 | 32).length).toBe(743);
    expect(XC2Data.WeaponTypes(1 | 2 | 4 | 8).length).toBe(37);
    expect(XC2Data.Weapons().length).toBe(1410);
    expect(XC2Data.PoppiPowerLevels().length).toBe(20);
    const firstChipEn = XC2Data.GetCoreChips('EN')[1];
    expect(firstChipEn).toEqual({ id: 1, name: 'Lead Chip [1]' });
    const firstChipCn = XC2Data.GetCoreChips()[1];
    expect(firstChipCn).toEqual({ id: 1, name: '铅质晶片 [1]' });
    expect(XC2Data.Drivers().find((d) => d.id === 1)?.name).toBe('莱克斯');
    expect(XC2Data.BladeRareNames().find((d) => d.id === 1)?.name).toBe('焰');
    expect(XC2Data.Elements().find((d) => d.id === 1)?.name).toBe('火');
    expect(XC2Data.Flags1Bit('EN').size).toBe(61);
    const rexArts = XC2Data.DriverArtEntries().filter((e) => e.driverId === 1);
    expect(rexArts.length).toBe(175);
    expect(rexArts.find((e) => e.id === 4)?.name).toContain('利剑强击');
    expect(rexArts.every((e) => e.driverId === 1)).toBe(true);
    expect(AFFINITY_DATA.blades['焰']['火焰新星']['1'].effect).toContain('攻击野兽时');
    expect(AFFINITY_DATA.blades['ira:光']['暮光击']['1'].effect).toBeTruthy();
    const loraArts = XC2Data.DriverArtEntries().filter((e) => e.driverId === 17);
    expect(loraArts.length).toBe(11);
    expect(loraArts.some((e) => e.name.includes('飞燕'))).toBe(true);
  });
});

describe('item box', () => {
  it('has the expected layout and size', () => {
    const box = new ItemBox(new Uint8Array(ItemBox.SIZE));
    expect(box.coreChipBox.length).toBe(200);
    expect(box.accessoryBox.length).toBe(900);
    expect(box.poppiSkillRAMBox.length).toBe(700);
    expect(box.serials.length).toBe(19);
    expect(box.toRawData().length).toBe(ItemBox.SIZE);
    const item = new Item();
    item.id = 0x1fff;
    item.type = 0x3f;
    item.qty = 0x3ff;
    item.unk1 = true;
    item.equipped = true;
    item.unk2 = true;
    item.serial = 0x3ffffff;
    item.unk3 = 0x3f;
    const round = new Item(item.toRawData());
    expect(round.id).toBe(0x1fff);
    expect(round.type).toBe(0x3f);
    expect(round.qty).toBe(0x3ff);
    expect(round.unk1).toBe(true);
    expect(round.equipped).toBe(true);
    expect(round.unk2).toBe(true);
    expect(round.serial).toBe(0x3ffffff);
    expect(round.unk3).toBe(0x3f);
  });
});
