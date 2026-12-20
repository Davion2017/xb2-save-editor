import { useCallback, useMemo, useRef, useState } from 'react';
import {
  XC2Save,
  XC2Save150,
  XC2SaveIra,
  XC2SaveSerialization,
  isXC2SaveIra,
  isXC2Save150,
} from '@xc2/core';
import { MiscTab } from './tabs/MiscTab';
import { DriversTab } from './tabs/DriversTab';
import { BladesTab } from './tabs/BladesTab';
import { ItemsTab } from './tabs/ItemsTab';
import { FlagsTab } from './tabs/FlagsTab';
import { MapTab } from './tabs/MapTab';
import { MercTab } from './tabs/MercTab';
import { TigerTab } from './tabs/TigerTab';
import { EventsTab } from './tabs/EventsTab';
import { RawTab } from './tabs/RawTab';
import { initialLang, changeLang } from './lang';
import { SAVE_TEMPLATES } from './templates';

type TabKey =
  | 'misc'
  | 'drivers'
  | 'blades'
  | 'items'
  | 'flags'
  | 'map'
  | 'merc'
  | 'tiger'
  | 'events'
  | 'raw';

export function App() {
  const [save, setSave] = useState<XC2Save | null>(null);
  const [fileName, setFileName] = useState('');
  const [tab, setTab] = useState<TabKey>('misc');
  const [, setTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [compress, setCompress] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  const loadBytes = useCallback((bytes: Uint8Array, name: string) => {
    try {
      const s = XC2SaveSerialization.deserialize(bytes);
      setSave(s);
      setFileName(name);
      setTab('misc');
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const loadFile = useCallback(
    async (file: File) => {
      try {
        const buf = await file.arrayBuffer();
        loadBytes(new Uint8Array(buf), file.name);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [loadBytes],
  );

  const saveFile = useCallback(() => {
    if (!save) return;
    try {
      const out = XC2SaveSerialization.serialize(save, compress);
      const blob = new Blob([out as unknown as BlobPart], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isXC2SaveIra(save) ? 'irasavefile.sav' : 'bf2savefile.sav';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [save, compress]);

  const typeLabel = useMemo(() => {
    if (!save) return '';
    if (isXC2SaveIra(save)) return '伊拉 ~ 黄金之国';
    if (isXC2Save150(save)) return '本体 1.5.0+（含 3.0.0）';
    return '本体 1.5.0 之前';
  }, [save]);

  const tabs: { key: TabKey; label: string }[] = [
    { key: 'misc', label: '杂项' },
    { key: 'drivers', label: '角色' },
    { key: 'blades', label: '异刃' },
    { key: 'items', label: '道具' },
    { key: 'flags', label: '游戏标志' },
    { key: 'map', label: '地图' },
    { key: 'merc', label: '佣兵团' },
    { key: 'tiger', label: 'Tiger! Tiger!' },
    { key: 'events', label: '事件' },
    { key: 'raw', label: '原始数据' },
  ];

  return (
    <div
      className="app"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const f = e.dataTransfer.files?.[0];
        if (f) void loadFile(f);
      }}
    >
      <header className="topbar">
        <div className="brand">
          <div className="logo">XC2</div>
          <div>
            <h1>XC2 存档编辑器</h1>
            <p>XC2SaveNETThingy 网页版 — 《异度神剑 2》与《黄金之国伊拉》存档编辑器</p>
          </div>
        </div>
        <div className="actions">
          <label className="lang-select">
            <span>语言</span>
            <select value={initialLang} onChange={(e) => changeLang(e.target.value as 'CN' | 'EN')}>
              <option value="CN">中文</option>
              <option value="EN">English</option>
            </select>
          </label>
          <input
            ref={fileInput}
            type="file"
            accept=".sav,.bin,application/octet-stream"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadFile(f);
              e.target.value = '';
            }}
          />
          <button className="primary" onClick={() => fileInput.current?.click()}>
            加载存档文件…
          </button>
          <label className="template-select">
            <span>加载模板</span>
            <select
              value=""
              onChange={(e) => {
                const tpl = SAVE_TEMPLATES.find((t) => t.file === e.target.value);
                if (!tpl) return;
                void (async () => {
                  try {
                    const res = await fetch(tpl.file);
                    if (!res.ok) throw new Error(`无法加载模板（HTTP ${res.status}）`);
                    const bytes = new Uint8Array(await res.arrayBuffer());
                    loadBytes(bytes, tpl.file.split('/').pop() ?? tpl.name);
                  } catch (err) {
                    setError(err instanceof Error ? err.message : String(err));
                  }
                })();
                e.target.value = '';
              }}
            >
              <option value="">选择默认存档模板…</option>
              {SAVE_TEMPLATES.map((t) => (
                <option key={t.file} value={t.file} title={t.description}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {save && (
            <>
              <label className="check inline">
                <input type="checkbox" checked={compress} onChange={(e) => setCompress(e.target.checked)} />
                <span>压缩输出</span>
              </label>
              <button className="primary" onClick={saveFile}>
                存档另存为…
              </button>
            </>
          )}
        </div>
      </header>

      {dragging && <div className="drop-overlay">松开以加载存档</div>}

      {error && (
        <div className="error-box" role="alert">
          <div>
            <strong>错误</strong>
            <pre>{error}</pre>
          </div>
          <button onClick={() => setError(null)}>关闭</button>
        </div>
      )}

      {!save ? (
        <main className="landing">
          <div className="dropzone" onClick={() => fileInput.current?.click()}>
            <h2>加载存档开始编辑</h2>
            <p>
              将 <code>bf2savefile.sav</code>（本体）或 <code>irasavefile.sav</code>（伊拉）拖放到这里，或点击选择文件。
            </p>
            <p className="muted">
              支持本体 1.5.0 之前、1.5.0+（含 3.0.0）与伊拉存档，支持压缩（CMP 头 + zlib）和未压缩格式。所有处理均在本地浏览器内完成，存档不会上传。
            </p>
          </div>
          <div className="templates-card">
            <h3>默认存档模板</h3>
            <p className="muted small">
              项目自带以下存档文件，可直接加载作为参考或编辑起点。模板位于 <code>templates/</code> 目录。
            </p>
            <div className="template-list">
              {SAVE_TEMPLATES.map((t) => (
                <button
                  key={t.file}
                  className="template-btn"
                  title={t.description}
                  onClick={async () => {
                    try {
                      const res = await fetch(t.file);
                      if (!res.ok) throw new Error(`无法加载模板（HTTP ${res.status}）`);
                      const bytes = new Uint8Array(await res.arrayBuffer());
                      loadBytes(bytes, t.file.split('/').pop() ?? t.name);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : String(err));
                    }
                  }}
                >
                  <strong>{t.name}</strong>
                  <span>{t.description}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="warning">
            <strong>⚠ 修改前请务必备份存档！</strong>写入游戏无法预期的数值可能导致异常或崩溃。
          </div>
        </main>
      ) : (
        <>
          <div className="statusbar">
            <span className="badge">{typeLabel}</span>
            <span className="file-name" title={fileName}>
              {fileName}
            </span>
            <span className="mono">{(save.toRawData().length / 1024).toFixed(1)} KiB</span>
            <span className="mono">金钱 {save.money}</span>
            <span className="mono">游戏时间 {save.playTime.toString()}</span>
            <span className="spacer" />
            <span className="muted small">修改仅保存在内存中；请使用“存档另存为…”下载。</span>
          </div>
          <nav className="tabs">
            {tabs.map((t) => (
              <button key={t.key} className={tab === t.key ? 'tab active' : 'tab'} onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            ))}
          </nav>
          <main className="content">
            {tab === 'misc' && <MiscTab save={save} refresh={refresh} />}
            {tab === 'drivers' && <DriversTab save={save} refresh={refresh} />}
            {tab === 'blades' && <BladesTab save={save} refresh={refresh} />}
            {tab === 'items' && <ItemsTab box={save.itemBox} refresh={refresh} />}
            {tab === 'flags' && <FlagsTab flags={save.flags} refresh={refresh} />}
            {tab === 'map' && <MapTab save={save} refresh={refresh} />}
            {tab === 'merc' && <MercTab save={save} refresh={refresh} />}
            {tab === 'tiger' && <TigerTab save={save} refresh={refresh} />}
            {tab === 'events' && <EventsTab save={save} refresh={refresh} />}
            {tab === 'raw' && <RawTab save={save} />}
          </main>
        </>
      )}
      <footer className="footer">
        移植自 XC2SaveNETThingy（C# / WinForms）。核心库：<code>@xc2/core</code>。数据表由原版 <code>XC2Data.db</code> 生成。
      </footer>
    </div>
  );
}
