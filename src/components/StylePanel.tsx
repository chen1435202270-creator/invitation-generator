import { useState, useCallback, useEffect, useRef } from 'react';
import { useInvitation } from '@/contexts/InvitationContext';
import { FONT_GROUPS, WEIGHT_OPTIONS, getDynamicMaxFontSize } from '@/types/invitation';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { RotateCcw, Lock, Unlock, AlignCenter, Type, Palette, Move } from 'lucide-react';

/* ── 预设色板 ── */
const COLOR_SWATCHES = [
  '#ffffff', '#f8f9fa', '#e9ecef', '#dee2e6',
  '#000000', '#1a1a2e', '#16213e', '#0f3460',
  '#e63946', '#d90429', '#ef233c', '#c1121f',
  '#ffd166', '#ffca3a', '#f4a261', '#e76f51',
  '#2a9d8f', '#264653', '#287271', '#1b4332',
  '#f72585', '#b5179e', '#7209b7', '#560bad',
];

/* ── 字号预设快捷按钮 ── */
const SIZE_PRESETS = [
  { label: 'XS', value: 24 },
  { label: 'S',  value: 42 },
  { label: 'M',  value: 58 },
  { label: 'L',  value: 96 },
  { label: 'XL', value: 160 },
  { label: '2X', value: 280 },
];

/** B8: 延迟钳制 — 编辑时保留原始字符串，失焦时才约束范围 */
function NumberInput({
  value, onChange, min, max, disabled, ariaLabel,
}: {
  value: number; onChange: (v: number) => void;
  min: number; max: number; disabled?: boolean; ariaLabel?: string;
}) {
  const [raw, setRaw] = useState<string | null>(null);
  const prevValue = useRef(value);
  const display = raw !== null ? raw : String(value);

  useEffect(() => {
    if (value !== prevValue.current && raw !== null) setRaw(null);
    prevValue.current = value;
  }, [value, raw]);

  const commit = useCallback(() => {
    if (raw === null) return;
    const num = Number(raw);
    if (isNaN(num)) { setRaw(null); return; }
    const clamped = Math.max(min, Math.min(max, Math.round(num)));
    onChange(clamped);
    setRaw(null);
  }, [raw, onChange, min, max]);

  return (
    <input
      type="number" value={display}
      onChange={e => setRaw(e.target.value)} onBlur={commit}
      onKeyDown={e => { if (e.key === 'Enter') commit(); }}
      className="w-16 h-6 px-1.5 text-xs font-mono bg-secondary border border-border
        rounded-md text-foreground text-center focus:outline-none focus:ring-1 focus:ring-ring"
      min={min} max={max} disabled={disabled} aria-label={ariaLabel}
    />
  );
}

/* ── Section Header ── */
function SectionHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-2 mb-3 text-muted-foreground">
      <Icon className="w-3.5 h-3.5" />
      <span className="text-[11px] font-medium uppercase tracking-wider">{title}</span>
    </div>
  );
}

