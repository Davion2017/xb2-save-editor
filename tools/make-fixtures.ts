import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XC2Save, XC2Save150, XC2SaveIra, XC2SaveSerialization } from '../core/src/index';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, '../test-fixtures');
mkdirSync(outDir, { recursive: true });

const MAGIC = [0x5b, 0xa1, 0x03, 0x00];

function empty(size: number): Uint8Array {
  const raw = new Uint8Array(size);
  raw.set(MAGIC, 0);
  return raw;
}

// Base game (pre-1.5.0)
{
  const save = XC2SaveSerialization.deserialize(empty(XC2Save.SIZE));
  save.money = 123456;
  save.etherCrystals = 7890;
  save.playTime.hours = 12;
  save.playTime.minutes = 34;
  save.playTime.seconds = 56;
  save.aegisIsMythra = true;
  const chip = save.itemBox.coreChipBox[0];
  chip.id = 1;
  chip.type = 1;
  chip.qty = 5;
  chip.equipped = true;
  chip.serial = 100;
  save.itemBox.serials[0] = 100;
  save.flags.flags1Bit[1] = 1;
  save.flags.flags32Bit[0] = 123;
  save.drivers[0].id = 1;
  save.drivers[0].level = 99;
  save.drivers[0].hp = 9999;
  const blade = save.blades[0];
  blade.isEnabled = true;
  blade.id = 1;
  blade.rareNameId = 1;
  const name = 'Pyra';
  for (let i = 0; i < name.length; i++) blade.name[i] = name.charCodeAt(i);
  blade.nameLength = name.length;
  blade.trustPoints = 1000;
  blade.trustRank = 3;
  writeFileSync(resolve(outDir, 'base.sav'), XC2SaveSerialization.serialize(save, false));
  writeFileSync(resolve(outDir, 'base-compressed.sav'), XC2SaveSerialization.serialize(save, true));
}

// Base game 1.5.0+
{
  const save = XC2SaveSerialization.deserialize(empty(XC2Save150.SIZE)) as XC2Save150;
  save.money = 222222;
  save.drivers[0].weapons[30].weaponPoints = 555;
  save.drivers[0].driverArtLevels[700] = 9;
  writeFileSync(resolve(outDir, 'base150.sav'), XC2SaveSerialization.serialize(save, false));
}

// Torna ~ The Golden Country
{
  const save = XC2SaveSerialization.deserialize(empty(XC2SaveIra.SIZE)) as XC2SaveIra;
  save.money = 333333;
  save.driversIra[0].weaponsRearGuard[0].weaponPoints = 777;
  save.driversIra[0].weapons[30].weaponPoints = 888;
  save.driversIra[0].driverArtLevels[700] = 4;
  writeFileSync(resolve(outDir, 'ira.sav'), XC2SaveSerialization.serialize(save, false));
}

console.log('Fixtures written to', outDir);
