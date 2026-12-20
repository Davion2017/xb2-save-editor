import { useMemo, useState } from 'react';
import { XC2Save, XC2SaveIra, XC2Data, AFFINITY_DATA, Blade, BladeArt, BladeSkill, AchieveInfo, PoppiSwapData, getItem } from '@xc2/core';
import { Group, NumField, Check, SelectField, ByteArrayField, SectionTitle, Info } from '../fields';

const ELEMENTS = XC2Data.Elements();
const WEAPON_TYPES = XC2Data.WeaponTypes(15);
const BLADE_RARE_NAMES = XC2Data.BladeRareNames();
const BLADE_COMMON_NAMES = XC2Data.BladeCommonNames();
const BLADE_TRUST_RANKS = XC2Data.BladeTrustRanks();
const BLADE_SPECIALS = XC2Data.BladeSpecials();
const BLADE_SPECIALS_LV4 = XC2Data.BladeSpecialsLv4();
const BLADE_ARTS = XC2Data.BladeArts();
const BLADE_SKILLS = XC2Data.BladeSkills();
const BLADE_FIELD_SKILLS = XC2Data.BladeFieldSkills();
const FAV_CATEGORIES = XC2Data.FavCategories();
const FAV_CATEGORIES_IRA = XC2Data.FavCategoriesIra();
const ITEMS = XC2Data.Items();
const DRIVERS = XC2Data.Drivers();
const ACCESSORIES = XC2Data.GetAccessories();
const AUX_CORES = XC2Data.GetAuxCores();
const POPPI_ROLE = XC2Data.GetPoppiRoleCPU();
const POPPI_ELEMENT = XC2Data.GetPoppiElementCores();
const POPPI_RAM = XC2Data.GetPoppiSkillRAM();
const POPPI_ARTS = XC2Data.GetPoppiArtsCards();
const POPPI_SPECIALS_RAM = XC2Data.GetPoppiSpecialsEnhancingRAM();
const stripIdSuffix = (s: string) => s.replace(/\s*\[\d+\]$/, '');
const SPECIAL_NAME_BY_ID = new Map(BLADE_SPECIALS.map((x) => [x.id, stripIdSuffix(x.name)]));
const SKILL_NAME_BY_ID = new Map(BLADE_SKILLS.map((x) => [x.id, stripIdSuffix(x.name)]));
const FIELD_SKILL_NAME_BY_ID = new Map(BLADE_FIELD_SKILLS.map((x) => [x.id, stripIdSuffix(x.name)]));
const normalizeNodeName = (s: string) => s.replace(/[・·•‧]/g, '·').replace(/\s+/g, '');


export function bladeName(b: Blade): string {
  if (b.commonNameId > 0) {
    const n = BLADE_COMMON_NAMES.find((x) => x.id === b.commonNameId)?.name;
    if (n) return n;
  }
  let tableName = '';
  if (b.rareNameId > 0) {
    const n = BLADE_RARE_NAMES.find((x) => x.id === b.rareNameId)?.name ?? '';
    if (n && !n.startsWith('占位异刃') && n !== 'Utsuro' && !n.startsWith('[ML:')) tableName = n;
  }
  // The save itself stores the localized blade name as UTF-8 (important for Torna blades
  // whose rareNameId is a shared placeholder).
  if (b.nameLength > 0 && b.nameLength <= 64) {
    let raw = new TextDecoder('utf-8').decode(b.name.subarray(0, b.nameLength));
    raw = raw.replace(/\0+$/g, '').trim();
    if (raw && !raw.startsWith('[ML:')) {
      // Prefer the official Chinese table name for known rare blades; saves made with an
      // English patch may store the English name in the Name field.
      return tableName || raw;
    }
  }
  if (tableName) return tableName;
  if (b.rareNameId > 0) {
    const n = BLADE_RARE_NAMES.find((x) => x.id === b.rareNameId)?.name;
    if (n) return n;
  }
  return '';
}

export type BladeRarity = 'epic' | 'rare' | 'expansion' | 'ira' | 'ns2' | 'common' | 'other';

// Classification follows the mirror wiki page 异刃 (xenoblade2.cn): 史诗异刃 / 稀有异刃 /
// Expansion Pass 异刃 / 伊拉异刃 / Nintendo Switch 2 Edition / 普通异刃.
const EPIC_BLADES = new Set([
  '焰', '光', '觉醒圣杯', '白虎', '花JS', '花JK', '花JD', '朱雀', '迦具土', '彩歌', '尼娅', '绵津见',
]);
const EXPANSION_BLADES = new Set(['花巴斯塔', '修尔克', '菲奥伦', '神八', '火花', '艾尔玛']);
const IRA_BLADES = new Set(['义经', '弁庆', '佐田彦', '神威', '罗候', '大锤', '斩铁', '灭', '真', '霞', '米诺奇']);
const NS2_BLADES = new Set(['M.O.M.O.', 'M.O.M.O. :i']);

