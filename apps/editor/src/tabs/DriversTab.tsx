import { useEffect, useMemo, useState } from 'react';
import {
  XC2Save,
  XC2Save150,
  XC2SaveIra,
  XC2Data,
  Driver,
  DriverIra,
  ItemHandle32,
  ElapseTime,
} from '@xc2/core';
import { Group, NumField, FloatField, Check, SelectField, SearchSelect, ByteArrayField, SectionTitle, Info } from '../fields';
import { bladeLabel } from './BladesTab';

const DRIVERS = XC2Data.Drivers();
const SET_BLADE_STATUS = XC2Data.DriverBladeSetStatus();
const ITEMS = XC2Data.Items();
const ACCESSORIES = XC2Data.GetAccessories();
const ITEM_TYPES = XC2Data.ItemTypes();
const DRIVER_ARTS = XC2Data.DriverArts(63);
const DRIVER_ART_ENTRIES = XC2Data.DriverArtEntries();
const DRIVER_ARTS_BASE = XC2Data.DriverArts(3);
const DRIVER_ARTS_IRADLC = XC2Data.DriverArts(7);
const DRIVER_SKILLS = XC2Data.DriverSkills();
const WEAPON_TYPES = XC2Data.WeaponTypes(15);
const WEAPON_TYPES_BASE = XC2Data.WeaponTypes(1);
const WEAPON_TYPES_IRA = XC2Data.WeaponTypes(13);

