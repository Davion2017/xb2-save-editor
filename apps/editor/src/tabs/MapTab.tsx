import { Vec3Padded, MapData, XC2Save } from '@xc2/core';
import { Group, NumField, SectionTitle } from '../fields';

function VecEditor(props: { label: string; v: Vec3Padded; refresh: () => void }) {
  const { v, refresh } = props;
  return (
    <Group title={props.label}>
      <NumField label="X" value={v.x} step={0.01} onChange={(x) => ((v.x = x), refresh())} />
      <NumField label="Y" value={v.y} step={0.01} onChange={(y) => ((v.y = y), refresh())} />
      <NumField label="Z" value={v.z} step={0.01} onChange={(z) => ((v.z = z), refresh())} />
      <NumField label="填充" value={v.padding} step={0.01} onChange={(p) => ((v.padding = p), refresh())} />
    </Group>
  );
}

export function MapTab(props: { save: XC2Save; refresh: () => void }) {
  const { save, refresh } = props;
  const m: MapData = save.map;
  return (
    <div className="tab-body">
      <SectionTitle>地图位置</SectionTitle>
      <div className="row">
        <NumField label="地图跳转 ID" value={m.mapJumpID} onChange={(v) => ((m.mapJumpID = v), refresh())} />
      </div>
      <div className="row">
        {m.driverPositions.map((v, i) => (
          <VecEditor key={`dp${i}`} label={`角色位置 ${i + 1}`} v={v} refresh={refresh} />
        ))}
      </div>
      <div className="row">
        {m.bladePositions.map((v, i) => (
          <VecEditor key={`bp${i}`} label={`异刃位置 ${i + 1}`} v={v} refresh={refresh} />
        ))}
      </div>
      <div className="row">
        {m.driverRotations.map((v, i) => (
          <VecEditor key={`dr${i}`} label={`角色旋转 ${i + 1}`} v={v} refresh={refresh} />
        ))}
      </div>
      <div className="row">
        {m.bladeRotations.map((v, i) => (
          <VecEditor key={`br${i}`} label={`异刃旋转 ${i + 1}`} v={v} refresh={refresh} />
        ))}
      </div>
    </div>
  );
}