export function bladeRarity(b: Blade): BladeRarity {
  if (b.commonNameId > 0) return 'common';
  const name = bladeName(b);
  if (EPIC_BLADES.has(name)) return 'epic';
  if (EXPANSION_BLADES.has(name)) return 'expansion';
  if (IRA_BLADES.has(name)) return 'ira';
  if (NS2_BLADES.has(name)) return 'ns2';
  if (b.rareNameId > 0) return 'rare';
  return 'other';
}

const RARITY_SUFFIX: Record<BladeRarity, string> = {
  epic: '（史诗）',
  rare: '（稀有）',
  expansion: '（扩展票）',
  ira: '（伊拉）',
  ns2: '（NS2）',
  common: '（普通）',
  other: '',
};

export function bladeLabel(b: Blade): string {
  return `${bladeName(b)}${RARITY_SUFFIX[bladeRarity(b)]}`;
}

export function bladeDisplayName(b: Blade): string {
  return `${b.id}: ${bladeLabel(b)}`;
}

type Sub = 'main' | 'specials' | 'arts' | 'skills' | 'poppiswap' | 'affinity' | 'resource' | 'other' | 'unknown';

export function BladesTab(props: { save: XC2Save; refresh: () => void }) {
  const { save, refresh } = props;
  const [index, setIndex] = useState(0);
  const [sub, setSub] = useState<Sub>('main');
  const [onlyEnabled, setOnlyEnabled] = useState(false);
  const [filter, setFilter] = useState('');

  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return save.blades
      .map((b, i) => ({ b, i }))
      .filter(({ b }) => (onlyEnabled ? b.isEnabled : true))
      .filter(({ b }) => {
        if (!q) return true;
        return bladeDisplayName(b).toLowerCase().includes(q) || String(b.id).includes(q);
      });
  }, [save.blades, onlyEnabled, filter]);

  const blade = save.blades[index];

  const bladeOptions = visible.map(({ b, i }) => ({ id: i, name: bladeDisplayName(b) }));

  return (
    <div className="tab-body">
      <div className="toolbar">
        <input
          type="search"
          placeholder="按 ID 或名称筛选异刃…"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <Check label="仅已启用" value={onlyEnabled} onChange={setOnlyEnabled} />
        <label className="field wide">
          <span>异刃</span>
          <select
            value={index}
            onChange={(e) => {
              const v = Number(e.target.value);
              setIndex(v);
            }}
          >
            {!bladeOptions.some((o) => o.id === index) && <option value={index}>#{index} {bladeDisplayName(blade)}</option>}
            {bladeOptions.map((o) => (
              <option key={o.id} value={o.id}>
                #{o.id} {o.name}
              </option>
            ))}
          </select>
        </label>
        <span className="mono">显示 {visible.length} 个</span>
      </div>
      <div className="subtabs">
        {(
          [
            ['main', '主要'],
            ['specials', '必杀技'],
            ['arts', '战技'],
            ['skills', '技能'],
            ['poppiswap', 'Poppiswap 改造'],
            ['affinity', '牵绊圆环'],
            ['resource', '资源数据'],
            ['other', '其他'],
            ['unknown', '未知'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} className={sub === k ? 'subtab active' : 'subtab'} onClick={() => setSub(k)}>
            {label}
          </button>
        ))}
      </div>

      {sub === 'main' && <BladeMain blade={blade} refresh={refresh} />}
      {sub === 'specials' && <BladeArtsEditor blade={blade} which="specials" refresh={refresh} />}
      {sub === 'arts' && <BladeArtsEditor blade={blade} which="arts" refresh={refresh} />}
      {sub === 'skills' && <BladeSkillsEditor blade={blade} refresh={refresh} />}
      {sub === 'poppiswap' && <PoppiswapEditor blade={blade} refresh={refresh} />}
      {sub === 'affinity' && <AffinityEditor blade={blade} isIra={save instanceof XC2SaveIra} refresh={refresh} />}
      {sub === 'resource' && <ResourceEditor blade={blade} refresh={refresh} />}
      {sub === 'other' && <BladeOther blade={blade} refresh={refresh} />}
      {sub === 'unknown' && <BladeUnknown blade={blade} refresh={refresh} />}
    </div>
  );
}