export function DriversTab(props: { save: XC2Save; refresh: () => void }) {
  const { save, refresh } = props;
  const is150 = save instanceof XC2Save150;
  const isIra = save instanceof XC2SaveIra;
  const drivers: Driver[] = isIra ? (save as XC2SaveIra).driversIra : save.drivers;
  const [index, setIndex] = useState(0);
  const [sub, setSub] = useState<'misc' | 'skills' | 'arts' | 'weapons' | 'unknown'>('misc');
  const d = drivers[index];
  const baseDriver = save.drivers[index];
  const ext = is150 ? (save as XC2Save150).driver150Exts[index] : null;
  const iraExt = isIra ? (save as XC2SaveIra).driverIraExts[index] : null;

  const driverName = (id: number) => DRIVERS.find((x) => x.id === id)?.name ?? `INVALID ID (${id})`;
  const equippedBladeOptions = (() => {
    const list: { id: number; name: string }[] = save.blades
      .filter((b) => b.id !== 0 && b.isEnabled)
      .map((b) => ({ id: b.id, name: bladeLabel(b) }));
    for (const id of d.equippedBlades) {
      if (id !== 0 && !list.some((o) => o.id === id)) {
        const b = save.blades.find((x) => x.id === id);
        list.push({ id, name: b ? bladeLabel(b) : `未知异刃 ${id}` });
      }
    }
    return [{ id: 0, name: '（无）' }, ...list];
  })();
  const artOptions = isIra ? DRIVER_ARTS_IRADLC : DRIVER_ARTS;
  const weaponTypeOptions = isIra ? WEAPON_TYPES_IRA : is150 ? WEAPON_TYPES : WEAPON_TYPES_BASE;

  return (
    <div className="tab-body">
      <div className="toolbar">
        <label className="field">
          <span>角色</span>
          <select value={index} onChange={(e) => setIndex(Number(e.target.value))}>
            {drivers.map((dr, i) => (
              <option key={i} value={i}>
                #{i}: {driverName(dr.id)} {dr.isInParty ? '★' : ''}
              </option>
            ))}
          </select>
        </label>
        <div className="subtabs inline">
          {(
            [
              ['misc', '杂项'],
              ['skills', '技能'],
              ['arts', '角色战技'],
              ['weapons', '武器'],
              ['unknown', '未知'],
            ] as const
          ).map(([k, label]) => (
            <button key={k} className={sub === k ? 'subtab active' : 'subtab'} onClick={() => setSub(k)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {sub === 'misc' && (
        <>
          <SectionTitle>基本信息</SectionTitle>
          <div className="row">
            <SelectField label="角色 ID" value={d.id} options={DRIVERS} onChange={(v) => ((d.id = v), refresh())} />
            <SelectField
              label="异刃配置状态"
              value={d.setBlade}
              options={SET_BLADE_STATUS.map((s) => ({ id: s.id, name: s.desc }))}
              onChange={(v) => ((d.setBlade = v), refresh())}
            />
            <Check label="在队伍中" value={d.isInParty} onChange={(v) => ((d.isInParty = v), refresh())} />
            {d.equippedBlades.map((bladeId, i) => (
              <label key={i} className="field wide">
                <span>{`装备异刃 ${i + 1}`}</span>
                <SearchSelect
                  value={bladeId}
                  options={equippedBladeOptions}
                  onChange={(v) => ((d.equippedBlades[i] = v), refresh())}
                  placeholder="搜索异刃名称…"
                />
              </label>
            ))}
          </div>
          <SectionTitle>能力值</SectionTitle>
          <div className="row">
            <NumField label="等级" value={d.level} max={0xffff} onChange={(v) => ((d.level = v), refresh())} />
            <NumField label="最大 HP" value={d.hp} max={0xffff} onChange={(v) => ((d.hp = v), refresh())} />
            <NumField label="力量" value={d.strength} max={0xffff} onChange={(v) => ((d.strength = v), refresh())} />
            <NumField label="以太" value={d.ether} max={0xffff} onChange={(v) => ((d.ether = v), refresh())} />
            <NumField label="灵巧" value={d.dexterity} max={0xffff} onChange={(v) => ((d.dexterity = v), refresh())} />
            <NumField label="敏捷" value={d.agility} max={0xffff} onChange={(v) => ((d.agility = v), refresh())} />
            <NumField label="幸运" value={d.luck} max={0xffff} onChange={(v) => ((d.luck = v), refresh())} />
            <NumField label="物理防御" value={d.physDef} max={0xffff} onChange={(v) => ((d.physDef = v), refresh())} />
            <NumField label="以太防御" value={d.etherDef} max={0xffff} onChange={(v) => ((d.etherDef = v), refresh())} />
            <NumField label="暴击率" value={d.criticalRate} max={255} onChange={(v) => ((d.criticalRate = v), refresh())} />
            <NumField label="格挡率" value={d.guardRate} max={255} onChange={(v) => ((d.guardRate = v), refresh())} />
          </div>
          <SectionTitle>成长</SectionTitle>
          <div className="row">
            <NumField label="奖励经验" value={d.bonusExp} onChange={(v) => ((d.bonusExp = v), refresh())} />
            <NumField label="战斗经验" value={d.battleExp} onChange={(v) => ((d.battleExp = v), refresh())} />
            <NumField label="技能点" value={d.currentSkillPoints} onChange={(v) => ((d.currentSkillPoints = v), refresh())} />
            <NumField label="总技能点" value={d.totalSkillPoints} onChange={(v) => ((d.totalSkillPoints = v), refresh())} />
          </div>
          <SectionTitle>想法</SectionTitle>
          <div className="row">
            <NumField label="勇气点数" value={d.braveryPoints} onChange={(v) => ((d.braveryPoints = v), refresh())} />
            <NumField label="勇气等级" value={d.braveryLevel} onChange={(v) => ((d.braveryLevel = v), refresh())} />
            <NumField label="诚实点数" value={d.truthPoints} onChange={(v) => ((d.truthPoints = v), refresh())} />
            <NumField label="诚实等级" value={d.truthLevel} onChange={(v) => ((d.truthLevel = v), refresh())} />
            <NumField label="同情点数" value={d.compassionPoints} onChange={(v) => ((d.compassionPoints = v), refresh())} />
            <NumField label="同情等级" value={d.compassionLevel} onChange={(v) => ((d.compassionLevel = v), refresh())} />
            <NumField label="正义点数" value={d.justicePoints} onChange={(v) => ((d.justicePoints = v), refresh())} />
            <NumField label="正义等级" value={d.justiceLevel} onChange={(v) => ((d.justiceLevel = v), refresh())} />
          </div>
          <SectionTitle>饰品与收纳包</SectionTitle>
          <div className="row">
            <SelectField label="饰品 1" value={d.accessoryId0} options={ACCESSORIES} onChange={(v) => ((d.accessoryId0 = v), refresh())} wide />
            <NumField label="饰品 1 类型" value={d.accessoryHandle0.type} max={63} onChange={(v) => ((d.accessoryHandle0.type = v), refresh())} />
            <NumField label="饰品 1 序列号" value={d.accessoryHandle0.serial} max={0x3ffffff} onChange={(v) => ((d.accessoryHandle0.serial = v), refresh())} />
            <SelectField label="饰品 2" value={d.accessoryId1} options={ACCESSORIES} onChange={(v) => ((d.accessoryId1 = v), refresh())} wide />
            <NumField label="饰品 2 类型" value={d.accessoryHandle1.type} max={63} onChange={(v) => ((d.accessoryHandle1.type = v), refresh())} />
            <NumField label="饰品 2 序列号" value={d.accessoryHandle1.serial} max={0x3ffffff} onChange={(v) => ((d.accessoryHandle1.serial = v), refresh())} />
            <SelectField label="饰品 3" value={d.accessoryId2} options={ACCESSORIES} onChange={(v) => ((d.accessoryId2 = v), refresh())} wide />
            <NumField label="饰品 3 类型" value={d.accessoryHandle2.type} max={63} onChange={(v) => ((d.accessoryHandle2.type = v), refresh())} />
            <NumField label="饰品 3 序列号" value={d.accessoryHandle2.serial} max={0x3ffffff} onChange={(v) => ((d.accessoryHandle2.serial = v), refresh())} />
          </div>
          <div className="row">
            {d.pouchInfo.map((p, i) => (
              <Group key={i} title={`收纳包 ${i + 1}`}>
                <FloatField label="时间" value={p.time} onChange={(v) => ((p.time = v), refresh())} />
                <SelectField label="道具" value={p.itemId} options={ITEMS} onChange={(v) => ((p.itemId = v), refresh())} wide />
                <Check label="启用" value={p.isEnabled} onChange={(v) => ((p.isEnabled = v), refresh())} />
              </Group>
            ))}
          </div>
        </>
      )}

      {sub === 'skills' && (
        <div className="row">
          <Group title="可见技能（第一组）">
            {d.overtSkills.map((sk, i) => (
              <div className="skill-row" key={i}>
                {sk.ids.map((id, j) => (
                  <SelectField
                    key={j}
                    label={`技能 ${i + 1}.${j + 1}`}
                    value={id}
                    options={DRIVER_SKILLS}
                    onChange={(v) => ((sk.ids[j] = v), refresh())}
                    wide
                  />
                ))}
                <NumField label="列" value={sk.columnNo} max={0xffff} onChange={(v) => ((sk.columnNo = v), refresh())} />
                <NumField label="等级" value={sk.level} max={0xffff} onChange={(v) => ((sk.level = v), refresh())} />
              </div>
            ))}
          </Group>
          <Group title="隐藏技能（第二组）">
            {d.hiddenSkills.map((sk, i) => (
              <div className="skill-row" key={i}>
                {sk.ids.map((id, j) => (
                  <SelectField
                    key={j}
                    label={`技能 ${i + 1}.${j + 1}`}
                    value={id}
                    options={DRIVER_SKILLS}
                    onChange={(v) => ((sk.ids[j] = v), refresh())}
                    wide
                  />
                ))}
                <NumField label="列" value={sk.columnNo} max={0xffff} onChange={(v) => ((sk.columnNo = v), refresh())} />
                <NumField label="等级" value={sk.level} max={0xffff} onChange={(v) => ((sk.level = v), refresh())} />
              </div>
            ))}
          </Group>
        </div>
      )}

      {sub === 'arts' && (
        <DriverArtsEditor
          key={`${index}-${d.id}`}
          levels={d.driverArtLevels}
          driverId={d.id}
          driverName={driverName(d.id)}
          entries={DRIVER_ART_ENTRIES}
          extLevels={ext ? ext.driverArtLevels150 : iraExt ? iraExt.driverArtLevelsIra : null}
          refresh={refresh}
        />
      )}

      {sub === 'weapons' && (
        <>
          <WeaponList
            title="武器（基础 27）"
            weapons={d.weapons.slice(0, Driver.WEAPONS_COUNT)}
            options={weaponTypeOptions}
            artOptions={artOptions}
            refresh={refresh}
          />
          {ext && (
            <WeaponList
              title="1.5.0+ 武器（9）"
              weapons={ext.weapons150}
              options={WEAPON_TYPES}
              artOptions={artOptions}
              refresh={refresh}
            />
          )}
          {d instanceof DriverIra && (
            <>
              <SectionTitle>伊拉角色数据</SectionTitle>
              <div className="row">
                <SelectField
                  label="武器饰品"
                  value={d.accessoryWeaponID}
                  options={ACCESSORIES}
                  onChange={(v) => ((d.accessoryWeaponID = v), refresh())}
                  wide
                />
                <NumField label="武器饰品类型" value={d.accessoryWeaponHandle.type} max={63} onChange={(v) => ((d.accessoryWeaponHandle.type = v), refresh())} />
                <NumField label="武器饰品序列号" value={d.accessoryWeaponHandle.serial} max={0x3ffffff} onChange={(v) => ((d.accessoryWeaponHandle.serial = v), refresh())} />
              </div>
              <WeaponList
                title="后卫武器（37）"
                weapons={d.weaponsRearGuard}
                options={WEAPON_TYPES_IRA}
                artOptions={DRIVER_ARTS_IRADLC}
                refresh={refresh}
              />
              <WeaponList
                title="切换天赋武器（37）"
                weapons={d.weaponsSwitchTalent}
                options={WEAPON_TYPES_IRA}
                artOptions={DRIVER_ARTS_IRADLC}
                refresh={refresh}
              />
            </>
          )}
          {iraExt && (
            <WeaponList
              title="伊拉扩展武器（9）"
              weapons={iraExt.weaponsIra}
              options={WEAPON_TYPES_IRA}
              artOptions={DRIVER_ARTS_IRADLC}
              refresh={refresh}
            />
          )}
        </>
      )}

      {sub === 'unknown' && (
        <>
          <SectionTitle>未知原始字段</SectionTitle>
          <div className="row">
            <ByteArrayField label="未知 0x002C" value={d.unk0x002C} onChange={(v) => ((d.unk0x002C = v), refresh())} />
            <ByteArrayField label="未知 0x00A8" value={d.unk0x00A8} onChange={(v) => ((d.unk0x00A8 = v), refresh())} />
            <ByteArrayField label="未知 0x02DC" value={d.unk0x02DC} onChange={(v) => ((d.unk0x02DC = v), refresh())} />
            <ByteArrayField label="未知 0x02EA" value={d.unk0x02EA} onChange={(v) => ((d.unk0x02EA = v), refresh())} />
            <ByteArrayField label="未知 0x0570" value={d.unk0x0570} onChange={(v) => ((d.unk0x0570 = v), refresh())} />
            <ByteArrayField label="未知 0x057A" value={d.unk0x057A} onChange={(v) => ((d.unk0x057A = v), refresh())} />
            <ByteArrayField label="未知 0x0582" value={d.unk0x0582} onChange={(v) => ((d.unk0x0582 = v), refresh())} />
            <ByteArrayField label="未知 0x059C" value={d.unk0x059C} onChange={(v) => ((d.unk0x059C = v), refresh())} />
            {ext && (
              <ByteArrayField label="未知 0x00B4 (1.5.0+)" value={ext.unk0x00B4} onChange={(v) => ((ext.unk0x00B4 = v), refresh())} />
            )}
            {ext && (
              <ByteArrayField label="未知 0x0247 (1.5.0+)" value={ext.unk0x0247} onChange={(v) => ((ext.unk0x0247 = v), refresh())} />
            )}
            {d instanceof DriverIra && (
              <>
                <ByteArrayField label="未知 0x05A6" value={d.unk0x05A6} onChange={(v) => ((d.unk0x05A6 = v), refresh())} />
                <ByteArrayField label="未知 0x0894" value={d.unk0x0894} onChange={(v) => ((d.unk0x0894 = v), refresh())} />
                <ByteArrayField label="未知 0x0C90" value={d.unk0x0C90} onChange={(v) => ((d.unk0x0C90 = v), refresh())} />
              </>
            )}
            {iraExt && (
              <>
                <ByteArrayField label="未知 0x0000 (Torna ext)" value={iraExt.unk0x0000} onChange={(v) => ((iraExt.unk0x0000 = v), refresh())} />
                <ByteArrayField label="未知 0x00B8 (Torna ext)" value={iraExt.unk0x00B8} onChange={(v) => ((iraExt.unk0x00B8 = v), refresh())} />
                <ByteArrayField label="未知 0x024B (Torna ext)" value={iraExt.unk0x024B} onChange={(v) => ((iraExt.unk0x024B = v), refresh())} />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function DriverArtsEditor(props: {
  levels: number[];
  driverId: number;
  driverName: string;
  entries: { id: number; weaponTypeId: number; driverId: number; name: string }[];
  extLevels: number[] | null;
  refresh: () => void;
}) {
  const { levels, driverId, driverName, entries, extLevels, refresh } = props;
  const [search, setSearch] = useState('');
  const [weaponFilter, setWeaponFilter] = useState<number>(0);
  const [page, setPage] = useState(0);
  const pageSize = 200;

  const driverEntries = useMemo(
    () => entries.filter((e) => e.id !== 0 && e.driverId === driverId),
    [entries, driverId],
  );
  const weaponOptions = useMemo(() => {
    const map = new Map<number, string>();
    for (const e of driverEntries) {
      if (!map.has(e.weaponTypeId)) {
        const label = /\[(.*?)\]/.exec(e.name)?.[1] ?? String(e.weaponTypeId);
        map.set(e.weaponTypeId, label);
      }
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  }, [driverEntries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return driverEntries.filter((e) => {
      if (weaponFilter !== 0 && e.weaponTypeId !== weaponFilter) return false;
      if (!q) return true;
      return String(e.id) === q || e.name.toLowerCase().includes(q);
    });
  }, [driverEntries, search, weaponFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount - 1);
  const rows = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <>
      <div className="toolbar">
        <label className="field">
          <span>武器类型筛选</span>
          <select
            value={weaponFilter}
            onChange={(e) => {
              setWeaponFilter(Number(e.target.value));
              setPage(0);
            }}
          >
            <option value={0}>全部武器类型</option>
            {weaponOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <input
          type="search"
          placeholder="按 ID 或名称筛选当前角色战技…"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />
        <span className="mono">
          {driverName}：{filtered.length} / {driverEntries.length} 项
        </span>
      </div>
      <Info>
        仅显示当前角色「{driverName}」可用的战技（{driverEntries.length} 项，覆盖 {weaponOptions.length} 种武器类型）。
        等级对应存档中的角色战技等级（共 {levels.length} 项，640 基础
        {extLevels ? ` + ${extLevels.length} 扩展` : ''}）。
      </Info>
      {driverEntries.length === 0 ? (
        <Info>该角色没有可用的战技数据（可能是占位角色或特殊客串角色）。</Info>
      ) : (
        <>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>战技 ID</th>
                  <th>武器类型</th>
                  <th>战技名称</th>
                  <th>等级</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id}>
                    <td className="mono">{e.id}</td>
                    <td>{/\[(.*?)\]/.exec(e.name)?.[1] ?? ''}</td>
                    <td>{e.name.replace(/\s*\[.*?\]\s*\(.*?\)$/, '')}</td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        max={255}
                        value={levels[e.id] ?? 0}
                        onChange={(ev) => {
                          levels[e.id] = Math.max(0, Math.min(255, Number(ev.target.value) || 0));
                          refresh();
                        }}
                      />
                    </td>
                  </tr>
                ))}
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
        </>
      )}
    </>
  );
}

function WeaponList(props: {
  title: string;
  weapons: { artIds: number[]; weaponPoints: number; totalWeaponPoints: number }[];
  options: { id: number; name: string }[];
  artOptions: { id: number; name: string }[];
  refresh: () => void;
}) {
  const { weapons, options, artOptions, refresh } = props;
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div>
      <SectionTitle>{props.title}</SectionTitle>
      <div className="weapon-list">
        {weapons.map((w, i) => (
          <div key={i} className="weapon-item">
            <button className="weapon-header" onClick={() => setOpen(open === i ? null : i)}>
              {open === i ? '▼' : '▶'} #{i} {options.find((o) => o.id === i)?.name ?? `[${i}]`} — WP {w.weaponPoints} /{' '}
              {w.totalWeaponPoints}
            </button>
            {open === i && (
              <div className="row">
                {w.artIds.map((a, j) => (
                  <SelectField
                    key={j}
                    label={`战技 ${j + 1}`}
                    value={a}
                    options={artOptions}
                    onChange={(v) => ((w.artIds[j] = v), refresh())}
                    wide
                  />
                ))}
                <NumField label="武器点数" value={w.weaponPoints} onChange={(v) => ((w.weaponPoints = v), refresh())} />
                <NumField label="总武器点数" value={w.totalWeaponPoints} onChange={(v) => ((w.totalWeaponPoints = v), refresh())} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// keep imports used for side effects / typing
export const _driverHelpers = { ItemHandle32, ElapseTime };
