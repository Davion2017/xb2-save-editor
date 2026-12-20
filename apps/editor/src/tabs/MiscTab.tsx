import { XC2Save, XC2Save150, XC2SaveIra, RealTime, GameTime, ElapseTime, Vec3, XC2Data } from '@xc2/core';
import { Group, NumField, FloatField, Check, SelectField, ByteArrayField, SectionTitle } from '../fields';

const DRIVERS = XC2Data.Drivers();

export function MiscTab(props: { save: XC2Save; refresh: () => void }) {
  const s = props.save;
  const r = props.refresh;
  const is150 = s instanceof XC2Save150;
  const isIra = s instanceof XC2SaveIra;

  const timeFields = (t: RealTime, prefix: string) => (
    <>
      <NumField label={`${prefix} 年`} value={t.year} max={0x1fff} onChange={(v) => ((t.year = v), r())} />
      <NumField label="月" value={t.month} max={15} onChange={(v) => ((t.month = v), r())} />
      <NumField label="日" value={t.day} max={31} onChange={(v) => ((t.day = v), r())} />
      <NumField label="时" value={t.hour} max={31} onChange={(v) => ((t.hour = v), r())} />
      <NumField label="分" value={t.minute} max={63} onChange={(v) => ((t.minute = v), r())} />
      <NumField label="秒" value={t.second} max={63} onChange={(v) => ((t.second = v), r())} />
      <NumField label="毫秒" value={t.mSecond} max={1023} onChange={(v) => ((t.mSecond = v), r())} />
      <NumField label="未知 A" value={t.unkA} max={63} onChange={(v) => ((t.unkA = v), r())} />
      <NumField label="未知 B" value={t.unkB} max={511} onChange={(v) => ((t.unkB = v), r())} />
    </>
  );

  const vecFields = (v: Vec3, label: string) => (
    <>
      <FloatField label={`${label} X`} value={v.x} onChange={(x) => ((v.x = x), r())} />
      <FloatField label={`${label} Y`} value={v.y} onChange={(x) => ((v.y = x), r())} />
      <FloatField label={`${label} Z`} value={v.z} onChange={(x) => ((v.z = x), r())} />
    </>
  );

  return (
    <div className="tab-body">
      <SectionTitle>存档概览</SectionTitle>
      <div className="row">
        <NumField label="金钱" value={s.money} onChange={(v) => ((s.money = v), r())} wide />
        <NumField label="以太结晶" value={s.etherCrystals} onChange={(v) => ((s.etherCrystals = v), r())} wide />
        <NumField label="金币数量" value={s.coinCount} onChange={(v) => ((s.coinCount = v), r())} />
        <NumField label="通关次数" value={s.gameClearCount} onChange={(v) => ((s.gameClearCount = v), r())} />
      </div>
      <div className="row">
        <Check label="时间停止" value={s.timeIsStopped} onChange={(v) => ((s.timeIsStopped = v), r())} />
        <NumField label="章节存档剧情标志" value={s.chapterSaveScenarioFlag} max={0xffff} onChange={(v) => ((s.chapterSaveScenarioFlag = v), r())} />
        <NumField label="章节存档事件 ID" value={s.chapterSaveEventId} max={0xffff} onChange={(v) => ((s.chapterSaveEventId = v), r())} />
        <NumField label="主线任务" value={s.scenarioQuest} onChange={(v) => ((s.scenarioQuest = v), r())} />
        <NumField label="当前任务" value={s.currentQuest} onChange={(v) => ((s.currentQuest = v), r())} />
        <NumField label="任务数量" value={s.questCount} onChange={(v) => ((s.questCount = v), r())} />
      </div>
      <div className="row">
        <NumField label="上次访问地标跳转 ID" value={s.lastVisitedLandmarkMapJumpId} onChange={(v) => ((s.lastVisitedLandmarkMapJumpId = v), r())} wide />
        <NumField label="地标旋转 Y" value={s.landmarkRotY} step={0.1} onChange={(v) => ((s.landmarkRotY = v), r())} />
        <NumField label="保证点数" value={s.assurePoint} onChange={(v) => ((s.assurePoint = v), r())} />
        <NumField label="保证次数" value={s.assureCount} onChange={(v) => ((s.assureCount = v), r())} />
        <NumField label="稀有异刃出现类型" value={s.rareBladeAppearType} max={0xffff} onChange={(v) => ((s.rareBladeAppearType = v), r())} />
      </div>
      <div className="row">
        <NumField label="加载后自动事件" value={s.autoEventAfterLoad} max={0xffff} onChange={(v) => ((s.autoEventAfterLoad = v), r())} />
        <NumField label="事件数量" value={s.eventsCount} onChange={(v) => ((s.eventsCount = v), r())} />
        <Check label="天之圣杯为光（Mythra）" value={s.aegisIsMythra} onChange={(v) => ((s.aegisIsMythra = v), r())} />
        <Check label="收集标志为新版本" value={s.isCollectFlagNewVersion} onChange={(v) => ((s.isCollectFlagNewVersion = v), r())} />
        <Check label="通关存档" value={s.isEndGameSave} onChange={(v) => ((s.isEndGameSave = v), r())} />
      </div>
      <div className="row">
        <NumField label="佣兵团数量" value={s.mercGroupCount} max={Number.MAX_SAFE_INTEGER} onChange={(v) => ((s.mercGroupCount = BigInt(v)), r())} />
        <NumField label="成就任务数量" value={s.achievementTasksCount} max={Number.MAX_SAFE_INTEGER} onChange={(v) => ((s.achievementTasksCount = BigInt(v)), r())} />
        <FloatField label="移动距离" value={s.moveDistance} onChange={(v) => ((s.moveDistance = v), r())} />
        <FloatField label="移动距离 B" value={s.moveDistanceB} onChange={(v) => ((s.moveDistanceB = v), r())} />
      </div>
      <div className="row">
        <NumField label="相机距离" value={s.playerCameraDistance} step={0.1} onChange={(v) => ((s.playerCameraDistance = v), r())} />
        <NumField label="相机高度" value={s.cameraHeight} step={0.1} onChange={(v) => ((s.cameraHeight = v), r())} />
        <NumField label="相机偏航" value={s.cameraYaw} step={0.1} onChange={(v) => ((s.cameraYaw = v), r())} />
        <NumField label="相机俯仰" value={s.cameraPitch} step={0.1} onChange={(v) => ((s.cameraPitch = v), r())} />
        <NumField label="相机自由模式" value={s.cameraFreeMode} max={255} onChange={(v) => ((s.cameraFreeMode = v), r())} />
        <NumField label="相机侧" value={s.cameraSide} max={255} onChange={(v) => ((s.cameraSide = v), r())} />
      </div>

      <div className="row">
        <Group title="保存时间">
          {timeFields(s.timeSaved, '保存')}
        </Group>
        <Group title="时间 2">{timeFields(s.time2, '时间2')}</Group>
        <Group title="当前游戏内时间">
          <NumField label="天" value={s.currentInGameTime.days} max={0x7fff} onChange={(v) => ((s.currentInGameTime.days = v), r())} />
          <NumField label="时" value={s.currentInGameTime.hours} max={31} onChange={(v) => ((s.currentInGameTime.hours = v), r())} />
          <NumField label="分" value={s.currentInGameTime.minutes} max={63} onChange={(v) => ((s.currentInGameTime.minutes = v), r())} />
          <NumField label="秒" value={s.currentInGameTime.seconds} max={63} onChange={(v) => ((s.currentInGameTime.seconds = v), r())} />
        </Group>
        <Group title="游玩时间">
          <NumField label="时" value={s.playTime.hours} max={0xfffff} onChange={(v) => ((s.playTime.hours = v), r())} />
          <NumField label="分" value={s.playTime.minutes} max={63} onChange={(v) => ((s.playTime.minutes = v), r())} />
          <NumField label="秒" value={s.playTime.seconds} max={63} onChange={(v) => ((s.playTime.seconds = v), r())} />
        </Group>
      </div>

      <div className="row">
        <Group title="上次访问地标位置">{vecFields(s.lastVisitedLandmarkMapPosition, '位置')}</Group>
        <Group title="内容版本">
          {s.contentVersions.map((v, i) => (
            <NumField key={i} label={`版本 ${i}`} value={v} onChange={(x) => ((s.contentVersions[i] = x), r())} />
          ))}
        </Group>
      </div>

      <SectionTitle>队伍</SectionTitle>
      <div className="row">
        <Group title="队伍成员">
          {s.party.members.map((m, i) => (
            <SelectField
              key={i}
              label={`成员 ${i + 1}`}
              value={m.driverId}
              options={DRIVERS}
              onChange={(v) => ((m.driverId = v), r())}
              wide
            />
          ))}
        </Group>
        <Group title="队伍设置">
          <SelectField
            label="队长"
            value={s.party.leader}
            options={DRIVERS}
            onChange={(v) => ((s.party.leader = v), r())}
            wide
          />
          <NumField label="队伍槽" value={s.party.partyGauge} max={0xffff} onChange={(v) => ((s.party.partyGauge = v), r())} />
        </Group>
      </div>

      <SectionTitle>原始数据</SectionTitle>
      <div className="row">
        <ByteArrayField label="未知 0x000004" value={s.unk0x000004} onChange={(v) => ((s.unk0x000004 = v), r())} />
        <ByteArrayField label="未知 0x000018" value={s.unk0x000018} onChange={(v) => ((s.unk0x000018 = v), r())} />
        <ByteArrayField label="未知 0x00002C" value={s.unk0x00002C} onChange={(v) => ((s.unk0x00002C = v), r())} />
        <ByteArrayField label="未知 0x00003A" value={s.unk0x00003A} onChange={(v) => ((s.unk0x00003A = v), r())} />
        <ByteArrayField label="未知 0x1097FC" value={s.unk0x1097FC} onChange={(v) => ((s.unk0x1097FC = v), r())} />
        <ByteArrayField label="未知 0x1098C4" value={s.unk0x1098C4} onChange={(v) => ((s.unk0x1098C4 = v), r())} />
        <ByteArrayField label="未知 0x10AD62" value={s.unk0x10AD62} onChange={(v) => ((s.unk0x10AD62 = v), r())} />
        <ByteArrayField label="未知 0x10AD74" value={s.unk0x10AD74} onChange={(v) => ((s.unk0x10AD74 = v), r())} />
        <ByteArrayField label="未知 0x10AE93" value={new Uint8Array([s.unk0x10AE93])} onChange={(v) => ((s.unk0x10AE93 = v[0]), r())} />
        {is150 && (
          <>
            <ByteArrayField label="未知 0x1171E8 (404)" value={s.unk0x1171E8} onChange={(v) => ((s.unk0x1171E8 = v), r())} />
            <ByteArrayField label="未知 0x117390 (784)" value={s.unk0x117390} onChange={(v) => ((s.unk0x117390 = v), r())} />
          </>
        )}
        {isIra && (
          <ByteArrayField label="未知 0x137A90 (128)" value={(s as XC2SaveIra).unk0x137A90} onChange={(v) => (((s as XC2SaveIra).unk0x137A90 = v), r())} />
        )}
      </div>
      <p className="info">
        存档类型：{isIra ? '伊拉 ~ 黄金之国（XC2SaveIra）' : is150 ? '本体 1.5.0+（含 3.0.0，XC2Save150）' : '本体 1.5.0 之前（XC2Save）'}
      </p>
    </div>
  );
}

export function elapsedHelper(t: ElapseTime): string {
  return t.toString();
}
export function gameTimeHelper(t: GameTime): string {
  return `${t.days}d ${t.hours}h ${t.minutes}m ${t.seconds}s`;
}
