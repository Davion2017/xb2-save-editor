// Verifies real save files with the web core library.
// Usage: npx tsx tools/verify-real.ts <savefile.sav> [...]
import { readFileSync } from 'node:fs';
import { XC2SaveSerialization, XC2Save150, XC2SaveIra, XC2Data } from '../core/src/index';

const files = process.argv.slice(2);
if (files.length === 0) {
  console.error('Usage: npx tsx tools/verify-real.ts <savefile.sav> [...]');
  process.exit(1);
}

let failed = 0;
for (const file of files) {
  try {
    const raw = new Uint8Array(readFileSync(file));
    const compressed = XC2SaveSerialization.isCompressed(raw);
    const save = XC2SaveSerialization.deserialize(raw);
    const out = XC2SaveSerialization.serialize(save, false);
    const input = compressed ? XC2SaveSerialization.decompress(raw) : raw;
    const identical = out.length === input.length && out.every((b, i) => b === input[i]);
    const save2 = XC2SaveSerialization.deserialize(out);
    const out2 = XC2SaveSerialization.serialize(save2, false);
    const stable = out2.length === out.length && out2.every((b, i) => b === out[i]);
    const type = save instanceof XC2SaveIra ? 'XC2SaveIra (Torna)' : save instanceof XC2Save150 ? 'XC2Save150 (1.5.0+)' : 'XC2Save (pre-1.5.0)';
    console.log(`${file}`);
    console.log(`  type: ${type}  input: ${raw.length} bytes  compressed: ${compressed}  raw: ${out.length} bytes`);
    console.log(`  money: ${save.money}  play time: ${save.playTime.toString()}  quests: ${save.questCount}`);
    console.log(`  drivers: ${save.drivers.length}  blades: ${save.blades.length} (enabled: ${save.blades.filter((b) => b.isEnabled).length})`);
    console.log(`  driver[0]: ${save.drivers[0].id} ${XC2Data.Drivers().find((d) => d.id === save.drivers[0].id)?.name ?? '?'} Lv ${save.drivers[0].level} HP ${save.drivers[0].hp}`);
    console.log(`  items used: core chips ${save.itemBox.coreChipBox.filter((i) => !i.isEmptyItem()).length}, accessories ${save.itemBox.accessoryBox.filter((i) => !i.isEmptyItem()).length}`);
    console.log(`  round-trip byte-identical: ${identical}  serialize stable: ${stable}`);
    if (!identical || !stable) failed++;
  } catch (e) {
    console.error(`${file}: ERROR ${e instanceof Error ? e.message : String(e)}`);
    failed++;
  }
}
if (failed) process.exitCode = 1;
