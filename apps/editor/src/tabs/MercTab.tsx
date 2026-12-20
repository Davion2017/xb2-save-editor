import { XC2Save, MercGroup, XC2Data } from '@xc2/core';
import { Group, NumField, SectionTitle } from '../fields';

const DRIVERS = XC2Data.Drivers();

export function MercTab(props: { save: XC2Save; refresh: () => void }) {
  const { save, refresh } = props;
  const groups: MercGroup[] = [save.mercGroup1, save.mercGroup2, save.mercGroup3];
  const groupEditor = (g: MercGroup, title: string) => (
    <Group title={title}>
      {g.teamMemberIDs.map((id, i) => (
        <NumField
          key={i}
          label={`成员 ${i + 1}`}
          value={id}
          max={0xffff}
          hint={DRIVERS.find((d) => d.id === id)?.name}
          onChange={(v) => ((g.teamMemberIDs[i] = v), refresh())}
        />
      ))}
      <NumField label="队伍 ID" value={g.teamID} onChange={(v) => ((g.teamID = v), refresh())} />
      <NumField label="任务 ID" value={g.missionID} onChange={(v) => ((g.missionID = v), refresh())} />
      <NumField label="任务时间" value={g.missionTime} onChange={(v) => ((g.missionTime = v), refresh())} />
      <NumField label="原始任务时间" value={g.missionTimeOriginal} onChange={(v) => ((g.missionTimeOriginal = v), refresh())} />
    </Group>
  );
  return (
    <div className="tab-body">
      <SectionTitle>佣兵团</SectionTitle>
      <div className="row">{groups.map((g, i) => groupEditor(g, `佣兵团 ${i + 1}`))}</div>
      <SectionTitle>佣兵预设</SectionTitle>
      <div className="row">
        {save.mercGroupPresets.map((p, i) => (
          <Group key={i} title={`预设 ${i + 1}`}>
            {p.members.map((m, j) => (
              <NumField
                key={j}
                label={`成员 ${j + 1}`}
                value={m}
                max={0xffff}
                hint={DRIVERS.find((d) => d.id === m)?.name}
                onChange={(v) => ((p.members[j] = v), refresh())}
              />
            ))}
          </Group>
        ))}
      </div>
    </div>
  );
}
