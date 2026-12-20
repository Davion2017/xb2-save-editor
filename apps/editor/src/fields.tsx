import { useEffect, useMemo, useRef, useState } from 'react';

export function NumField(props: {
  label: string;
  value: number | bigint;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  wide?: boolean;
  hint?: string;
}) {
  const { label, value, onChange, min = 0, max = 0xffffffff, step = 1, disabled, wide, hint } = props;
  const clamp = (raw: number) => {
    if (!Number.isFinite(raw)) return min;
    let v = Math.trunc(raw);
    if (v < min) v = min;
    if (v > max) v = max;
    return v;
  };
  return (
    <label className={wide ? 'field wide' : 'field'} title={hint}>
      <span>{label}</span>
      <input
        type="number"
        value={typeof value === 'bigint' ? Number(value) : value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(e) => onChange(clamp(Number(e.target.value)))}
      />
    </label>
  );
}

export function FloatField(props: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  disabled?: boolean;
}) {
  return (
    <label className="field" title={props.label}>
      <span>{props.label}</span>
      <input
        type="number"
        step="any"
        value={Number.isFinite(props.value) ? props.value : 0}
        disabled={props.disabled}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (Number.isFinite(v)) props.onChange(v);
        }}
      />
    </label>
  );
}

export function Check(props: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={props.value}
        disabled={props.disabled}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

export function SelectField(props: {
  label: string;
  value: number;
  options: { id: number; name: string }[];
  onChange: (v: number) => void;
  disabled?: boolean;
  wide?: boolean;
}) {
  const { label, value, options, onChange, disabled, wide } = props;
  const found = options.some((o) => o.id === value);
  return (
    <label className={wide ? 'field wide' : 'field'}>
      <span>{label}</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {!found && <option value={value}>[{value}]（未知）</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Group(props: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <fieldset className={'group ' + (props.className ?? '')}>
      <legend>{props.title}</legend>
      <div className="group-body">{props.children}</div>
    </fieldset>
  );
}

export function ByteArrayField(props: {
  label: string;
  value: Uint8Array;
  onChange: (v: Uint8Array) => void;
  disabled?: boolean;
}) {
  const hex = Array.from(props.value, (b) => b.toString(16).padStart(2, '0')).join(' ');
  return (
    <label className="field wide" title={props.label}>
      <span>{props.label}</span>
      <input
        type="text"
        value={hex}
        disabled={props.disabled}
        onChange={(e) => {
          const parts = e.target.value.trim().split(/\s+/).filter(Boolean);
          const out = new Uint8Array(props.value.length);
          for (let i = 0; i < out.length; i++) {
            const p = parts[i];
            out[i] = p ? Math.max(0, Math.min(255, parseInt(p, 16) || 0)) : 0;
          }
          props.onChange(out);
        }}
      />
    </label>
  );
}

export function SectionTitle(props: { children: React.ReactNode }) {
  return <h3 className="section-title">{props.children}</h3>;
}

export function Info(props: { children: React.ReactNode }) {
  return <p className="info">{props.children}</p>;
}

export function SearchSelect(props: {
  value: number;
  options: { id: number; name: string }[];
  onChange: (id: number) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  const { value, options, onChange, placeholder = '搜索…', disabled } = props;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [rect, setRect] = useState<{ left: number; top: number; width: number; maxHeight: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const current = useMemo(() => options.find((o) => o.id === value), [options, value]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (o) => o.name.toLowerCase().includes(q) || String(o.id) === q || o.name.includes(query.trim()),
    );
  }, [options, query]);

  const updateRect = () => {
    const r = inputRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = Math.min(Math.max(r.width, 260), window.innerWidth - 16);
    const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
    const spaceBelow = window.innerHeight - r.bottom - 8;
    const spaceAbove = r.top - 8;
    const openUp = spaceBelow < 200 && spaceAbove > spaceBelow;
    const maxHeight = Math.max(120, Math.min(300, openUp ? spaceAbove : spaceBelow));
    const top = openUp ? Math.max(8, r.top - maxHeight - 2) : r.bottom + 2;
    setRect({ left, top, width, maxHeight });
  };

  useEffect(() => {
    if (!open) return;
    const onDocMouseDown = (e: MouseEvent) => {
      const t = e.target as Node | null;
      if (t && (inputRef.current?.contains(t) || menuRef.current?.contains(t))) return;
      setOpen(false);
      setQuery('');
    };
    const onScroll = (e: Event) => {
      // Scrolling inside the dropdown menu must not close it.
      const t = e.target as Node | null;
      if (t && menuRef.current?.contains(t)) return;
      // Reposition when the page or a table scrolls; close only if input left the viewport.
      const r = inputRef.current?.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight) {
        setOpen(false);
        setQuery('');
        return;
      }
      updateRect();
    };
    document.addEventListener('mousedown', onDocMouseDown);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', updateRect);
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', updateRect);
    };
  }, [open]);

  const openMenu = () => {
    if (disabled) return;
    updateRect();
    setOpen(true);
    setQuery('');
  };

  const selectOption = (id: number) => {
    onChange(id);
    setOpen(false);
    setQuery('');
  };

  return (
    <div className="search-select">
      <input
        ref={inputRef}
        type="text"
        value={open ? query : current?.name ?? `[${value}]（未知）`}
        placeholder={placeholder}
        disabled={disabled}
        onFocus={openMenu}
        onClick={() => {
          if (!open) openMenu();
        }}
        onChange={(e) => {
          if (!open) openMenu();
          setQuery(e.target.value);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
            setQuery('');
            inputRef.current?.blur();
          } else if (e.key === 'Enter' && open && filtered.length > 0) {
            selectOption(filtered[0].id);
            inputRef.current?.blur();
          }
        }}
      />
      {open && rect && (
        <div
          ref={menuRef}
          className="search-select-menu"
          style={{
            position: 'fixed',
            left: rect.left,
            top: rect.top,
            width: rect.width,
            maxHeight: rect.maxHeight,
            zIndex: 2000,
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {filtered.length === 0 && <div className="search-select-empty">无匹配项</div>}
          {filtered.slice(0, 300).map((o) => (
            <div
              key={o.id}
              className={'search-select-option' + (o.id === value ? ' selected' : '')}
              onMouseDown={(e) => {
                // Keep focus on the input and keep the menu open until click fires
                e.preventDefault();
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                selectOption(o.id);
              }}
            >
              {o.name}
            </div>
          ))}
          {filtered.length > 300 && (
            <div className="search-select-empty">还有 {filtered.length - 300} 项，请输入关键词缩小范围</div>
          )}
        </div>
      )}
    </div>
  );
}