function BladeMain(props: { blade: Blade; refresh: () => void }) {
  const { blade: b, refresh } = props;
  return (
    <>
      <SectionTitle>基本信息</SectionTitle>
      <div className="row">
        <Check label="已启用" value={b.isEnabled} onChange={(v) => ((b.isEnabled = v), refresh())} />
        <SelectField label="创建者" value={b.creator} options={DRIVERS} onChange={(v) => ((b.creator = v), refresh())} />
        <SelectField label="装备角色" value={b.setDriver} options={DRIVERS} onChange={(v) => ((b.setDriver = v), refresh())} />
        <NumField label="异刃 ID" value={b.id} max={0xffff} onChange={(v) => ((b.id = v), refresh())} />
        <SelectField label="属性" value={b.element} options={ELEMENTS} onChange={(v) => ((b.element = v), refresh())} />
        <SelectField label="武器类型" value={b.weaponType} options={WEAPON_TYPES} onChange={(v) => ((b.weaponType = v), refresh())} />
        <SelectField label="稀有名称" value={b.rareNameId} options={BLADE_RARE_NAMES} onChange={(v) => ((b.rareNameId = v), refresh())} wide />
        <SelectField label="普通名称" value={b.commonNameId} options={BLADE_COMMON_NAMES} onChange={(v) => ((b.commonNameId = v), refresh())} wide />
        <NumField label="普通异刃索引" value={b.commonBladeIndex} min={-32768} max={32767} onChange={(v) => ((b.commonBladeIndex = v), refresh())} />
        <NumField label="名称长度" value={b.nameLength} max={0xffffffff} onChange={(v) => ((b.nameLength = v), refresh())} />
      </div>
      <div className="row">
        <NumField label="信赖度点数" value={b.trustPoints} onChange={(v) => ((b.trustPoints = v), refresh())} />
        <NumField label="信赖度等级" value={b.trustRank} onChange={(v) => ((b.trustRank = v), refresh())} />
        <NumField label="解锁等级" value={b.keyReleaseLevel} max={0xffff} onChange={(v) => ((b.keyReleaseLevel = v), refresh())} />
        <NumField label="获得时间 时" value={b.bornTime.hours} max={0xfffff} onChange={(v) => ((b.bornTime.hours = v), refresh())} />
        <NumField label="获得时间 分" value={b.bornTime.minutes} max={63} onChange={(v) => ((b.bornTime.minutes = v), refresh())} />
        <NumField label="获得时间 秒" value={b.bornTime.seconds} max={63} onChange={(v) => ((b.bornTime.seconds = v), refresh())} />
      </div>
      <SectionTitle>想法</SectionTitle>
      <div className="row">
        <NumField label="勇气点数" value={b.braveryPoints} onChange={(v) => ((b.braveryPoints = v), refresh())} />
        <NumField label="勇气等级" value={b.braveryLevel} onChange={(v) => ((b.braveryLevel = v), refresh())} />
        <NumField label="诚实点数" value={b.truthPoints} onChange={(v) => ((b.truthPoints = v), refresh())} />
        <NumField label="诚实等级" value={b.truthLevel} onChange={(v) => ((b.truthLevel = v), refresh())} />
        <NumField label="同情点数" value={b.compassionPoints} onChange={(v) => ((b.compassionPoints = v), refresh())} />
        <NumField label="同情等级" value={b.compassionLevel} onChange={(v) => ((b.compassionLevel = v), refresh())} />
        <NumField label="正义点数" value={b.justicePoints} onChange={(v) => ((b.justicePoints = v), refresh())} />
        <NumField label="正义等级" value={b.justiceLevel} onChange={(v) => ((b.justiceLevel = v), refresh())} />
      </div>
      <SectionTitle>装备与修正</SectionTitle>
      <div className="row">
        {b.auxCores.map((id, i) => (
          <SelectField
            key={i}
            label={`辅助核心 ${i + 1}`}
            value={id}
            options={AUX_CORES}
            onChange={(v) => ((b.auxCores[i] = v), refresh())}
            wide
          />
        ))}
        <NumField label="必杀技 IV ID" value={b.specialLv4ID} max={0xffff} onChange={(v) => ((b.specialLv4ID = v), refresh())} />
        <NumField label="必杀技 IV H" value={b.specialLv4H} max={0xffff} onChange={(v) => ((b.specialLv4H = v), refresh())} />
        <NumField label="必杀技 IV 备用 ID" value={b.specialLv4AltID} max={0xffff} onChange={(v) => ((b.specialLv4AltID = v), refresh())} />
        <NumField label="必杀技 IV 备用 H" value={b.specialLv4AltH} max={0xffff} onChange={(v) => ((b.specialLv4AltH = v), refresh())} />
      </div>
      <div className="row">
        <NumField label="物理防御" value={b.physDef} max={255} onChange={(v) => ((b.physDef = v), refresh())} />
        <NumField label="以太防御" value={b.etherDef} max={255} onChange={(v) => ((b.etherDef = v), refresh())} />
        <NumField label="最大 HP 修正" value={b.maxHPMod} max={255} onChange={(v) => ((b.maxHPMod = v), refresh())} />
        <NumField label="力量修正" value={b.strengthMod} max={255} onChange={(v) => ((b.strengthMod = v), refresh())} />
        <NumField label="以太修正" value={b.etherMod} max={255} onChange={(v) => ((b.etherMod = v), refresh())} />
        <NumField label="灵巧修正" value={b.dexterityMod} max={255} onChange={(v) => ((b.dexterityMod = v), refresh())} />
        <NumField label="敏捷修正" value={b.agilityMod} max={255} onChange={(v) => ((b.agilityMod = v), refresh())} />
        <NumField label="幸运修正" value={b.luckMod} max={255} onChange={(v) => ((b.luckMod = v), refresh())} />
      </div>
      <SectionTitle>喜爱的道具</SectionTitle>
      <div className="row">
        <SelectField label="喜爱类别 1" value={b.favoriteCategory0} options={FAV_CATEGORIES} onChange={(v) => ((b.favoriteCategory0 = v), refresh())} />
        <SelectField label="喜爱道具 1" value={b.favoriteItem0} options={ITEMS} onChange={(v) => ((b.favoriteItem0 = v), refresh())} wide />
        <Check label="类别 1 已解锁" value={b.favoriteCategory0Unlocked} onChange={(v) => ((b.favoriteCategory0Unlocked = v), refresh())} />
        <Check label="道具 1 已解锁" value={b.favoriteItem0Unlocked} onChange={(v) => ((b.favoriteItem0Unlocked = v), refresh())} />
        <SelectField label="喜爱类别 2" value={b.favoriteCategory1} options={FAV_CATEGORIES} onChange={(v) => ((b.favoriteCategory1 = v), refresh())} />
        <SelectField label="喜爱道具 2" value={b.favoriteItem1} options={ITEMS} onChange={(v) => ((b.favoriteItem1 = v), refresh())} wide />
        <Check label="类别 2 已解锁" value={b.favoriteCategory1Unlocked} onChange={(v) => ((b.favoriteCategory1Unlocked = v), refresh())} />
        <Check label="道具 2 已解锁" value={b.favoriteItem1Unlocked} onChange={(v) => ((b.favoriteItem1Unlocked = v), refresh())} />
      </div>
      <SectionTitle>标志</SectionTitle>
      <div className="row">
        <NumField label="种族" value={b.race} max={255} onChange={(v) => ((b.race = v), refresh())} />
        <NumField label="性别" value={b.gender} max={255} onChange={(v) => ((b.gender = v), refresh())} />
        <NumField label="异刃体型" value={b.bladeSize} max={255} onChange={(v) => ((b.bladeSize = v), refresh())} />
        <NumField label="属性球数量" value={b.orbNum} max={255} onChange={(v) => ((b.orbNum = v), refresh())} />
        <NumField label="性格" value={b.personality} max={255} onChange={(v) => ((b.personality = v), refresh())} />
        <NumField label="额外部件" value={b.extraParts} max={255} onChange={(v) => ((b.extraParts = v), refresh())} />
        <NumField label="视线旋转" value={b.eyeRot} max={255} onChange={(v) => ((b.eyeRot = v), refresh())} />
        <Check label="解除锁定" value={b.releaseLock} onChange={(v) => ((b.releaseLock = v), refresh())} />
        <Check label="允许雷克斯调谐" value={b.enableEngageRex} onChange={(v) => ((b.enableEngageRex = v), refresh())} />
        <NumField label="解放状态" value={b.bladeReleaseStatus} max={255} onChange={(v) => ((b.bladeReleaseStatus = v), refresh())} />
        <NumField label="未选择" value={b.isUnselect} max={255} onChange={(v) => ((b.isUnselect = v), refresh())} />
        <NumField label="牵绊圆环状态" value={b.affinityChartStatus} max={255} onChange={(v) => ((b.affinityChartStatus = v), refresh())} />
      </div>
      <Info>信赖度等级表：{BLADE_TRUST_RANKS.map((t) => `${t.id}=${t.name}`).join('，')}</Info>
    </>
  );
}

