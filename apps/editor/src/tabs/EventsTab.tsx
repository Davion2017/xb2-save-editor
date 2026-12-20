import { useState } from 'react';
import { XC2Save, Event, XC2Data } from '@xc2/core';
import { Group, NumField, ByteArrayField, SectionTitle, Info } from '../fields';

const BLADE_RARE = XC2Data.BladeRareNames();
const BLADE_COMMON = XC2Data.BladeCommonNames();

export function EventsTab(props: { save: XC2Save; refresh: () => void }) {
  const { save, refresh } = props;
  const events: Event[] = save.events;
  const [index, setIndex] = useState(0);
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(0);
  const e = events[index];
  const pageSize = 50;
  const filtered = events
    .map((ev, i) => ({ ev, i }))
    .filter(({ ev, i }) => {
      const q = filter.trim().toLowerCase();
      if (!q) return true;
      return String(i + 1).includes(q) || String(ev.eventID).includes(q) || String(ev.playBladeID).includes(q);
    });
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div className="tab-body">
      <div className="toolbar">
        <input
          type="search"
          placeholder="按索引 / 事件 ID / 异刃 ID 筛选…"
          value={filter}
          onChange={(ev) => {
            setFilter(ev.target.value);
            setPage(0);
          }}
        />
        <span className="spacer" />
        <span className="mono">
          事件 #{index} / {events.length - 1}
        </span>
      </div>
      <div className="split">
        <div className="list-pane">
          <table className="data-table compact">
            <thead>
              <tr>
                <th>#</th>
                <th>事件 ID</th>
                <th>异刃</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ ev, i }) => (
                <tr key={i} className={i === index ? 'selected' : ''} onClick={() => setIndex(i)}>
                  <td className="mono">{i}</td>
                  <td className="mono">{ev.eventID}</td>
                  <td className="mono">{ev.playBladeID}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="pager">
            <button disabled={safePage <= 0} onClick={() => setPage(safePage - 1)}>
              ◀
            </button>
            <span>
              {safePage + 1}/{pageCount}
            </span>
            <button disabled={safePage >= pageCount - 1} onClick={() => setPage(safePage + 1)}>
              ▶
            </button>
          </div>
        </div>
        <div className="detail-pane">
          <SectionTitle>事件 {index}</SectionTitle>
          <Info>存档头中的事件数量：{save.eventsCount}</Info>
          <div className="row">
            <NumField label="事件 ID" value={e.eventID} max={0xffff} onChange={(v) => ((e.eventID = v), refresh())} />
            <NumField label="创建者" value={e.creator} max={0xffff} onChange={(v) => ((e.creator = v), refresh())} />
            <NumField label="出场异刃 ID" value={e.playBladeID} max={0xffff} onChange={(v) => ((e.playBladeID = v), refresh())} />
            <NumField label="语音 ID" value={e.voiceID} max={0xffff} onChange={(v) => ((e.voiceID = v), refresh())} />
            <NumField label="属性" value={e.attribute} max={0xffff} onChange={(v) => ((e.attribute = v), refresh())} />
            <NumField label="额外部件" value={e.extraParts} max={0xffff} onChange={(v) => ((e.extraParts = v), refresh())} />
          </div>
          <div className="row">
            <Group title="武器">
              {e.weapons.map((w, i) => (
                <NumField key={i} label={`W${i + 1}`} value={w} max={0xffff} onChange={(v) => ((e.weapons[i] = v), refresh())} />
              ))}
            </Group>
            <Group title="异刃 ID">
              {e.bladeIDs.map((b, i) => (
                <NumField
                  key={i}
                  label={`B${i + 1}`}
                  value={b}
                  max={0xffff}
                  hint={BLADE_RARE.find((x) => x.id === b)?.name ?? BLADE_COMMON.find((x) => x.id === b)?.name}
                  onChange={(v) => ((e.bladeIDs[i] = v), refresh())}
                />
              ))}
            </Group>
          </div>
          <div className="row">
            <Group title="时间">
              <NumField label="天" value={e.time.days} max={0x7fff} onChange={(v) => ((e.time.days = v), refresh())} />
              <NumField label="时" value={e.time.hours} max={31} onChange={(v) => ((e.time.hours = v), refresh())} />
              <NumField label="分" value={e.time.minutes} max={63} onChange={(v) => ((e.time.minutes = v), refresh())} />
              <NumField label="秒" value={e.time.seconds} max={63} onChange={(v) => ((e.time.seconds = v), refresh())} />
            </Group>
            <NumField label="地图天气 ID" value={e.currentMapWeatherID} max={0xffff} onChange={(v) => ((e.currentMapWeatherID = v), refresh())} />
            <NumField label="天气类型" value={e.currentWeatherType} max={0xffff} onChange={(v) => ((e.currentWeatherType = v), refresh())} />
          </div>
          <div className="row">
            <ByteArrayField label="未知 0x0C" value={e.unk0x0C} onChange={(v) => ((e.unk0x0C = v), refresh())} />
            <ByteArrayField label="未知 0x22" value={e.unk0x22} onChange={(v) => ((e.unk0x22 = v), refresh())} />
            <ByteArrayField label="未知 0x42" value={e.unk0x42} onChange={(v) => ((e.unk0x42 = v), refresh())} />
            <ByteArrayField label="未知 0x54" value={e.unk0x54} onChange={(v) => ((e.unk0x54 = v), refresh())} />
          </div>
        </div>
      </div>
    </div>
  );
}
