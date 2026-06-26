import { DEFAULT_CANVAS_WIDTH, DEFAULT_CANVAS_HEIGHT } from '@/types/invitation';
import type { TextStyle } from '@/types/invitation';
import { quoteFontFamily, waitForFont } from './font-utils';

/** 加载图片（始终使用 crossOrigin='anonymous'，避免画布污染导致 toBlob SecurityError） */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`无法加载图片: ${src}`));
    img.src = src;
  });
}

/**
 * 检测背景源是否为 CSS 渐变字符串
 * 格式：linear-gradient(ANGLEdeg, #COLOR1, #COLOR2, #COLOR3)
 */
function isGradientString(src: string): boolean {
  return /^linear-gradient\(/.test(src);
}

/**
 * 检测背景源是否为纯色 hex 值（#RRGGBB 或 #RRGGBBAA）
 */
function isSolidColor(src: string): boolean {
  return /^#[0-9a-fA-F]{6}(?:[0-9a-fA-F]{2})?$/.test(src);
}

/**
 * 纯色背景填充
 */
function drawSolidBackground(
  ctx: CanvasRenderingContext2D,
  color: string,
  canvasWidth: number,
  canvasHeight: number,
) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // 极其克制的微光装饰环（暗色背景下几乎不可见）
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(canvasWidth / 2, canvasHeight / 2, Math.min(canvasWidth, canvasHeight) * 0.1, 0, Math.PI * 2);
  ctx.stroke();
}

/**
 * 解析 CSS 渐变字符串并在 Canvas 上绘制
 * 支持格式：linear-gradient(ANGLEdeg, #RRGGBB, #RRGGBB, ...)
 */
function drawGradientBackground(
  ctx: CanvasRenderingContext2D,
  gradientStr: string,
  canvasWidth: number,
  canvasHeight: number,
): boolean {
  // 支持 hex 和 rgba() 颜色格式，正确处理 rgba 中的嵌套括号
  const match = gradientStr.match(/^linear-gradient\((\d+)deg,\s*(.+)\)$/);
  if (!match) return false;

  const angle = parseFloat(match[1]);
  // 按逗号分割颜色值，但要跳过 rgba() 内部的逗号
  const rawStops = match[2];
  const colorStops: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of rawStops) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) {
      colorStops.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) colorStops.push(current.trim());

  if (colorStops.length < 2) return false;

  // 将 CSS 角度转换为 Canvas 坐标系 (x1,y1)-(x2,y2)
  // CSS: 0deg = bottom→top, angle 顺时针
  // Canvas: 用弧度计算方向
  const radians = ((angle - 90) * Math.PI) / 180;
  const dx = Math.cos(radians) * Math.hypot(canvasWidth, canvasHeight);
  const dy = Math.sin(radians) * Math.hypot(canvasWidth, canvasHeight);

  // 渐变线从画布中心扩展
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;
  const x1 = cx - dx / 2;
  const y1 = cy - dy / 2;
  const x2 = cx + dx / 2;
  const y2 = cy + dy / 2;

  const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
  colorStops.forEach((color, i) => {
    gradient.addColorStop(i / (colorStops.length - 1), color);
  });

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // 微光装饰圆环（暗色渐变下更克制的透明度）
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(canvasWidth, canvasHeight) * 0.1, 0, Math.PI * 2);
  ctx.stroke();

  return true;
}

/** 绘制暗色 fallback 背景（网络图片加载失败时使用） */
function drawFallbackBackground(ctx: CanvasRenderingContext2D, canvasWidth: number, canvasHeight: number) {
  const gradient = ctx.createLinearGradient(0, 0, canvasWidth, canvasHeight);
  gradient.addColorStop(0, '#141824');
  gradient.addColorStop(0.5, '#1C2030');
  gradient.addColorStop(1, '#141824');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);

  // 微光装饰圆环
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(canvasWidth / 2, canvasHeight / 2, Math.min(canvasWidth, canvasHeight) * 0.1, 0, Math.PI * 2);
  ctx.stroke();
}

/** 渲染画布（支持动态尺寸，自动检测纯色 / 渐变 / 图片） */
export async function renderCanvas(
  canvas: HTMLCanvasElement,
  bgSrc: string,
  name: string,
  style: TextStyle,
  canvasWidth: number = DEFAULT_CANVAS_WIDTH,
  canvasHeight: number = DEFAULT_CANVAS_HEIGHT,
): Promise<void> {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = canvasWidth;
  canvas.height = canvasHeight;

  // 纯色背景（最优先：hex 色值，无任何网络请求）
  if (isSolidColor(bgSrc)) {
    drawSolidBackground(ctx, bgSrc, canvasWidth, canvasHeight);
  }
  // CSS 渐变（兼容旧数据）
  else if (isGradientString(bgSrc)) {
    try {
      if (!drawGradientBackground(ctx, bgSrc, canvasWidth, canvasHeight)) {
        drawFallbackBackground(ctx, canvasWidth, canvasHeight);
      }
    } catch {
      drawFallbackBackground(ctx, canvasWidth, canvasHeight);
    }
  } else {
    // 传统图片 URL
    try {
      const bgImg = await loadImage(bgSrc);
      ctx.drawImage(bgImg, 0, 0, canvasWidth, canvasHeight);
    } catch {
      drawFallbackBackground(ctx, canvasWidth, canvasHeight);
    }
  }

  // 绘制文字
  if (name) {
    // 等待字体加载（离线时最多等 3 秒即回退系统字体）
    await waitForFont(style.fontFamily, style.fontWeight, style.fontSize);

    ctx.save();
    ctx.font = `${style.fontWeight} ${style.fontSize}px ${quoteFontFamily(style.fontFamily)}`;
    ctx.fillStyle = style.color;
    ctx.textBaseline = 'top';
    ctx.fillText(name, style.posX, style.posY);
    ctx.restore();
  }
}

/** 导出单张图片 */
export async function exportSingleImage(
  bgSrc: string,
  name: string,
  style: TextStyle,
  canvasWidth: number = DEFAULT_CANVAS_WIDTH,
  canvasHeight: number = DEFAULT_CANVAS_HEIGHT,
): Promise<Blob> {
  const offscreen = document.createElement('canvas');
  await renderCanvas(offscreen, bgSrc, name, style, canvasWidth, canvasHeight);
  return new Promise((resolve, reject) => {
    offscreen.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('导出失败'));
    }, 'image/png');
  });
}

/** 下载单张图片 */
export async function downloadSingle(
  bgSrc: string,
  name: string,
  style: TextStyle,
  canvasWidth: number = DEFAULT_CANVAS_WIDTH,
  canvasHeight: number = DEFAULT_CANVAS_HEIGHT,
): Promise<void> {
  const blob = await exportSingleImage(bgSrc, name, style, canvasWidth, canvasHeight);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `邀请函_${name}.png`;
  a.click();
  URL.revokeObjectURL(url);
}

// 获取文字边界框（用于拖拽检测）
export function getTextBounds(style: TextStyle, name: string) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return { x: style.posX, y: style.posY, width: 200, height: style.fontSize };

  ctx.font = `${style.fontWeight} ${style.fontSize}px ${quoteFontFamily(style.fontFamily)}`;
  const metrics = ctx.measureText(name || '示例姓名');
  const width = metrics.width;
  const height = style.fontSize * 1.2;

  return {
    x: style.posX,
    y: style.posY,
    width,
    height,
  };
}