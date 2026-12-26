import { useState } from 'react';
import { XC2Data, getItem, getDataLang, Item, ItemBox, ItemCmpField, getItemComparer } from '@xc2/core';
import { SectionTitle, NumField, Info, SearchSelect } from '../fields';

const BOX_SOURCE: Record<string, () => { id: number; name: string }[]> = {
  coreChipBox: () => XC2Data.GetCoreChips(),
  accessoryBox: () => XC2Data.GetAccessories(),
  auxCoreBox: () => XC2Data.GetAuxCores(),
  cylinderBox: () => XC2Data.GetCylinders(),
  keyItemBox: () => XC2Data.GetKeyItems(),
  infoItemBox: () => XC2Data.GetInfoItems(),
  eventBox: () => [],
  collectibleBox: () => XC2Data.GetCollectibles(),
  treasureBox: () => XC2Data.GetTreasure(),
  unrefinedAuxCoreBox: () => XC2Data.GetUnrefinedAuxCores(),
  pouchItemBox: () => XC2Data.GetPouchItems(),
  coreCrystalBox: () => XC2Data.GetCoreCrystals(),
  boosterBox: () => XC2Data.GetBoosters(),
  poppiRoleCPUBox: () => XC2Data.GetPoppiRoleCPU(),
  poppiElementCoreBox: () => XC2Data.GetPoppiElementCores(),
  poppiSpecialsEnhancingRAMBox: () => XC2Data.GetPoppiSpecialsEnhancingRAM(),
  poppiArtsCardBox: () => XC2Data.GetPoppiArtsCards(),
  poppiSkillRAMBox: () => XC2Data.GetPoppiSkillRAM(),
};

const BOX_LABELS: Record<string, string> = {
  coreChipBox: '核心晶片',
  accessoryBox: '饰品',
  auxCoreBox: '辅助核心',
  cylinderBox: '气瓶',
  keyItemBox: '重要物品',
  infoItemBox: '情报物品',
  eventBox: '事件物品',
  collectibleBox: '采集品',
  treasureBox: '宝箱',
  unrefinedAuxCoreBox: '未精炼辅助核心',
  pouchItemBox: '收纳包道具',
  coreCrystalBox: '核心水晶',
  boosterBox: '增幅器',
  poppiRoleCPUBox: '花 角色 CPU',
  poppiElementCoreBox: '花 属性核心',
  poppiSpecialsEnhancingRAMBox: '花 必杀技强化 RAM',
  poppiArtsCardBox: '花 战技卡',
  poppiSkillRAMBox: '花 技能 RAM',
};
const boxLabel = (key: string, fallback: string) => BOX_LABELS[key] ?? fallback;

const BOX_ITEM_TYPE: Record<string, number | undefined> = {
  coreChipBox: 1,
  accessoryBox: 2,
  auxCoreBox: 3,
  cylinderBox: 5,
  keyItemBox: 6,
  infoItemBox: 14,
  eventBox: undefined,
  collectibleBox: 7,
  treasureBox: 8,
  unrefinedAuxCoreBox: 9,
  pouchItemBox: 10,
  coreCrystalBox: 11,
  boosterBox: 12,
  poppiRoleCPUBox: 16,
  poppiElementCoreBox: 17,
  poppiSpecialsEnhancingRAMBox: 18,
  poppiArtsCardBox: 19,
  poppiSkillRAMBox: 20,
};

const PAGE_SIZE = 100;

const ITEM_TYPES = XC2Data.ItemTypes();
let ITEM_NAME_CACHE = new Map<number, string>();
let ITEM_NAME_LANG = '';
function itemName(id: number): string {
  const lang = getDataLang();
  if (lang !== ITEM_NAME_LANG) {
    ITEM_NAME_CACHE = new Map();
    ITEM_NAME_LANG = lang;
  }
  let n = ITEM_NAME_CACHE.get(id);
  if (n === undefined) {
    const row = getItem(id);
    const cn = row?.[`Name_${lang}`];
    n = row ? String(cn && String(cn) !== '' ? cn : (row.Name_EN ?? '')) : '';
    ITEM_NAME_CACHE.set(id, n);
  }
  return n;
}