function BladeArtsEditor(props: { blade: Blade; which: 'specials' | 'arts'; refresh: () => void }) {
  const { blade, which, refresh } = props;
  const arts: BladeArt[] = which === 'specials' ? blade.specials : blade.arts;
  const options = which === 'specials' ? BLADE_SPECIALS : BLADE_ARTS;
  return (
    <div className="row">
      {arts.map((a, i) => (
        <Group key={i} title={`${which === 'specials' ? '必杀技' : '战技'} ${i + 1}`}>
          <SelectField label="ID" value={a.id} options={options} onChange={(v) => ((a.id = v), refresh())} wide />
          <NumField label="填充回复" value={a.recastRev} max={0xffff} onChange={(v) => ((a.recastRev = v), refresh())} />
          <NumField label="等级" value={a.level} max={255} onChange={(v) => ((a.level = v), refresh())} />
          <NumField label="最大等级" value={a.maxLevel} max={255} onChange={(v) => ((a.maxLevel = v), refresh())} />
          <ByteArrayField label="未知 0x04" value={a.unk0x04} onChange={(v) => ((a.unk0x04 = v), refresh())} />
          <ByteArrayField label="未知 0x09" value={a.unk0x09} onChange={(v) => ((a.unk0x09 = v), refresh())} />
        </Group>
      ))}
      {which === 'specials' && (
        <Group title="必杀技 IV">
          <SelectField label="ID" value={blade.specialLv4ID} options={BLADE_SPECIALS_LV4} onChange={(v) => ((blade.specialLv4ID = v), refresh())} wide />
          <NumField label="H" value={blade.specialLv4H} max={0xffff} onChange={(v) => ((blade.specialLv4H = v), refresh())} />
          <SelectField label="备用 ID" value={blade.specialLv4AltID} options={BLADE_SPECIALS_LV4} onChange={(v) => ((blade.specialLv4AltID = v), refresh())} wide />
          <NumField label="备用 H" value={blade.specialLv4AltH} max={0xffff} onChange={(v) => ((blade.specialLv4AltH = v), refresh())} />
        </Group>
      )}
    </div>
  );
}

