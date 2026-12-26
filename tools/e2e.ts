// End-to-end smoke test: loads fixtures in a headless browser, edits fields,
// downloads the save and verifies the edited bytes by reloading them in the core.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { XC2Save, XC2Save150, XC2SaveIra, XC2SaveSerialization } from '../core/src/index';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const fixtures = resolve(root, 'test-fixtures');
const downloadDir = resolve(root, 'test-fixtures/downloads');
mkdirSync(downloadDir, { recursive: true });

const executablePath =
  process.env.CHROMIUM_PATH ??
  resolve(
    process.env.HOME ?? '',
    'Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  );

const port = 4173;
const server = spawn('npx', ['vite', 'preview', '--port', String(port), '--strictPort'], {
  cwd: resolve(root, 'apps/editor'),
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://localhost:${port}/`);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('vite preview server did not start');
}

const results = [];
function check(name: string, cond: boolean, detail = '') {
  results.push({ name, ok: cond, detail });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

try {
  if (!existsSync(executablePath)) throw new Error('Chromium headless shell not found: ' + executablePath);
  await waitForServer();
  const browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();
  const pageErrors: string[] = [];
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error') pageErrors.push(m.text());
  });

  await page.goto(`http://localhost:${port}/`);
  check('landing page renders', await page.getByText('加载存档开始编辑').isVisible());
  check('template list rendered', (await page.locator('.template-btn').count()) === 5);
  await page.locator('.template-btn').first().click();
  await page.waitForSelector('.statusbar');
  const tplStatus = await page.locator('.statusbar').innerText();
  check('loading default template (3.0.0 base) works', tplStatus.includes('本体 1.5.0+') && tplStatus.includes('bf2savefile-3.0.0.sav'));
  // header template dropdown: switch to Torna template
  await page.locator('.template-select select').selectOption({ index: 2 });
  await page.waitForFunction(() => document.querySelector('.statusbar')?.textContent?.includes('irasavefile-3.0.0.sav'));
  const tplIra = await page.locator('.statusbar').innerText();
  check('loading Torna template via dropdown works', tplIra.includes('伊拉'));
  // reload to get back to a clean landing state before the main flow
  await page.reload();

  const loadFixture = async (name: string) => {
    await page.locator('input[type=file]').setInputFiles(resolve(fixtures, name));
    await page.waitForSelector('.statusbar');
  };

  // --- Base save ---
  await loadFixture('base.sav');
  const status = await page.locator('.statusbar').innerText();
  check('base save detected', status.includes('本体 1.5.0 之前'), status.split('\n')[0]);
  check('base save money shown', status.includes('金钱 123456'));

  // Render every tab and every sub-tab at least once (catches render-time exceptions)
  const topTab = (name: string) => page.locator('nav.tabs > button.tab', { hasText: name }).first();
  const subTab = (name: string) =>
    page.locator('.content .subtabs .subtab').filter({ hasText: new RegExp(`^${name}$`) }).first();
  for (const tabName of ['杂项', '角色', '异刃', '道具', '游戏标志', '地图', '佣兵团', 'Tiger! Tiger!', '事件', '原始数据']) {
    await topTab(tabName).click();
  }
  await topTab('角色').click();
  for (const subName of ['杂项', '技能', '角色战技', '武器', '未知']) {
    await subTab(subName).click();
  }
  await topTab('异刃').click();
  for (const subName of ['主要', '必杀技', '战技', '技能', 'Poppiswap 改造', '牵绊圆环', '资源数据', '其他', '未知']) {
    await subTab(subName).click();
  }
  await topTab('杂项').click();
  check('all tabs and sub-tabs render', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));

  // Misc edit
  const moneyInput = page.locator('label.field', { hasText: '金钱' }).locator('input').first();
  check('money field loaded', (await moneyInput.inputValue()) === '123456');
  await moneyInput.fill('999999');

  // Items tab
  await page.locator('nav.tabs > button.tab', { hasText: '道具' }).first().click();
  const firstRow = page.locator('table.data-table tbody tr').first();
  const nameInput = firstRow.locator('.name-cell input').first();
  const nameCell = await nameInput.inputValue();
  check('item name resolved from DB', nameCell.includes('铅质晶片'), nameCell);
  const qtyInput = firstRow.locator('td').nth(4).locator('input');
  check('item qty loaded', (await qtyInput.inputValue()) === '5');
  await qtyInput.fill('42');
  // Searchable item-name dropdown: open, filter, scroll and pick another item
  await nameInput.click();
  await nameInput.fill('晶片');
  const options = page.locator('.search-select-menu .search-select-option');
  const filteredCount = await options.count();
  check('item name dropdown filters by keyword', filteredCount > 5, `${filteredCount} matches`);
  const menu = page.locator('.search-select-menu');
  await menu.hover();
  await page.mouse.wheel(0, 500);
  check('item name dropdown stays open while scrolling', await menu.isVisible());
  await options.nth(1).click();
  check('item name dropdown selection updates ID', (await firstRow.locator('td').nth(0).locator('input').inputValue()) !== '1');
  check('item name dropdown closes after selection', !(await menu.isVisible()));
  await page.locator('.content .subtabs .subtab', { hasText: /^饰品$/ }).first().click();
  const accRows = await page.locator('.content table.data-table tbody tr').count();
  check('item tabs only show current item type', accRows === 0, `${accRows} rows in accessories tab`);
  await page.locator('.content .subtabs .subtab', { hasText: /^核心晶片$/ }).first().click();
  // Bulk-add all missing core chips with a custom quantity
  await page.locator('input[title="批量数量"]').fill('7');
  await page.getByRole('button', { name: '批量添加缺失道具' }).click();
  const allChipRows = await page.locator('.content table.data-table tbody tr').count();
  check('bulk add missing items fills the box', allChipRows === 60, `${allChipRows} rows after bulk add`);
  const noticeText = await page.locator('.tab-body .info').first().innerText();
  check('bulk add shows feedback notice', noticeText.includes('已批量添加 59 个缺失道具'), noticeText);
  // Set all item quantities to a custom value, then restore the edited row for the later persistence check
  await page.locator('input[title="统一数量"]').fill('500');
  await page.getByRole('button', { name: '全部设为该数量' }).click();
  const firstQtyAfterFill = await page.locator('.content table.data-table tbody tr').first().locator('td').nth(4).locator('input').inputValue();
  check('custom quantity applies to all items in current tab', firstQtyAfterFill === '500', firstQtyAfterFill);
  await page.locator('.content table.data-table tbody tr').first().locator('td').nth(4).locator('input').fill('42');

  // Blades tab
  await page.locator('nav.tabs > button.tab', { hasText: '异刃' }).first().click();
  const bladeSelect = page.locator('label.field', { hasText: '异刃' }).locator('select').first();
  const firstBladeText = await bladeSelect.locator('option').first().innerText();
  check('blade list shows edited blade name', firstBladeText.includes('焰') && firstBladeText.includes('史诗'), firstBladeText);
  const trustInput = page.locator('label.field', { hasText: '信赖度点数' }).locator('input');
  check('blade trust loaded', (await trustInput.inputValue()) === '1000');

  // Flags tab
  await page.locator('nav.tabs > button.tab', { hasText: '游戏标志' }).first().click();
  const firstFlag = page.locator('table.flags-table tbody tr').nth(1).locator('input[type=checkbox]');
  check('1-bit flag loaded', await firstFlag.isChecked());
  await firstFlag.uncheck();

  // Raw tab
  await page.locator('nav.tabs > button.tab', { hasText: '原始数据' }).first().click();
  check('hex viewer renders', (await page.locator('.hexdump').innerText()).includes('5b a1 03 00'));

  // Download edited save
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '存档另存为…' }).click();
  const download = await downloadPromise;
  const outPath = resolve(downloadDir, 'base-out.sav');
  await download.saveAs(outPath);
  check('download suggested filename', download.suggestedFilename() === 'bf2savefile.sav', download.suggestedFilename());
  const edited = XC2SaveSerialization.deserialize(new Uint8Array(readFileSync(outPath)));
  check('downloaded save keeps type', edited instanceof XC2Save && !(edited instanceof XC2Save150));
  check('edited money persisted', edited.money === 999999, String(edited.money));
  check('edited item qty persisted', edited.itemBox.coreChipBox[0].qty === 42, String(edited.itemBox.coreChipBox[0].qty));
  check('edited flag persisted', edited.flags.flags1Bit[1] === 0, String(edited.flags.flags1Bit[1]));
  check('untouched blade persisted', edited.blades[0].trustPoints === 1000);

  // Compressed output
  await page.getByLabel('压缩输出').check();
  const dl2Promise = page.waitForEvent('download');
  await page.getByRole('button', { name: '存档另存为…' }).click();
  const dl2 = await dl2Promise;
  const out2 = resolve(downloadDir, 'base-out-compressed.sav');
  await dl2.saveAs(out2);
  const compBytes = new Uint8Array(readFileSync(out2));
  check('compressed output has CMP header', XC2SaveSerialization.isCompressed(compBytes));
  const re = XC2SaveSerialization.deserialize(compBytes);
  check('compressed output reloads with edits', re.money === 999999 && re.itemBox.coreChipBox[0].qty === 42);

  // --- Compressed input ---
  await loadFixture('base-compressed.sav');
  const status2 = await page.locator('.statusbar').innerText();
  check('compressed input detected', status2.includes('本体 1.5.0 之前') && status2.includes('金钱 123456'));

  // --- 1.5.0+ save ---
  await loadFixture('base150.sav');
  const status150 = await page.locator('.statusbar').innerText();
  check('1.5.0+ save detected', status150.includes('本体 1.5.0+'));
  await page.locator('nav.tabs > button.tab', { hasText: '角色' }).first().click();
  await page.locator('.content .subtabs .subtab', { hasText: /^武器$/ }).first().click();
  check('1.5.0+ extension weapons section present', await page.getByText('1.5.0+ 武器（9）').isVisible());

  // --- Torna save ---
  await loadFixture('ira.sav');
  const statusIra = await page.locator('.statusbar').innerText();
  check('Torna save detected', statusIra.includes('伊拉'), statusIra.split('\n')[0]);
  await page.locator('nav.tabs > button.tab', { hasText: '角色' }).first().click();
  await page.locator('.content .subtabs .subtab', { hasText: /^武器$/ }).first().click();
  check('Torna weapon sections present', await page.getByText('后卫武器（37）').isVisible());
  check('Torna ext weapons section present', await page.getByText('伊拉扩展武器（9）').isVisible());
  const dl3Promise = page.waitForEvent('download');
  await page.getByRole('button', { name: '存档另存为…' }).click();
  const dl3 = await dl3Promise;
  check('Torna download filename', dl3.suggestedFilename() === 'irasavefile.sav', dl3.suggestedFilename());
  const iraOut = resolve(downloadDir, 'ira-out.sav');
  await dl3.saveAs(iraOut);
  const iraReloaded = XC2SaveSerialization.deserialize(new Uint8Array(readFileSync(iraOut))) as XC2SaveIra;
  check('Torna download reloads', iraReloaded instanceof XC2SaveIra);
  check('Torna data intact', iraReloaded.driversIra[0].weaponsRearGuard[0].weaponPoints === 777);

  // --- Bad file error ---
  const badPath = resolve(fixtures, 'bad.sav');
  const fs = await import('node:fs');
  fs.writeFileSync(badPath, new Uint8Array(64));
  await page.locator('input[type=file]').setInputFiles(badPath);
  await page.waitForSelector('.error-box');
  check('bad save shows error box', (await page.locator('.error-box').innerText()).includes('Magic 值不正确'));

  // --- Optional real save regression (set REAL_SAVE_DIR to a Checkpoint save folder) ---
  const realDir = process.env.REAL_SAVE_DIR;
  if (realDir) {
    for (const name of ['bf2savefile.sav', 'irasavefile.sav']) {
      const p = resolve(realDir, name);
      if (!existsSync(p)) continue;
      await page.locator('input[type=file]').setInputFiles(p);
      await page.waitForSelector('.statusbar');
      const st = await page.locator('.statusbar').innerText();
      check(`real save ${name} loads`, st.includes(name === 'irasavefile.sav' ? '伊拉' : '本体 1.5.0+'), st.split('\n')[0]);
      if (name === 'bf2savefile.sav') {
        const partySel = page.locator('fieldset.group', { hasText: '队伍成员' }).locator('select').first();
        const partyName = await partySel.locator('option:checked').innerText();
        check('party member shows driver name instead of ID', partyName.length > 0 && !/^\d+$/.test(partyName), partyName);
        await page.locator('nav.tabs > button.tab', { hasText: '角色' }).first().click();
        const eq1 = page.locator('label.field', { hasText: '装备异刃 1' }).locator('input').first();
        const eq1Val = await eq1.inputValue();
        check('driver equipped blade shows name with rarity suffix', eq1Val.includes('焰') && eq1Val.includes('史诗'), eq1Val);
        await eq1.click();
        await eq1.fill('八重');
        const eqOpts = page.locator('.search-select-menu .search-select-option');
        const eqCount = await eqOpts.count();
        check('equipped blade searchable dropdown filters by name', eqCount > 0 && (await eqOpts.first().innerText()).includes('八重切'), `${eqCount} matches`);
        await page.keyboard.press('Escape');
        // Driver Arts sub-tab must be filtered to the selected driver
        await page.locator('.content .subtabs .subtab', { hasText: /^角色战技$/ }).first().click();
        const artRows = await page.locator('.content table.data-table tbody tr').count();
        check('driver arts filtered to selected driver', artRows === 175, `${artRows} rows for Rex`);
        const artTableText = await page.locator('.content table.data-table').innerText();
        check('driver arts show Chinese names', artTableText.includes('利剑强击') && artTableText.includes('圣杯之剑'));
        const weaponFilter = page.locator('.content .toolbar label.field', { hasText: '武器类型筛选' }).locator('select');
        await weaponFilter.selectOption({ label: '圣杯之剑' });
        const filteredArtRows = await page.locator('.content table.data-table tbody tr').count();
        check('driver arts weapon-type filter works', filteredArtRows === 7, `${filteredArtRows} rows for Aegis Sword`);
        // Affinity chart should show node names and descriptions
        await page.locator('nav.tabs > button.tab', { hasText: '异刃' }).first().click();
        await page.locator('.content .subtabs .subtab', { hasText: /^牵绊圆环$/ }).first().click();
        const affinityText = await page.locator('.content').innerText();
        check(
          'affinity chart shows node names and descriptions',
          affinityText.includes('火焰新星') &&
            affinityText.includes('攻击野兽时 伤害输出提升60%') &&
            affinityText.includes('初始习得'),
          affinityText.slice(0, 120),
        );
      }
      const dlPromise = page.waitForEvent('download');
      await page.getByRole('button', { name: '存档另存为…' }).click();
      const dl = await dlPromise;
      const outPath = resolve(downloadDir, 'real-' + name);
      await dl.saveAs(outPath);
      const origRaw = new Uint8Array(readFileSync(p));
      const orig = XC2SaveSerialization.isCompressed(origRaw) ? XC2SaveSerialization.decompress(origRaw) : origRaw;
      const outFile = new Uint8Array(readFileSync(outPath));
      const outRaw = XC2SaveSerialization.isCompressed(outFile) ? XC2SaveSerialization.decompress(outFile) : outFile;
      const same = orig.length === outRaw.length && orig.every((b, i) => b === outRaw[i]);
      check(`real save ${name} downloads byte-identical`, same, `${outRaw.length} bytes`);
    }
  }

  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

  await browser.close();
} finally {
  server.kill('SIGTERM');
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length) {
  process.exitCode = 1;
}