export function ItemsTab(props: { box: ItemBox; refresh: () => void }) {
  const { box, refresh } = props;
  const [boxKey, setBoxKey] = useState<string>('coreChipBox');
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<ItemCmpField | null>(null);
  const [sortDesc, setSortDesc] = useState(false);
  const [addId, setAddId] = useState(0);
  const [addQty, setAddQty] = useState(1);
  const [showEmpty, setShowEmpty] = useState(false);
  const [bulkQty, setBulkQty] = useState(1);
  const [fillQty, setFillQty] = useState(1023);
  const [notice, setNotice] = useState('');

  const layout = ItemBox.LAYOUT.find((l) => l.key === boxKey)!;
  const items = box.getBox(boxKey);
  const options = BOX_SOURCE[boxKey]();
  const optionMap = new Map(options.map((o) => [o.id, o.name]));
  const expectedType = BOX_ITEM_TYPE[boxKey];
  const usedCount = items.filter((it) => !it.isEmptyItem()).length;

  const boxName = (id: number) => optionMap.get(id) ?? itemName(id);
  const currentTypeItems = items
    .map((it, idx) => ({ it, idx }))
    .filter(({ it }) => {
      if (it.isEmptyItem()) return showEmpty;
      // Only show items belonging to this box's item type (by Type field or by the box's ID list)
      if (expectedType == null) return true;
      return it.type === expectedType || optionMap.has(it.id);
    });
  const filtered = search.trim()
    ? currentTypeItems.filter(({ it }) => {
        const q = search.trim().toLowerCase();
        return (
          String(it.id).includes(q) ||
          boxName(it.id).toLowerCase().includes(q) ||
          String(it.serial).includes(q)
        );
      })
    : currentTypeItems;

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const selectBox = (key: string) => {
    setBoxKey(key);
    setPage(0);
    setSearch('');
    setSortField(null);
    setNotice('');
  };

  const sortBy = (field: ItemCmpField) => {
    const desc = sortField === field ? !sortDesc : false;
    setSortField(field);
    setSortDesc(desc);
    const cmp = getItemComparer(field, desc);
    const arr = items.slice();
    arr.sort((a, b) =>
      field === ItemCmpField.NAME ? cmp(a, b, itemName(a.id), itemName(b.id)) : cmp(a, b),
    );
    arr.forEach((it, i) => (items[i] = it));
    refresh();
  };

  const setAllQty = () => {
    const qty = Math.max(0, Math.min(1023, Math.trunc(fillQty) || 0));
    for (const it of items) {
      if (it.isEmptyItem()) continue;
      if (expectedType == null || it.type === expectedType || optionMap.has(it.id)) it.qty = qty;
    }
    refresh();
  };

  const addNew = () => {
    const slot = items.findIndex((it) => it.isEmptyItem());
    if (slot < 0) {
      alert('此道具箱没有空槽位。');
      return;
    }
    const it = new Item();
    it.id = addId;
    it.qty = Math.max(0, Math.min(1023, addQty));
    it.type = expectedType ?? 1;
    it.serial = (Math.max(0, ...box.serials) + 1) & 0x3ffffff;
    items[slot] = it;
    box.serials[layoutIndex(boxKey)] = it.serial;
    refresh();
  };

  const addMissing = () => {
    const seen = new Set<number>();
    const uniqueOptions = options.filter((o) => {
      if (o.id === 0 || seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });
    const present = new Set(
      items
        .filter((it) => {
          if (it.isEmptyItem()) return false;
          if (expectedType == null) return true;
          return it.type === expectedType || optionMap.has(it.id);
        })
        .map((it) => it.id),
    );
    const missing = uniqueOptions.filter((o) => !present.has(o.id));
    if (missing.length === 0) {
      setNotice('当前类型道具已全部拥有，没有需要补充的道具。');
      return;
    }
    const qty = Math.max(0, Math.min(1023, Math.trunc(bulkQty) || 0));
    let nextSerial = Math.max(0, ...box.serials, ...items.filter((it) => !it.isEmptyItem()).map((it) => it.serial)) + 1;
    let added = 0;
    for (const opt of missing) {
      const slot = items.findIndex((it) => it.isEmptyItem());
      if (slot < 0) break;
      const it = new Item();
      it.id = opt.id;
      it.type = expectedType ?? 1;
      it.qty = qty;
      it.serial = nextSerial & 0x3ffffff;
      nextSerial++;
      items[slot] = it;
      box.serials[layoutIndex(boxKey)] = it.serial;
      added++;
    }
    refresh();
    setNotice(
      added < missing.length
        ? `空槽位不足，已添加 ${added} / ${missing.length} 个缺失道具（数量 ${qty}）。`
        : `已批量添加 ${added} 个缺失道具（数量 ${qty}）。`,
    );
  };

  const sortArrow = (f: ItemCmpField) => (sortField === f ? (sortDesc ? ' ▼' : ' ▲') : '');

  return (
    <div className="tab-body">
      <div className="subtabs">
        {ItemBox.LAYOUT.map((l) => (
          <button
            key={l.key}
            className={l.key === boxKey ? 'subtab active' : 'subtab'}
            onClick={() => selectBox(l.key)}
          >
            {boxLabel(l.key, l.label)}
          </button>
        ))}
        <button className={boxKey === '__serials' ? 'subtab active' : 'subtab'} onClick={() => selectBox('__serials')}>
          序列号
        </button>
      </div>

      {boxKey === '__serials' ? (
        <div>
          <SectionTitle>道具序列号</SectionTitle>
          <div className="row">
            {box.serials.map((v, i) => (
              <NumField key={i} label={`序列号 ${i + 1}`} value={v} onChange={(x) => ((box.serials[i] = x), refresh())} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="toolbar">
            <input
              type="search"
              placeholder="搜索 ID / 名称 / 序列号…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
            <label className="check inline">
              <input
                type="checkbox"
                checked={showEmpty}
                onChange={(e) => {
                  setShowEmpty(e.target.checked);
                  setPage(0);
                }}
              />
              <span>显示空槽位</span>
            </label>
            <span className="spacer" />
            <div className="toolbar-select">
              <SearchSelect
                value={addId}
                options={options.length ? options : [{ id: 0, name: '（无）' }]}
                onChange={setAddId}
                placeholder="搜索道具名称…"
              />
            </div>
            <input
              type="number"
              className="qty-input"
              min={0}
              max={1023}
              value={addQty}
              onChange={(e) => setAddQty(Math.max(0, Math.min(1023, Number(e.target.value) || 0)))}
              title="数量"
            />
            <button onClick={addNew}>添加道具</button>
            <label className="bulk-add">
              <span>统一数量</span>
              <input
                type="number"
                className="qty-input"
                min={0}
                max={1023}
                value={fillQty}
                title="统一数量"
                onChange={(e) => setFillQty(Math.max(0, Math.min(1023, Number(e.target.value) || 0)))}
              />
            </label>
            <button onClick={setAllQty} title="将当前类型所有道具的数量设置为统一数量（默认 1023）">
              全部设为该数量
            </button>
            <label className="bulk-add">
              <span>批量数量</span>
              <input
                type="number"
                className="qty-input"
                min={0}
                max={1023}
                value={bulkQty}
                title="批量数量"
                onChange={(e) => setBulkQty(Math.max(0, Math.min(1023, Number(e.target.value) || 0)))}
              />
            </label>
            <button onClick={addMissing} title="添加当前类型中尚未拥有的全部道具">
              批量添加缺失道具
            </button>
          </div>
          {notice && <Info>{notice}</Info>}
          <Info>
            {boxLabel(layout.key, layout.label)}：当前类型道具 {usedCount} 个 / 共 {items.length} 个槽位
            {showEmpty ? '（已显示空槽位）' : '（仅显示当前类型道具，隐藏空槽位）'}。点击列标题排序；空槽位始终排在最后。
          </Info>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th onClick={() => sortBy(ItemCmpField.ID)}>ID{sortArrow(ItemCmpField.ID)}</th>
                  <th onClick={() => sortBy(ItemCmpField.NAME)}>名称{sortArrow(ItemCmpField.NAME)}</th>
                  <th>类型</th>
                  <th>类型名</th>
                  <th onClick={() => sortBy(ItemCmpField.QTY)}>数量{sortArrow(ItemCmpField.QTY)}</th>
                  <th onClick={() => sortBy(ItemCmpField.EQUIPPED)}>已装备{sortArrow(ItemCmpField.EQUIPPED)}</th>
                  <th onClick={() => sortBy(ItemCmpField.TIME)}>获得时间（时:分:秒）{sortArrow(ItemCmpField.TIME)}</th>
                  <th onClick={() => sortBy(ItemCmpField.SERIAL)}>序列号{sortArrow(ItemCmpField.SERIAL)}</th>
                  <th>未知1</th>
                  <th>未知2</th>
                  <th>未知3</th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map(({ it, idx }) => (
                  <ItemRow
                    key={idx}
                    item={it}
                    options={options}
                    optionMap={optionMap}
                    expectedType={expectedType}
                    fallbackName={itemName}
                    onChange={refresh}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <button disabled={safePage <= 0} onClick={() => setPage(safePage - 1)}>
              ◀ 上一页
            </button>
            <span>
              第 {safePage + 1} / {pageCount} 页（共 {filtered.length} 行）
            </span>
            <button disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>
              下一页 ▶
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function layoutIndex(boxKey: string): number {
  return ItemBox.LAYOUT.findIndex((l) => l.key === boxKey);
}

function ItemRow(props: {
  item: Item;
  options: { id: number; name: string }[];
  optionMap: Map<number, string>;
  expectedType: number | undefined;
  fallbackName: (id: number) => string;
  onChange: () => void;
}) {
  const { item: it, options, optionMap, expectedType, fallbackName, onChange } = props;
  const empty = it.isEmptyItem();
  const typeName = ITEM_TYPES.find((t) => t.id === it.type)?.name ?? '';
  const name = it.id === 0 ? optionMap.get(0) || fallbackName(0) || '（无）' : optionMap.get(it.id) ?? `（${fallbackName(it.id) || '未知'}）`;
  const set = (fn: () => void) => {
    fn();
    onChange();
  };
  return (
    <tr className={empty ? 'empty-row' : ''}>
      <td>
        <input
          type="number"
          min={0}
          max={8191}
          value={it.id}
          onChange={(e) => set(() => (it.id = clamp(Number(e.target.value), 0, 8191)))}
        />
      </td>
      <td className="name-cell" title={`${name} (ID ${it.id})`}>
        <SearchSelect
          value={it.id}
          options={options.length ? options : [{ id: 0, name: '（无）' }]}
          onChange={(id) =>
            set(() => {
              it.id = id;
              if (id !== 0 && expectedType != null) it.type = expectedType;
            })
          }
          placeholder="搜索道具名称…"
        />
      </td>
      <td>
        <input
          type="number"
          min={0}
          max={63}
          value={it.type}
          onChange={(e) => set(() => (it.type = clamp(Number(e.target.value), 0, 63)))}
        />
      </td>
      <td className="type-cell">{typeName}</td>
      <td>
        <input
          type="number"
          min={0}
          max={1023}
          value={it.qty}
          onChange={(e) => set(() => (it.qty = clamp(Number(e.target.value), 0, 1023)))}
        />
      </td>
      <td>
        <input type="checkbox" checked={it.equipped} onChange={(e) => set(() => (it.equipped = e.target.checked))} />
      </td>
      <td className="time-cell">
        <input
          type="number"
          min={0}
          max={0xfffff}
          value={it.time.hours}
          title="时"
          onChange={(e) => set(() => (it.time.hours = clamp(Number(e.target.value), 0, 0xfffff)))}
        />
        :
        <input
          type="number"
          min={0}
          max={63}
          value={it.time.minutes}
          title="分"
          onChange={(e) => set(() => (it.time.minutes = clamp(Number(e.target.value), 0, 63)))}
        />
        :
        <input
          type="number"
          min={0}
          max={63}
          value={it.time.seconds}
          title="秒"
          onChange={(e) => set(() => (it.time.seconds = clamp(Number(e.target.value), 0, 63)))}
        />
      </td>
      <td>
        <input
          type="number"
          min={0}
          max={0x3ffffff}
          value={it.serial}
          onChange={(e) => set(() => (it.serial = clamp(Number(e.target.value), 0, 0x3ffffff)))}
        />
      </td>
      <td>
        <input type="checkbox" checked={it.unk1} onChange={(e) => set(() => (it.unk1 = e.target.checked))} />
      </td>
      <td>
        <input type="checkbox" checked={it.unk2} onChange={(e) => set(() => (it.unk2 = e.target.checked))} />
      </td>
      <td>
        <input
          type="number"
          min={0}
          max={63}
          value={it.unk3}
          onChange={(e) => set(() => (it.unk3 = clamp(Number(e.target.value), 0, 63)))}
        />
      </td>
    </tr>
  );
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, Math.trunc(v)));
}