function BladeSkillsEditor(props: { blade: Blade; refresh: () => void }) {
  const { blade, refresh } = props;
  const list = (skills: BladeSkill[], options: { id: number; name: string }[], title: string) => (
    <Group title={title}>
      {skills.map((s, i) => (
        <div className="skill-row" key={i}>
          <SelectField label={`ID ${i + 1}`} value={s.id} options={options} onChange={(v) => ((s.id = v), refresh())} wide />
          <NumField label="未知 0x02" value={s.unk0x02} max={255} onChange={(v) => ((s.unk0x02 = v), refresh())} />
          <NumField label="等级" value={s.level} max={255} onChange={(v) => ((s.level = v), refresh())} />
          <NumField label="最大等级" value={s.maxLevel} max={255} onChange={(v) => ((s.maxLevel = v), refresh())} />
          <NumField label="未知 0x05" value={s.unk0x05} max={255} onChange={(v) => ((s.unk0x05 = v), refresh())} />
        </div>
      ))}
    </Group>
  );
  return (
    <div className="row">
      {list(blade.battleSkills, BLADE_SKILLS, '战斗技能')}
      {list(blade.fieldSkills, BLADE_FIELD_SKILLS, '场景技能')}
    </div>
  );
}

function PoppiswapEditor(props: { blade: Blade; refresh: () => void }) {
  const { blade, refresh } = props;
  const p: PoppiSwapData = blade.poppiswap;
  const artFields = (arts: PoppiSwapData['bArtsEnhance'], title: string) => (
    <Group title={title}>
      {arts.map((a, i) => (
        <div className="skill-row" key={i}>
          <SelectField label={`强化 ${i + 1}`} value={a.enhanceID} options={BLADE_SPECIALS} onChange={(v) => ((a.enhanceID = v), refresh())} wide />
          <NumField label="填充回复" value={a.recastRev} max={0xffff} onChange={(v) => ((a.recastRev = v), refresh())} />
          <SelectField label="道具" value={a.itemID} options={ITEMS} onChange={(v) => ((a.itemID = v), refresh())} wide />
          <NumField label="句柄类型" value={a.itemHandle.type} max={63} onChange={(v) => ((a.itemHandle.type = v), refresh())} />
          <NumField label="句柄序列号" value={a.itemHandle.serial} max={0x3ff} onChange={(v) => ((a.itemHandle.serial = v), refresh())} />
        </div>
      ))}
    </Group>
  );
  return (
    <>
      <div className="row">
        <SelectField label="角色 CPU" value={p.roleCPU} options={POPPI_ROLE} onChange={(v) => ((p.roleCPU = v), refresh())} wide />
        <SelectField label="属性核心" value={p.elementCore} options={POPPI_ELEMENT} onChange={(v) => ((p.elementCore = v), refresh())} wide />
        <NumField label="能量容量" value={p.powerCapacity} max={0xffff} onChange={(v) => ((p.powerCapacity = v), refresh())} />
        <NumField label="角色 CPU 类型" value={p.roleCPUItemHandle.type} max={63} onChange={(v) => ((p.roleCPUItemHandle.type = v), refresh())} />
        <NumField label="角色 CPU 序列号" value={p.roleCPUItemHandle.serial} max={0x3ffffff} onChange={(v) => ((p.roleCPUItemHandle.serial = v), refresh())} />
        <NumField label="属性核心类型" value={p.elementCoreItemHandle.type} max={63} onChange={(v) => ((p.elementCoreItemHandle.type = v), refresh())} />
        <NumField label="属性核心序列号" value={p.elementCoreItemHandle.serial} max={0x3ffffff} onChange={(v) => ((p.elementCoreItemHandle.serial = v), refresh())} />
      </div>
      <div className="row">
        {artFields(p.bArtsEnhance, '异刃战技强化')}
        {artFields(p.nArts, '战技强化')}
      </div>
      <div className="row">
        {p.skillRAMIDs.map((id, i) => (
          <SelectField key={i} label={`技能 RAM ${i + 1}`} value={id} options={POPPI_RAM} onChange={(v) => ((p.skillRAMIDs[i] = v), refresh())} wide />
        ))}
        {p.skillUpgradeIDs.map((id, i) => (
          <SelectField key={i} label={`技能升级 ${i + 1}`} value={id} options={POPPI_ARTS} onChange={(v) => ((p.skillUpgradeIDs[i] = v), refresh())} wide />
        ))}
      </div>
      <div className="row">
        {p.skillRAMItemHandles.map((h, i) => (
          <Group key={i} title={`技能 RAM 句柄 ${i + 1}`}>
            <NumField label="类型" value={h.type} max={63} onChange={(v) => ((h.type = v), refresh())} />
            <NumField label="序列号" value={h.serial} max={0x3ffffff} onChange={(v) => ((h.serial = v), refresh())} />
          </Group>
        ))}
        {p.skillUpgradeItemHandles.map((h, i) => (
          <Group key={i} title={`技能升级句柄 ${i + 1}`}>
            <NumField label="类型" value={h.type} max={63} onChange={(v) => ((h.type = v), refresh())} />
            <NumField label="序列号" value={h.serial} max={0x3ffffff} onChange={(v) => ((h.serial = v), refresh())} />
          </Group>
        ))}
      </div>
      <Group title="开放回路">
        <Check label="必杀技 1" value={p.openCircuits.specials0Enabled} onChange={(v) => ((p.openCircuits.specials0Enabled = v), refresh())} />
        <Check label="必杀技 2" value={p.openCircuits.specials1Enabled} onChange={(v) => ((p.openCircuits.specials1Enabled = v), refresh())} />
        <Check label="必杀技 3" value={p.openCircuits.specials2Enabled} onChange={(v) => ((p.openCircuits.specials2Enabled = v), refresh())} />
        <Check label="技能 1" value={p.openCircuits.skill0Enabled} onChange={(v) => ((p.openCircuits.skill0Enabled = v), refresh())} />
        <Check label="技能 2" value={p.openCircuits.skill1Enabled} onChange={(v) => ((p.openCircuits.skill1Enabled = v), refresh())} />
        <Check label="技能 3" value={p.openCircuits.skill2Enabled} onChange={(v) => ((p.openCircuits.skill2Enabled = v), refresh())} />
      </Group>
      <Info>花的力量等级（参考）： {XC2Data.PoppiPowerLevels().map((x) => `${x.id}:${x.values.join('/')}`).join('  ')}</Info>
    </>
  );
}

