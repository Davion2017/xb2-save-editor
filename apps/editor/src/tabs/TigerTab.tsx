import { XC2Save, TigerTigerData } from '@xc2/core';
import { Group, NumField, Check, ByteArrayField, SectionTitle } from '../fields';

export function TigerTab(props: { save: XC2Save; refresh: () => void }) {
  const { save, refresh } = props;
  const t: TigerTigerData = save.tigerTiger;
  const stages = [1, 2, 3, 4, 5].map((n) => ({
    n,
    score: (t as unknown as Record<string, number>)[`stage${n}HighScore`],
    easy: (t as unknown as Record<string, boolean>)[`stage${n}ScoreIsEasyMode`],
    initials: (t as unknown as Record<string, string>)[`stage${n}HighScoreInitials`],
  }));
  return (
    <div className="tab-body">
      <SectionTitle>Tiger! Tiger!</SectionTitle>
      <div className="row">
        {stages.map((s) => (
          <Group key={s.n} title={`第 ${s.n} 关`}>
            <NumField
              label="最高分"
              value={s.score}
              max={0x7fffffff}
              onChange={(v) => (((t as unknown as Record<string, number>)[`stage${s.n}HighScore`] = v), refresh())}
            />
            <Check
              label="简单模式"
              value={s.easy}
              onChange={(v) => (((t as unknown as Record<string, boolean>)[`stage${s.n}ScoreIsEasyMode`] = v), refresh())}
            />
            <label className="field">
              <span>首字母（3 字符）</span>
              <input
                type="text"
                maxLength={3}
                value={s.initials}
                onChange={(e) =>
                  (((t as unknown as Record<string, string>)[`stage${s.n}HighScoreInitials`] = e.target.value), refresh())
                }
              />
            </label>
          </Group>
        ))}
      </div>
      <div className="row">
        <ByteArrayField label="未知 0x00" value={t.unk0x00} onChange={(v) => ((t.unk0x00 = v), refresh())} />
        <ByteArrayField label="未知 0x30 (208)" value={t.unk0x30} onChange={(v) => ((t.unk0x30 = v), refresh())} />
      </div>
    </div>
  );
}
