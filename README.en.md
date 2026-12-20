# XC2 Save Editor — Web

[简体中文](README.md) | English

A browser port of **XC2SaveNETThingy**, the save editor for *Xenoblade Chronicles 2* and
*Torna ~ The Golden Country*. It runs entirely in the browser: save files never leave the user's device.

## Quick start

```bash
npm install
npm run dev        # start the Vite dev server
npm run build      # type-check + production build -> apps/editor/dist
npm run preview    # preview the production build
```

Deploy `apps/editor/dist` to any static host (GitHub Pages, Cloudflare Pages, Netlify, …).
All assets are relative (`base: './'`), so it also works from a sub-path.

## Features

- Loads all save formats supported by the original editor:
  - Base game pre-1.5.0 (`0x1176A0` bytes)
  - Base game 1.5.0+ (`0x126D90` bytes)
  - Torna ~ The Golden Country (`0x137B10` bytes)
  - Both compressed (`CMP_HEADER` + zlib) and uncompressed files
- Saves as `bf2savefile.sav` / `irasavefile.sav`, uncompressed by default (like the original)
  or compressed via the “Compress output” checkbox.
- Built-in save templates (`apps/editor/public/templates/`, copied to `dist/templates/` on build):
  the real 3.0.0 base-game and Torna saves plus three synthetic samples for the old / 1.5.0+ / Torna
  layouts. They can be loaded from the landing page or the “加载模板” dropdown in the header.
- Editing tabs: Misc (money, time, quests, party, raw fields…), Drivers (stats, ideas, skills,
  arts, weapons, accessories/pouches, 1.5.0+ and Torna extensions), Blades (main, specials,
  arts, skills, Poppiswap, affinity chart, resource data, other, unknown), Items (all 18 boxes
  with name lookup, search, sorting, “Max Qty All”, add item, serials), Game Flags
  (1/2/4/8/16/32-bit with names and filtering), Map, Merc Groups, Tiger! Tiger!, Events and a
  raw hex viewer.
- Data tables (names, arts, items, flags, UI text) are generated from the original `XC2Data.db`
  into `core/src/data/tables.json`.
- Interface is localized to Simplified Chinese, with a 中文 / English data-language switch (default
  Chinese, falls back to English when a Chinese name is missing). All game-name tables are fully
  translated (items, weapons, rare/common blades, drivers, weapon types, item types, favorite
  categories, Blade Specials / Lv4 / Blade Arts / Battle Skills / Field Skills, Driver Arts /
  Driver Skills, flags, elements). Chinese names come from the official BDAT data tables at
  `https://xenoblade.github.io/xb2_cn/bdat/` (`tools/import-cn-from-bdat.mjs`), supplemented by the
  offline xenoblade2.cn mirror (`tools/import-cn-from-mirror.mjs`); run `npm run import-cn` to
  rebuild `XC2Data.db` and `core/src/data/tables.json` (these import scripts expect the original
  XC2SaveNETThingy `XC2Data.db` and the mirror folder as siblings of this repository).

## Layout

```
.
├─ core/           # @xc2/core — dependency-free TS port of XC2SaveNETThingy
│  ├─ src/binary.ts         # little-endian helpers, PaddedString, Vec3, RealTime, GameTime, ItemHandle…
│  ├─ src/save/             # items, driver, blade, misc, xc2save (all 32 save objects + zlib layer)
│  ├─ src/data/             # generated tables.json + XC2Data query helpers
│  └─ test/                 # vitest round-trip / editing / data tests
├─ apps/editor/             # React + Vite UI
├─ tools/
│  ├─ gen-data.mjs          # XC2Data.db -> tables.json
│  ├─ make-fixtures.ts      # generates synthetic test saves (not real game saves)
│  └─ e2e.ts                # headless-browser smoke test (Playwright)
```

## Tests

```bash
npm test          # core unit tests (byte-identical round-trip for all 3 save formats,
                  # compressed round-trip, editing persistence, data tables)
npm run e2e       # builds fixtures, starts vite preview, drives Chromium headless:
                  # load/edit/download/verify base, compressed, 1.5.0+ and Torna saves
npm run test:all  # unit tests + production build + e2e
```

The e2e script looks for the Playwright Chromium headless shell in the local Playwright cache;
set `CHROMIUM_PATH` to point at another Chromium executable if needed.

## Porting notes

- The core library keeps the original fixed-offset layout and serializes every object back to
  bytes in the same order, so unedited bytes are preserved exactly. The unit tests assert
  byte-for-byte equality between input and `serialize(deserialize(input))` for synthetic saves
  filled with pseudo-random data (normalized only for fields the original editor itself treats
  as booleans and float NaN payloads).
- Padded strings (`Blade` resource names) keep their original trailing garbage bytes verbatim
  until the string is edited; the original C# editor zeroed that padding on every save.
- Real save verification: `npx tsx tools/verify-real.ts <file.sav> [...]` checks a save file
  round-trips byte-identically. Set `REAL_SAVE_DIR=<folder>` when running `npm run e2e` to also
  load and re-download real `bf2savefile.sav` / `irasavefile.sav` files through the browser UI.
- Verified against real game version **3.0.0** saves (base game `0x126D90` layout and Torna
  compressed save): all driver/blade/item IDs resolve, content versions read as
  `[2, 5, 4, 2, 16]`, and unmodified saves round-trip byte-identically.
- Compression uses `pako` (zlib) instead of the bundled `ZLIB.dll`; the 16-byte `CMP_HEADER`
  prefix is unchanged.
- Two small fixes over the original C# where it truncated data: `Item.unk2` is written back to
  bit 31 (the original wrote it to bit 30), and `Blade.createEventID` / `Blade.nameLength` keep
  all 32 bits instead of being read as 16-bit and rewritten as 32-bit.
- No server or native dependencies; `XC2Data.db` is replaced by the generated JSON tables.