function AffinityEditor(props: { blade: Blade; isIra: boolean; refresh: () => void }) {
  const { blade, isIra, refresh } = props;
  const name = bladeName(blade);
  const chartKey = isIra ? `ira:${name}` : name;
  const chart = AFFINITY_DATA.blades[chartKey] ?? AFFINITY_DATA.blades[name];

  const findNodeStages = (nodeName: string) => {
    const target = normalizeNodeName(nodeName);
    const findIn = (rec: Record<string, Record<string, { effect: string; condition: string }>> | undefined) => {
      if (!rec) return undefined;
      if (rec[nodeName]) return rec[nodeName];
      for (const [k, v] of Object.entries(rec)) {
        if (normalizeNodeName(k) === target) return v;
      }
      return undefined;
    };
    return findIn(chart) ?? findIn(AFFINITY_DATA.nodes);
  };

  const nodeGroups: { ai: AchieveInfo; label: string; name: string }[] = [
    ...blade.bArtsAchieve.map((ai, i) => ({
      ai,
      label: `异刃战技 ${i + 1}`,
      name: SPECIAL_NAME_BY_ID.get(blade.specials[i]?.id) || `必杀技 ${i + 1}`,
    })),
    ...blade.bSkillsAchievement.map((ai, i) => ({
      ai,
      label: `战斗技能 ${i + 1}`,
      name: SKILL_NAME_BY_ID.get(blade.battleSkills[i]?.id) || `战斗技能 ${i + 1}`,
    })),
    ...blade.fSkillsAchievement.map((ai, i) => ({
      ai,
      label: `场景技能 ${i + 1}`,
      name: FIELD_SKILL_NAME_BY_ID.get(blade.fieldSkills[i]?.id) || `场景技能 ${i + 1}`,
    })),
    { ai: blade.keyAchievement, label: '关键牵绊', name: '阶段解锁' },
  ];

  const cellNum = (value: number, max: number, onChange: (v: number) => void) => (
    <input
      type="number"
      min={0}
      max={max}
      value={value}
      onChange={(e) => {
        const n = Number(e.target.value);
        if (Number.isFinite(n)) onChange(Math.max(0, Math.min(max, Math.trunc(n))));
      }}
    />
  );

  const renderNode = (g: { ai: AchieveInfo; label: string; name: string }, idx: number) => {
    const stages = findNodeStages(g.name);
    return (
      <Group key={idx} title={`${g.label}：${g.name}`}>
        <div className="row affinity-node-meta">
          <NumField label="节点 ID" value={g.ai.id} max={0xffff} onChange={(v) => ((g.ai.id = v), refresh())} />
          <NumField label="倾向" value={g.ai.alignment} max={0xffff} onChange={(v) => ((g.ai.alignment = v), refresh())} />
        </div>
        <div className="table-wrap affinity-wrap">
          <table className="data-table affinity-table">
            <thead>
              <tr>
                <th>阶段</th>
                <th>名称</th>
                <th>描述（效果 / 获得条件）</th>
                <th>进度</th>
                <th>最大进度</th>
                <th>任务 ID</th>
                <th>统计 ID</th>
                <th>任务类型</th>
                <th>列</th>
                <th>行</th>
                <th>异刃 ID</th>
                <th>成就 ID</th>
                <th>倾向</th>
              </tr>
            </thead>
            <tbody>
              {g.ai.achieveQuests.map((q, i) => {
                const stageNo = q.row || i + 1;
                const stage = stages?.[String(stageNo)];
                return (
                  <tr key={i}>
                    <td className="mono">{stageNo}</td>
                    <td className="affinity-name">{g.name}</td>
                    <td className="affinity-desc">
                      {stage ? (
                        <>
                          <div>{stage.effect || '—'}</div>
                          {stage.condition && <div className="muted">条件：{stage.condition}</div>}
                        </>
                      ) : (
                        <span className="muted">
                          {g.name === '阶段解锁' && stageNo === 1 ? '初始解锁' : '（暂无描述数据）'}
                        </span>
                      )}
                    </td>
                    <td>{cellNum(q.count, 0xffffffff, (v) => ((q.count = v), refresh()))}</td>
                    <td>{cellNum(q.maxCount, 0xffffffff, (v) => ((q.maxCount = v), refresh()))}</td>
                    <td>{cellNum(q.questID, 0xffff, (v) => ((q.questID = v), refresh()))}</td>
                    <td>{cellNum(q.statsID, 0xffff, (v) => ((q.statsID = v), refresh()))}</td>
                    <td>{cellNum(q.taskType, 0xffff, (v) => ((q.taskType = v), refresh()))}</td>
                    <td>{cellNum(q.column, 0xffff, (v) => ((q.column = v), refresh()))}</td>
                    <td>{cellNum(q.row, 0xffff, (v) => ((q.row = v), refresh()))}</td>
                    <td>{cellNum(q.bladeID, 0xffff, (v) => ((q.bladeID = v), refresh()))}</td>
                    <td>{cellNum(q.achievementID, 0xffff, (v) => ((q.achievementID = v), refresh()))}</td>
                    <td>{cellNum(q.alignment, 0xffff, (v) => ((q.alignment = v), refresh()))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Group>
    );
  };

  return (
    <>
      <Info>
        当前异刃：{name}。已根据异刃牵绊圆环数据补充节点名称、效果描述与获得条件；原始 ID 字段仍可直接编辑。
      </Info>
      <div className="affinity-list">{nodeGroups.map(renderNode)}</div>
    </>
  );
}

function ResourceEditor(props: { blade: Blade; refresh: () => void }) {
  const { blade: b, refresh } = props;
  const str = (s: { str: string; size: number }, label: string) => (
    <label className="field wide">
      <span>{label}</span>
      <input
        type="text"
        value={s.str}
        maxLength={s.size - 4}
        onChange={(e) => ((s.str = e.target.value), refresh())}
      />
    </label>
  );
  return (
    <div className="row">
      <NumField label="静止" value={b.still} max={0xffff} onChange={(v) => ((b.still = v), refresh())} />
      {str(b.modelResourceName, '模型资源名')}
      {str(b.model2Name, '模型 2 名称')}
      {str(b.motionResourceName, '动作资源名')}
      {str(b.motion2Name, '动作 2 名称')}
      {str(b.addMotionName, '附加动作名')}
      {str(b.voiceName, '语音名')}
      {str(b.comSE, 'Com SE')}
      {str(b.effectResourceName, '特效资源名')}
      {str(b.comVo, 'Com Vo')}
      {str(b.centerBone, '中心骨骼')}
      {str(b.camBone, '相机骨骼')}
      {str(b.seResourceName, 'SE 资源名')}
      <ByteArrayField label="剪辑事件" value={b.clipEvent} onChange={(v) => ((b.clipEvent = v), refresh())} />
    </div>
  );
}

function BladeOther(props: { blade: Blade; refresh: () => void }) {
  const { blade: b, refresh } = props;
  return (
    <>
      <div className="row">
        <NumField label="冷却时间" value={b.coolTime} max={0xffff} onChange={(v) => ((b.coolTime = v), refresh())} />
        <NumField label="条件" value={b.condition} max={0xffff} onChange={(v) => ((b.condition = v), refresh())} />
        <NumField label="默认武器" value={b.defWeapon} max={0xffff} onChange={(v) => ((b.defWeapon = v), refresh())} />
        <NumField label="胸部高度" value={b.chestHeight} max={0xffff} onChange={(v) => ((b.chestHeight = v), refresh())} />
        <NumField label="落地高度" value={b.landingHeight} max={0xffff} onChange={(v) => ((b.landingHeight = v), refresh())} />
        <NumField label="缩放" value={b.scale} max={0xffff} onChange={(v) => ((b.scale = v), refresh())} />
        <NumField label="武器缩放" value={b.wpnScale} max={0xffff} onChange={(v) => ((b.wpnScale = v), refresh())} />
        <NumField label="偏移 ID" value={b.offsetID} max={0xffff} onChange={(v) => ((b.offsetID = v), refresh())} />
        <NumField label="碰撞 ID" value={b.collisionId} max={0xffff} onChange={(v) => ((b.collisionId = v), refresh())} />
        <NumField label="任务种族" value={b.questRace} max={255} onChange={(v) => ((b.questRace = v), refresh())} />
        <NumField label="脚步声" value={b.footStep} max={255} onChange={(v) => ((b.footStep = v), refresh())} />
        <NumField label="脚步特效" value={b.footStepEffect} max={255} onChange={(v) => ((b.footStepEffect = v), refresh())} />
        <NumField label="牵绊连接组" value={b.kizunaLinkSet} max={0xffff} onChange={(v) => ((b.kizunaLinkSet = v), refresh())} />
        <NumField label="普通对话" value={b.normalTalk} max={0xffff} onChange={(v) => ((b.normalTalk = v), refresh())} />
        <NumField label="创建事件 ID" value={b.createEventID} onChange={(v) => ((b.createEventID = v), refresh())} />
        <NumField label="挂载点" value={b.mountPoint} max={0xffff} onChange={(v) => ((b.mountPoint = v), refresh())} />
        <NumField label="挂载对象" value={b.mountObject} max={0xffff} onChange={(v) => ((b.mountObject = v), refresh())} />
      </div>
      <SectionTitle>名称</SectionTitle>
      <div className="row">
        <ByteArrayField label="名称（64 字节）" value={b.name} onChange={(v) => ((b.name = v), refresh())} />
      </div>
      <SectionTitle>辅助核心句柄</SectionTitle>
      <div className="row">
        {b.auxCoreItemHandles.map((h, i) => (
          <Group key={i} title={`辅助核心句柄 ${i + 1}`}>
            <NumField label="类型" value={h.type} max={63} onChange={(v) => ((h.type = v), refresh())} />
            <NumField label="序列号" value={h.serial} max={0x3ffffff} onChange={(v) => ((h.serial = v), refresh())} />
          </Group>
        ))}
      </div>
    </>
  );
}

function BladeUnknown(props: { blade: Blade; refresh: () => void }) {
  const { blade: b, refresh } = props;
  return (
    <div className="row">
      <ByteArrayField label="未知 0x002C" value={b.unk0x002C} onChange={(v) => ((b.unk0x002C = v), refresh())} />
      <ByteArrayField label="未知 0x0088" value={b.unk0x0088} onChange={(v) => ((b.unk0x0088 = v), refresh())} />
      <ByteArrayField label="未知 0x0094" value={b.unk0x0094} onChange={(v) => ((b.unk0x0094 = v), refresh())} />
      <ByteArrayField label="额外部件 2" value={b.extraParts2} onChange={(v) => ((b.extraParts2 = v), refresh())} />
      <ByteArrayField label="未知 0x0676" value={b.unk0x0676} onChange={(v) => ((b.unk0x0676 = v), refresh())} />
      <ByteArrayField label="未知 0x067E" value={b.unk0x067E} onChange={(v) => ((b.unk0x067E = v), refresh())} />
      <NumField label="未知 0x0827" value={b.unk0x0827} max={255} onChange={(v) => ((b.unk0x0827 = v), refresh())} />
      <ByteArrayField label="未知 0x084E" value={b.unk0x084E} onChange={(v) => ((b.unk0x084E = v), refresh())} />
      <ByteArrayField label="未知 0x08A2" value={b.unk0x08A2} onChange={(v) => ((b.unk0x08A2 = v), refresh())} />
    </div>
  );
}

export const _bladeHelpers = { getItem, ACCESSORIES, POPPI_SPECIALS_RAM, FAV_CATEGORIES_IRA };
