import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import { useInvitation } from '@/contexts/InvitationContext';
import { renderCanvas, getTextBounds } from '@/lib/canvas-utils';
import { useDebounce } from '@/hooks/use-debounce';
import { Button } from '@/components/ui/button';
import { ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

/* ══════════════════════════════════════════════════════════════
   缩放架构 (v3 — GPU 合成层方案)
   ────────────────────────────────────────────────────────────
   • 画布 CSS 尺寸固定为 auto-fit 值，永不随 zoom 变化
   • 缩放通过 CSS transform: scale() 在 GPU 合成层完成 → 不触发 layout
   • Zoom Container 使用显式宽高匹配缩放后视觉效果 → overflow:auto 产生滚动条
   • 控制栏 shrink-0 固定在底部，永不参与缩放/滚动
   ══════════════════════════════════════════════════════════════ */

const MAX_DISPLAY_WIDTH = 500;
const MAX_DISPLAY_HEIGHT = 650;
const RULER_SIZE = 20;
const ZOOM_STEP = 0.15;
const ZOOM_MIN = 0.1;
const ZOOM_MAX = 2.5;

/** 自动计算 100% 缩放下的画布 CSS 显示宽度 */
function calcAutoDisplayWidth(cw: number, ch: number): number {
  if (!Number.isFinite(cw) || !Number.isFinite(ch) || cw <= 0 || ch <= 0) return 400;
  const scale = Math.min(MAX_DISPLAY_WIDTH / cw, MAX_DISPLAY_HEIGHT / ch);
  return Math.round(cw * scale);
}

export default function CanvasPreview() {
  const {
    currentCategory,
    effectiveTextStyle,
    previewName,
    updateTextStyle,
    getBackground,
    isLocked,
    showRuler,
    showGuideLines,
    canvasWidth,
    canvasHeight,
  } = useInvitation();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  // 拖拽样式面板时防抖 canvas 重绘 (150ms)，避免高频 GPU 渲染
  const debouncedTextStyle = useDebounce(effectiveTextStyle, 150);
  const [isDragging, setIsDragging] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const capturedPointerId = useRef<number | null>(null);

  /* ── 缩放（纯预览，不影响 context） ── */
  const [zoom, setZoom] = useState(1);
  const isZoomed = Math.abs(zoom - 1) > 0.001;

  useEffect(() => { setZoom(1); }, [canvasWidth, canvasHeight]);

  /* ── 画布 100% CSS 尺寸 ── */
  const autoDisplayWidth = calcAutoDisplayWidth(canvasWidth, canvasHeight);
  const autoDisplayHeight = canvasWidth > 0
    ? Math.round(autoDisplayWidth * (canvasHeight / canvasWidth))
    : autoDisplayWidth;

  /* ── 缩放后视觉效果尺寸（用于 Zoom Container 定宽定高 → 滚动条） ── */
  const { visualW, visualH, safeZoom } = useMemo(() => {
    const z = Number.isFinite(zoom) ? Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, zoom)) : 1;
    const vw = Math.round(autoDisplayWidth * z);
    const vh = Math.round(autoDisplayHeight * z);
    return {
      visualW: Number.isFinite(vw) && vw > 0 ? vw : autoDisplayWidth,
      visualH: Number.isFinite(vh) && vh > 0 ? vh : autoDisplayHeight,
      safeZoom: z,
    };
  }, [zoom, autoDisplayWidth, autoDisplayHeight]);

  /* ── Zoom Container 包含标尺栏 + 画布视觉区域 ── */
  const containerW = (showRuler ? RULER_SIZE : 0) + visualW;
  const containerH = (showRuler ? RULER_SIZE : 0) + visualH;

  /* ── 渲染画布（try-catch 防御 Chrome 翻译导致的 DOM 异常） ── */
  const render = useCallback(async () => {
    if (!canvasRef.current) return;
    try {
      const bg = getBackground(currentCategory);
      await renderCanvas(canvasRef.current, bg, previewName, debouncedTextStyle, canvasWidth, canvasHeight);
    } catch (e) {
      // Chrome 自动翻译可能在 render 期间修改了 DOM 导致异常；
      // 静默重试一次，避免白屏
      console.warn('[CanvasPreview] render failed, retrying:', e);
      try {
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        if (canvasRef.current) {
          const bg = getBackground(currentCategory);
          await renderCanvas(canvasRef.current, bg, previewName, debouncedTextStyle, canvasWidth, canvasHeight);
        }
      } catch (retryErr) {
        console.error('[CanvasPreview] retry also failed:', retryErr);
      }
    }
  }, [currentCategory, debouncedTextStyle, previewName, getBackground, canvasWidth, canvasHeight]);

  useEffect(() => { render(); }, [render]);

  /* ── 缩放操作 ── */
  const zoomIn = () => setZoom(z => Math.min(ZOOM_MAX, Math.round((z + ZOOM_STEP) * 100) / 100));
  const zoomOut = () => setZoom(z => Math.max(ZOOM_MIN, Math.round((z - ZOOM_STEP) * 100) / 100));
  const zoomReset = () => setZoom(1);

  /* ── 显示坐标 → 逻辑坐标 ── */
  const getDisplayScale = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return 1;
    // B12: 使用 canvas.width (buffer) 和 CSS 渲染大小直接计算，避免 getBoundingClientRect 双重缩放
    const cssWidth = canvas.clientWidth;
    const bufferWidth = canvas.width;
    if (cssWidth <= 0 || bufferWidth <= 0) return 1;
    return cssWidth / bufferWidth;
  }, []);

  /* ── 拖拽逻辑 ── */
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (isLocked) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scale = getDisplayScale();
    // visual coords → CSS coords → canvas logical coords
    const effectiveScale = scale * safeZoom;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / effectiveScale;
    const y = (e.clientY - rect.top) / effectiveScale;
    const bounds = getTextBounds(effectiveTextStyle, previewName);
    if (
      x >= bounds.x && x <= bounds.x + bounds.width &&
      y >= bounds.y && y <= bounds.y + bounds.height
    ) {
      setIsDragging(true);
      dragOffset.current = { x: x - bounds.x, y: y - bounds.y };
      capturedPointerId.current = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
    }
  }, [effectiveTextStyle, previewName, isLocked, getDisplayScale, safeZoom]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!isDragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const scale = getDisplayScale();
    const effectiveScale = scale * safeZoom;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / effectiveScale - dragOffset.current.x;
    const y = (e.clientY - rect.top) / effectiveScale - dragOffset.current.y;
    const clampedX = Math.max(0, Math.min(canvasWidth - 100, x));
    const clampedY = Math.max(0, Math.min(canvasHeight - effectiveTextStyle.fontSize, y));
    updateTextStyle({ posX: Math.round(clampedX), posY: Math.round(clampedY) });
  }, [isDragging, effectiveTextStyle.fontSize, updateTextStyle, getDisplayScale, safeZoom, canvasWidth, canvasHeight]);

  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
    // B41: 显式释放 pointer capture
    if (capturedPointerId.current !== null && canvasRef.current) {
      try {
        canvasRef.current.releasePointerCapture(capturedPointerId.current);
      } catch { /* 可能已被浏览器自动释放 */ }
      capturedPointerId.current = null;
    }
  }, []);

  // B41: 组件卸载时清理 pointer capture
  useEffect(() => {
    return () => {
      if (capturedPointerId.current !== null && canvasRef.current) {
        try {
          canvasRef.current.releasePointerCapture(capturedPointerId.current);
        } catch { /* ignore */ }
      }
    };
  }, []);

  /* ── 标尺刻度密度 ── */
  const rulerInterval = visualW > 350 ? 10 : visualW > 200 ? 20 : 40;

  /* ══════════════════════════════════════════════════════
     层 1：可滚动画布区域
     Zoom Container 用显式宽高匹配缩放后视觉尺寸；
     canvas 本身尺寸不变，缩放由 scale() 在 GPU 完成。
     ══════════════════════════════════════════════════════ */
  const canvasLayer = (
    <div
      className="flex items-center justify-center notranslate"
      translate="no"
      style={{
        minWidth: '100%',
        minHeight: '100%',
        padding: 16,
      }}
    >
      {/* Zoom Container — 显式宽高确保 overflow:auto 正确产生滚动条 */}
      <div style={{ position: 'relative', width: containerW, height: containerH }}>
        {/* ── 顶部水平标尺（不参与 scale） ── */}
        {showRuler && (
          <div
            className="absolute top-0 overflow-hidden bg-muted/60 border-b border-border flex items-end"
            style={{ left: RULER_SIZE, width: visualW, height: RULER_SIZE }}
          >
            {Array.from({ length: rulerInterval + 1 }, (_, i) => (
              <div
                key={i}
                className="absolute top-0 h-full border-l border-muted-foreground/20"
                style={{ left: `${(i / rulerInterval) * 100}%` }}
              >
                <span className="text-[8px] text-muted-foreground leading-none ml-0.5">
                  {Math.round((canvasWidth * i) / rulerInterval)}
                </span>
              </div>
            ))}
            <div className="absolute top-0 h-full border-l border-primary" style={{ left: '50%' }} />
          </div>
        )}

        {/* ── 左侧垂直标尺（不参与 scale） ── */}
        {showRuler && (
          <div
            className="absolute left-0 overflow-hidden bg-muted/60 border-r border-border"
            style={{ top: RULER_SIZE, width: RULER_SIZE, height: visualH }}
          >
            {Array.from({ length: rulerInterval + 1 }, (_, i) => (
              <div
                key={i}
                className="absolute left-0 w-full border-t border-muted-foreground/20"
                style={{ top: `${(i / rulerInterval) * 100}%` }}
              >
                <span className="text-[8px] text-muted-foreground leading-none block pl-0.5">
                  {Math.round((canvasHeight * i) / rulerInterval)}
                </span>
              </div>
            ))}
            <div className="absolute left-0 w-full border-t border-primary" style={{ top: '50%' }} />
          </div>
        )}

        {/* ── Scale Wrapper — 仅此层应用 transform:scale() ── */}
        <div
          style={{
            position: 'absolute',
            top: showRuler ? RULER_SIZE : 0,
            left: showRuler ? RULER_SIZE : 0,
            width: autoDisplayWidth,
            height: autoDisplayHeight,
            transform: `scale(${safeZoom})`,
            transformOrigin: 'top left',
            willChange: 'transform',
          }}
        >
          {/* Canvas 容器（边框/阴影/ring 随 scale 整体缩放） */}
          <div
            className={[
              'relative rounded-xl overflow-hidden border transition-all duration-200',
              isZoomed
                ? 'shadow-xl shadow-primary/15 border-primary/40 ring-2 ring-primary/20'
                : 'shadow-xl border-border',
            ].join(' ')}
          >
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              className={`block select-none ${
                isDragging ? 'ring-2 ring-primary ring-inset' : ''
              } ${isLocked ? 'cursor-default' : 'cursor-crosshair'}`}
              style={{ width: autoDisplayWidth, height: autoDisplayHeight }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
            />

            {/* 参考线 — 在 scale wrapper 内，随画布缩放 */}
            {showGuideLines && (
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute left-0 right-0 top-1/2 border-t border-dashed border-red-400/60" />
                <div className="absolute top-0 bottom-0 left-1/2 border-l border-dashed border-red-400/60" />
                <div className="absolute w-2 h-2 rounded-full bg-red-400/70 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
            )}
          </div>
        </div>

        {/* 缩放提示 — 在 Zoom Container 层级，不参与 scale */}
        {isZoomed && (
          <div
            className="absolute px-2 py-0.5 rounded-md glass-panel-sm text-primary-foreground text-[10px] font-medium leading-none pointer-events-none shadow-sm animate-in fade-in zoom-in-95 duration-150"
            style={{
              top: (showRuler ? RULER_SIZE : 0) + 8,
              right: 8,
            }}
          >
            预览缩放
          </div>
        )}
      </div>
    </div>
  );

  /* ══════════════════════════════════════════════════════
     层 2：固定控制栏（永远不缩放、不参与滚动）
     ══════════════════════════════════════════════════════ */
  const zoomPercent = Math.round(zoom * 100);

  const controlBar = (
    <div
      className="shrink-0 flex flex-col items-center gap-2 px-4 pt-2 pb-3 z-30"
    >
      {/* 缩放按钮组 — 固定宽度 176px，数字变化不改变容器尺寸 */}
      <div
        className={[
          'w-44 flex items-center justify-between rounded-lg px-1.5 py-1 transition-colors duration-200',
          isZoomed
            ? 'bg-primary/10 border border-primary/30 shadow-sm'
            : 'glass-panel-sm',
        ].join(' ')}
      >
        <Button
          variant="ghost"
          size="icon"
          type="button"
          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
          onClick={zoomOut}
          disabled={zoom <= ZOOM_MIN}
          title="缩小预览"
          aria-label="缩小预览"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </Button>

        <button
          type="button"
          onClick={zoomReset}
          className="flex-1 mx-1 py-0.5 text-xs font-mono rounded cursor-pointer bg-transparent border-none hover:bg-muted text-center"
          title="点击重置为 100%"
        >
          <span className={isZoomed ? 'text-primary font-semibold' : 'text-muted-foreground'}>
            {zoomPercent}%
          </span>
        </button>

        <Button
          variant="ghost"
          size="icon"
          type="button"
          className="h-7 w-7 shrink-0 text-muted-foreground hover:text-foreground"
          onClick={zoomIn}
          disabled={zoom >= ZOOM_MAX}
          title="放大预览"
          aria-label="放大预览"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </Button>

        {/* 始终占位，避免 isZoomed 变化时布局跳动 */}
        <Button
          variant="ghost"
          size="icon"
          type="button"
          className={[
            'h-7 w-7 shrink-0 transition-opacity duration-200',
            isZoomed
              ? 'text-primary hover:text-primary/80 hover:bg-primary/10 opacity-100'
              : 'opacity-0 pointer-events-none',
          ].join(' ')}
          onClick={zoomReset}
          title="重置为 100%"
          aria-label="重置缩放为 100%"
          tabIndex={isZoomed ? 0 : -1}
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* 状态提示 */}
      <p className="text-[11px] text-muted-foreground text-center leading-tight">
        {isZoomed ? (
          <span className="text-primary/80 font-medium">
            预览缩放模式 — 不影响实际设计尺寸
          </span>
        ) : isLocked ? (
          '文字已锁定居中，解锁后可拖拽调整'
        ) : (
          '拖拽画布上的姓名文字可调整位置'
        )}
        <span className="mx-1.5 opacity-30">|</span>
        <span className="opacity-60">{canvasWidth} × {canvasHeight} px</span>
      </p>
    </div>
  );

  return (
    <div className="flex flex-col flex-1 min-h-0">
      {/* 层 1：画布滚动视口 */}
      <div className="flex-1 min-h-0 overflow-auto">
        {canvasLayer}
      </div>

      {/* 层 2：控制栏 — shrink-0 永远不缩放 */}
      <div className="shrink-0 border-t border-border bg-background">
        {controlBar}
      </div>
    </div>
  );
}