export default function StylePanel() {
  const {
    textStyle, updateTextStyle, resetTextStyle, centerTextStyle,
    isLocked, setIsLocked, canvasWidth, canvasHeight,
  } = useInvitation();

  const disabled = isLocked;
  const dynamicMaxFontSize = getDynamicMaxFontSize(canvasWidth, canvasHeight);
  const [centered, setCentered] = useState(false);

  return (
    <div className="glass-card-edge p-4 space-y-4">
      {/* ── Header Row ── */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">文字样式</h3>
        <div className="flex items-center gap-1.5">
          {/* 锁定 / 解锁 */}
          <Button
            variant={isLocked ? 'default' : 'outline'}
            size="sm" type="button"
            onClick={() => setIsLocked(!isLocked)}
            className={[
              'gap-1 text-xs h-7 px-2.5 rounded-lg transition-all duration-200',
              isLocked ? 'shadow-sm shadow-primary/25' : '',
            ].join(' ')}
          >
            {isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
            {isLocked ? '已锁定' : '已解锁'}
          </Button>
          {/* 恢复默认 */}
          <Button
            variant="ghost" size="sm" type="button"
            onClick={resetTextStyle} disabled={disabled}
            className="gap-1 text-xs text-muted-foreground hover:text-foreground h-7 px-2.5 rounded-lg"
          >
            <RotateCcw className="w-3 h-3" />恢复默认
          </Button>
        </div>
      </div>

      {/* ── 锁定提示 ── */}
      {isLocked && (
        <div className="px-3 py-2 rounded-lg bg-primary/8 border border-primary/20 text-xs text-muted-foreground">
          🔒 文字样式已锁定，位置自动居中。解锁后即可自由调整。
        </div>
      )}

      {/* ── 实时预览区 ── */}
      <div
        className={[
          'relative overflow-hidden rounded-xl border border-border/60',
          'bg-gradient-to-br from-background to-secondary/30',
          disabled ? 'opacity-40' : '',
        ].join(' ')}
      >
        <div className="flex items-center justify-center py-3 px-4 min-h-[44px]">
          <span
            style={{
              fontFamily: textStyle.fontFamily,
              fontSize: `${Math.min(Math.max(textStyle.fontSize, 12), 72)}px`,
              fontWeight: textStyle.fontWeight,
              color: textStyle.color,
              lineHeight: 1.2,
            }}
            className="select-none"
          >
            示例文字
          </span>
        </div>
        <div className="absolute bottom-1.5 right-2.5 text-[10px] text-muted-foreground/50 font-mono">
          {textStyle.fontWeight} · {textStyle.fontSize}px
        </div>
      </div>

      {/* ── 居中到画面中心（高亮操作） ── */}
      <Button
        variant="ghost" size="sm" type="button"
        onClick={() => { centerTextStyle(); setCentered(true); setTimeout(() => setCentered(false), 800); }}
        className={[
          'w-full gap-2 text-xs h-9 rounded-xl transition-all duration-200',
          'bg-gradient-to-r from-primary/12 via-primary/8 to-primary/12',
          'border border-primary/50 hover:border-primary hover:ring-1 hover:ring-primary/30',
          'text-primary font-medium hover:text-primary-foreground',
          centered
            ? 'bg-primary/20 border-primary/70 shadow-[0_0_20px_rgba(59,130,246,0.25)] ring-2 ring-primary/20'
            : '',
        ].join(' ')}
        title="将文字精确居中到画面中心"
      >
        <span className={[
          'inline-flex items-center justify-center w-5 h-5 rounded-md transition-all',
          centered ? 'bg-primary text-primary-foreground' : 'bg-primary/10 text-primary',
        ].join(' ')}>
          <AlignCenter className="w-3.5 h-3.5" />
        </span>
        居中到画面中心
      </Button>

      {/* ═══════════ 排版 ═══════════ */}
      <SectionHeader icon={Type} title="排版" />
      <div className={['space-y-3', disabled && 'opacity-50 pointer-events-none'].join(' ')}>
        {/* 字体 + 粗细 并排 */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <Label className="text-[11px] text-muted-foreground mb-1.5 block">字体</Label>
            <Select value={textStyle.fontFamily} onValueChange={v => updateTextStyle({ fontFamily: v })} disabled={disabled}>
              <SelectTrigger className="h-8 text-xs bg-secondary border-border rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {FONT_GROUPS.map(group => (
                  <SelectGroup key={group.label}>
                    <SelectLabel className="text-[11px] font-normal text-muted-foreground/70 px-2 py-1">
                      {group.label}
                    </SelectLabel>
                    {group.options.map(f => (
                      <SelectItem key={f.value} value={f.value} className="text-xs" style={{ fontFamily: f.value }}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-[11px] text-muted-foreground mb-1.5 block">粗细</Label>
            <Select value={textStyle.fontWeight} onValueChange={v => updateTextStyle({ fontWeight: v })} disabled={disabled}>
              <SelectTrigger className="h-8 text-xs bg-secondary border-border rounded-lg">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WEIGHT_OPTIONS.map(w => (
                  <SelectItem key={w.value} value={w.value}>{w.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 字体大小 */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label className="text-[11px] text-muted-foreground">字体大小</Label>
            <NumberInput
              value={textStyle.fontSize} onChange={v => updateTextStyle({ fontSize: v })}
              min={12} max={dynamicMaxFontSize} disabled={disabled} ariaLabel="字体大小"
            />
          </div>
          <Slider
            value={[textStyle.fontSize]} onValueChange={([v]) => updateTextStyle({ fontSize: v })}
            min={12} max={dynamicMaxFontSize} step={1}
            className="py-1" disabled={disabled}
          />
          {/* 字号快捷预设 */}
          <div className="flex items-center gap-0.5 mt-2">
            {SIZE_PRESETS.map(p => {
              const isActive = textStyle.fontSize === p.value;
              return (
                <button
                  key={p.label}
                  type="button"
                  disabled={disabled}
                  onClick={() => updateTextStyle({ fontSize: p.value })}
                  className={[
                    'flex-1 h-7 rounded-md border transition-all duration-150',
                    'flex items-center justify-center gap-0.5',
                    isActive
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-secondary border-border text-muted-foreground hover:text-foreground hover:border-primary/30',
                    disabled && 'opacity-50',
                  ].join(' ')}
                >
                  <span className="text-[10px] font-semibold leading-none">{p.label}</span>
                  <span className="text-[9px] opacity-50 font-mono leading-none">{p.value}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ═══════════ 布局 ═══════════ */}
      <SectionHeader icon={Move} title="布局" />
      <div className={['space-y-3', disabled && 'opacity-50 pointer-events-none'].join(' ')}>
        {/* 水平位置 */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label className="text-[11px] text-muted-foreground">水平位置 X</Label>
            <NumberInput
              value={textStyle.posX} onChange={v => updateTextStyle({ posX: v })}
              min={0} max={canvasWidth} disabled={disabled} ariaLabel="水平位置"
            />
          </div>
          <Slider
            value={[textStyle.posX]} onValueChange={([v]) => updateTextStyle({ posX: v })}
            min={0} max={canvasWidth} step={1}
            className="py-1" disabled={disabled}
          />
        </div>

        {/* 垂直位置 */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <Label className="text-[11px] text-muted-foreground">垂直位置 Y</Label>
            <NumberInput
              value={textStyle.posY} onChange={v => updateTextStyle({ posY: v })}
              min={0} max={canvasHeight} disabled={disabled} ariaLabel="垂直位置"
            />
          </div>
          <Slider
            value={[textStyle.posY]} onValueChange={([v]) => updateTextStyle({ posY: v })}
            min={0} max={canvasHeight} step={1}
            className="py-1" disabled={disabled}
          />
        </div>
      </div>

      {/* ═══════════ 颜色 ═══════════ */}
      <SectionHeader icon={Palette} title="颜色" />
      <div className={['space-y-3', disabled && 'opacity-50 pointer-events-none'].join(' ')}>
        {/* 颜色选择器 + hex 输入 */}
        <div className="flex items-center gap-2.5">
          <div className="relative shrink-0">
            <div
              className="w-9 h-9 rounded-xl border-2 border-border shadow-sm overflow-hidden"
              style={{ backgroundColor: textStyle.color }}
            >
              <input
                type="color" value={textStyle.color}
                onChange={e => updateTextStyle({ color: e.target.value })}
                className="w-full h-full opacity-0 cursor-pointer"
                disabled={disabled}
              />
            </div>
          </div>
          <input
            type="text" value={textStyle.color}
            onChange={e => {
              const val = e.target.value;
              if (/^#[0-9A-Fa-f]{6}$/.test(val) || val === '' || /^#?[0-9A-Fa-f]{0,5}$/.test(val)) {
                updateTextStyle({ color: val });
              }
            }}
            className="flex-1 h-9 px-2.5 text-xs font-mono bg-secondary border border-border
              rounded-lg text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
            placeholder="#ffffff" disabled={disabled}
          />
        </div>

        {/* 预设色板 */}
        <div className="flex flex-wrap gap-1.5">
          {COLOR_SWATCHES.map(c => {
            const isActive = textStyle.color.toLowerCase() === c.toLowerCase();
            return (
              <button
                key={c} type="button" disabled={disabled}
                onClick={() => updateTextStyle({ color: c })}
                className={[
                  'w-7 h-7 rounded-lg border-2 transition-all duration-150',
                  isActive
                    ? 'border-primary scale-110 shadow-md shadow-primary/20 ring-1 ring-primary/30'
                    : 'border-transparent hover:scale-110 hover:shadow-sm',
                  disabled && 'opacity-50',
                ].join(' ')}
                style={{ backgroundColor: c }}
                title={c}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
