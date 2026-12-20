import { useMemo, useState } from 'react';
import { FlagData, XC2Data } from '@xc2/core';
import { Info } from '../fields';

const PAGE_SIZE = 200;

type Kind = '1bit' | '2bit' | '4bit' | '8bit' | '16bit' | '32bit';

const FLAG_KINDS: { kind: Kind; label: string; count: number; max: number }[] = [
  { kind: '1bit', label: '1 位标志', count: FlagData.FLAGS_1BIT_COUNT, max: 1 },
  { kind: '2bit', label: '2 位标志', count: FlagData.FLAGS_2BIT_COUNT, max: 3 },
  { kind: '4bit', label: '4 位标志', count: FlagData.FLAGS_4BIT_COUNT, max: 15 },
  { kind: '8bit', label: '8 位标志', count: FlagData.FLAGS_8BIT_COUNT, max: 255 },
  { kind: '16bit', label: '16 位标志', count: FlagData.FLAGS_16BIT_COUNT, max: 65535 },
  { kind: '32bit', label: '32 位标志', count: FlagData.FLAGS_32BIT_COUNT, max: 0xffffffff },
];

const FLAG_NAMES: Partial<Record<Kind, Map<number, string>>> = {
  '1bit': XC2Data.Flags1Bit(),
  '8bit': XC2Data.Flags8Bit(),
  '16bit': XC2Data.Flags16Bit(),
  '32bit': XC2Data.Flags32Bit(),
};

function getArray(flags: FlagData, kind: Kind): Uint8Array | Uint16Array | Uint32Array {
  switch (kind) {
    case '1bit':
      return flags.flags1Bit;
    case '2bit':
      return flags.flags2Bit;
    case '4bit':
      return flags.flags4Bit;
    case '8bit':
      return flags.flags8Bit;
    case '16bit':
      return flags.flags16Bit;
    case '32bit':
      return flags.flags32Bit;
  }
}

export function FlagsTab(props: { flags: FlagData; refresh: () => void }) {
  const { flags, refresh } = props;
  const [kind, setKind] = useState<Kind>('1bit');
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('');

  const meta = FLAG_KINDS.find((k) => k.kind === kind)!;
  const arr = getArray(flags, kind);
  const names = FLAG_NAMES[kind];

  const indices = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return null;
    const out: number[] = [];
    for (let i = 0; i < arr.length; i++) {
      const name = names?.get(i) ?? '';
      if (String(i + 1).includes(q) || name.toLowerCase().includes(q)) out.push(i);
    }
    return out;
  }, [filter, arr, names]);

  const total = indices ? indices.length : arr.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * PAGE_SIZE;
  const end = Math.min(total, start + PAGE_SIZE);
  const rows: number[] = [];
  for (let j = start; j < end; j++) rows.push(indices ? indices[j] : j);

  const setValue = (idx: number, value: number) => {
    const v = Math.max(0, Math.min(meta.max, Math.trunc(value)));
    (arr as { [n: number]: number })[idx] = v;
    refresh();
  };

  const switchKind = (k: Kind) => {
    setKind(k);
    setPage(0);
    setFilter('');
  };

  return (
    <div className="tab-body">
      <div className="subtabs">
        {FLAG_KINDS.map((k) => (
          <button
            key={k.kind}
            className={k.kind === kind ? 'subtab active' : 'subtab'}
            onClick={() => switchKind(k.kind)}
          >
            {k.label}
          </button>
        ))}
      </div>
      <div className="toolbar">
        <input
          type="search"
          placeholder="按索引或名称筛选…"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(0);
          }}
        />
      </div>
      <Info>
        {meta.label} — 共 {total} 条，每页 {PAGE_SIZE} 条。
      </Info>
      <div className="table-wrap">
        <table className="data-table flags-table">
          <thead>
            <tr>
              <th>#</th>
              <th>名称</th>
              <th>值</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((idx) => {
              const v = arr[idx];
              const name = names?.get(idx);
              return (
                <tr key={idx}>
                  <td className="mono">{idx + 1}</td>
                  <td>{name ? name : ''}</td>
                  <td>
                    {kind === '1bit' ? (
                      <input
                        type="checkbox"
                        checked={v === 1}
                        onChange={(e) => setValue(idx, e.target.checked ? 1 : 0)}
                      />
                    ) : (
                      <input
                        type="number"
                        min={0}
                        max={meta.max}
                        value={v}
                        onChange={(e) => setValue(idx, Number(e.target.value))}
                      />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="pager">
        <button disabled={safePage <= 0} onClick={() => setPage(safePage - 1)}>
          ◀ 上一页
        </button>
        <span>
          第 {safePage + 1} / {pageCount} 页
        </span>
        <button disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>
          下一页 ▶
        </button>
      </div>
    </div>
  );
}
