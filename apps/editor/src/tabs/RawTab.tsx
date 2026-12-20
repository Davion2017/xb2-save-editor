import { useState } from 'react';
import { XC2Save, XC2Save150, XC2SaveIra } from '@xc2/core';
import { Info } from '../fields';

const ROWS_PER_PAGE = 16; // 16 bytes per row
const PAGE_SIZE = 512; // bytes per page

export function RawTab(props: { save: XC2Save }) {
  const raw = props.save.toRawData();
  const [offset, setOffset] = useState(0);
  const pageStart = Math.floor(offset / PAGE_SIZE) * PAGE_SIZE;
  const pageEnd = Math.min(raw.length, pageStart + PAGE_SIZE);
  const rows: number[] = [];
  for (let o = pageStart; o < pageEnd; o += ROWS_PER_PAGE) rows.push(o);
  const pages = Math.ceil(raw.length / PAGE_SIZE);

  const save = props.save;
  const is150 = save instanceof XC2Save150;
  const isIra = save instanceof XC2SaveIra;

  return (
    <div className="tab-body">
      <Info>
        当前存档的原始序列化视图（{raw.length} 字节 = 0x{raw.length.toString(16).toUpperCase()}）。请在其他标签页中修改数据，此视图会实时更新。存档类型：{' '}{isIra ? 'XC2SaveIra' : is150 ? 'XC2Save150' : 'XC2Save'}。
      </Info>
      <div className="toolbar">
        <label className="field">
          <span>跳转到偏移（十六进制）</span>
          <input
            type="text"
            defaultValue="0"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const v = parseInt((e.target as HTMLInputElement).value.replace(/^0x/i, ''), 16);
                if (Number.isFinite(v)) setOffset(Math.max(0, Math.min(raw.length - 1, v)));
              }
            }}
          />
        </label>
        <span className="mono">
          第 {Math.floor(pageStart / PAGE_SIZE) + 1} / {pages} 页 — 0x{pageStart.toString(16).toUpperCase()} .. 0x{(pageEnd - 1).toString(16).toUpperCase()}
        </span>
        <button disabled={pageStart <= 0} onClick={() => setOffset(pageStart - PAGE_SIZE)}>
          ◀ 上一页
        </button>
        <button disabled={pageEnd >= raw.length} onClick={() => setOffset(pageEnd)}>
          下一页 ▶
        </button>
      </div>
      <div className="hexdump mono">
        {rows.map((o) => {
          const end = Math.min(o + ROWS_PER_PAGE, pageEnd);
          const bytes = Array.from(raw.subarray(o, end));
          const hex = bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ').padEnd(47, ' ');
          const ascii = bytes.map((b) => (b >= 0x20 && b < 0x7f ? String.fromCharCode(b) : '.')).join('');
          return (
            <div key={o}>
              <span className="hex-offset">{o.toString(16).padStart(8, '0')}</span> {hex}  {ascii}
            </div>
          );
        })}
      </div>
      <Info>
        压缩存档会在加载时自动解压，默认以未压缩格式保存（与原版编辑器一致）。如需写出压缩存档，请勾选顶部的“压缩输出”。
      </Info>
    </div>
  );
}
