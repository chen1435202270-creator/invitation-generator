// 类目定义
export type CategoryId = string;

export interface Category {
  id: CategoryId;
  label: string;
  defaultBg: string;
}

/** 用户自定义类目 */
export interface CustomCategory {
  id: string;
  label: string;
  backgroundUrl: string;
  createdAt: number;
}

/** 统一展示的类目（内置 + 自定义） */
export interface DisplayCategory {
  id: string;
  label: string;
  defaultBg?: string;
  isBuiltin: boolean;
}

/** 判断是否为内置类目 */
export function isBuiltinCategory(id: string): boolean {
  return ['main', 'consumer', 'vehicle', 'ai-hardware', 'embodied'].includes(id);
}

// 文字样式
export interface TextStyle {
  fontSize: number;
  posX: number;
  posY: number;
  color: string;
  fontFamily: string;
  fontWeight: string;
}

// 画布默认尺寸（9:16 竖版邀请函），上传自定义底图后自动匹配图片实际尺寸
export const DEFAULT_CANVAS_WIDTH = 1080;
export const DEFAULT_CANVAS_HEIGHT = 1920;

/** 保留向后兼容别名 */
export const CANVAS_WIDTH = DEFAULT_CANVAS_WIDTH;
export const CANVAS_HEIGHT = DEFAULT_CANVAS_HEIGHT;

/* ══════════════════════════════════════════════════════════════
   动态字体大小计算 (v2 — 响应式比例系统)
   ────────────────────────────────────────────────────────────
   替代固定 1080×1920 基准，基于当前画布的较短边按比例计算：
   • 默认字体 = 较短边 × 5.4%  → 1080px 时为 58px
   • 最大字体 = 较短边 × 55%   → 1080px 时为 594px
   保证任意尺寸模板下文字的视觉比例和可读性标准一致。
   ══════════════════════════════════════════════════════════════ */

/** 默认字体大小占画布较短边的比例（5.4%） */
export const FONT_SIZE_RATIO = 0.054;
/** 最大字体大小占画布较短边的比例（55%） */
export const MAX_FONT_SIZE_RATIO = 0.55;
/** 绝对安全下限，防止极小画布下文字不可见 */
const MIN_FONT_SIZE_ABSOLUTE = 10;
/** 绝对安全上限，防止极大画布下超出浏览器渲染能力 */
const MAX_FONT_SIZE_ABSOLUTE = 2000;

/** 动态计算默认字体大小（基于画布较短边比例） */
export function getDynamicFontSize(canvasWidth: number, canvasHeight: number): number {
  const shorter = Math.min(canvasWidth, canvasHeight);
  return Math.max(MIN_FONT_SIZE_ABSOLUTE, Math.min(MAX_FONT_SIZE_ABSOLUTE, Math.round(shorter * FONT_SIZE_RATIO)));
}

/** 动态计算最大字体大小（基于画布较短边比例，含绝对边界保护） */
export function getDynamicMaxFontSize(canvasWidth: number, canvasHeight: number): number {
  const shorter = Math.min(canvasWidth, canvasHeight);
  return Math.max(200, Math.min(MAX_FONT_SIZE_ABSOLUTE, Math.round(shorter * MAX_FONT_SIZE_RATIO)));
}

/** 动态画布尺寸 */
export interface CanvasDimensions {
  width: number;
  height: number;
}

/** 画布中心点坐标（默认值） */
export const CANVAS_CENTER_X = CANVAS_WIDTH / 2;
export const CANVAS_CENTER_Y = CANVAS_HEIGHT / 2;

import { quoteFontFamily } from '@/lib/font-utils';

/** 计算文字居中的位置（支持动态画布尺寸） */
let _measureCanvas: HTMLCanvasElement | null = null;
function getMeasureContext(): CanvasRenderingContext2D | null {
  if (!_measureCanvas) {
    _measureCanvas = document.createElement('canvas');
  }
  return _measureCanvas.getContext('2d');
}

export function getCenterPosition(
  name: string,
  style: TextStyle,
  canvasWidth: number = CANVAS_WIDTH,
  canvasHeight: number = CANVAS_HEIGHT,
): { posX: number; posY: number } {
  const ctx = getMeasureContext();
  if (!ctx) return { posX: canvasWidth / 2, posY: canvasHeight / 2 };

  ctx.font = `${style.fontWeight} ${style.fontSize}px ${quoteFontFamily(style.fontFamily)}`;
  const metrics = ctx.measureText(name || '示例');
  const textWidth = metrics.width;
  const textHeight = style.fontSize;

  return {
    posX: Math.round((canvasWidth - textWidth) / 2),
    posY: Math.round((canvasHeight - textHeight) / 2),
  };
}

/** 加载图片并获取其实际尺寸 */
export function getImageDimensions(src: string): Promise<CanvasDimensions> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => {
      // 重试一次不带 crossOrigin
      const img2 = new Image();
      img2.onload = () => resolve({ width: img2.naturalWidth, height: img2.naturalHeight });
      img2.onerror = () => reject(new Error(`无法加载图片: ${src}`));
      img2.src = src;
    };
    img.src = src;
  });
}

// 类目列表（低饱和度柔和渐变 — 灰蓝/灰绿/灰紫/灰粉/灰棕，沉稳淡雅）
export const CATEGORIES: Category[] = [
  { id: 'main', label: '主场活动', defaultBg: 'linear-gradient(135deg, #1E293F, #2A3852, #3A4C68)' },
  { id: 'consumer', label: '消费电子论坛', defaultBg: 'linear-gradient(135deg, #1C2824, #2A3C34, #3C5044)' },
  { id: 'vehicle', label: '智能车载论坛', defaultBg: 'linear-gradient(135deg, #1F1E30, #302E42, #434058)' },
  { id: 'ai-hardware', label: 'AI硬件论坛', defaultBg: 'linear-gradient(135deg, #241F24, #342C34, #484048)' },
  { id: 'embodied', label: '具身智能论坛', defaultBg: 'linear-gradient(135deg, #221C1A, #322C24, #444034)' },
];

/** 获取默认文字样式预设（v2 — 动态字体 + 精确居中） */
export function getDefaultTextStyle(canvasWidth?: number, canvasHeight?: number): TextStyle {
  const w = canvasWidth ?? CANVAS_WIDTH;
  const h = canvasHeight ?? CANVAS_HEIGHT;
  const fontSize = getDynamicFontSize(w, h);
  // 使用「示例」文本测量精确居中位置（锁定状态下 effectiveTextStyle 会以实际姓名重新计算）
  const baseStyle: TextStyle = { fontSize, posX: 0, posY: 0, color: '#ffffff', fontFamily: 'Noto Sans SC', fontWeight: '400' };
  const center = getCenterPosition('示例', baseStyle, w, h);
  return { ...baseStyle, posX: center.posX, posY: center.posY };
}

// 默认文字样式预设（保留向后兼容）
export const DEFAULT_PRESETS: Record<string, TextStyle> = {
  main: getDefaultTextStyle(),
  consumer: getDefaultTextStyle(),
  vehicle: getDefaultTextStyle(),
  'ai-hardware': getDefaultTextStyle(),
  embodied: getDefaultTextStyle(),
};

// 字体选项（按类别分组，支持中英文混排）
// ⚠️ 仅保留 SIL Open Font License / Apache 2.0 授权、可合法 Web 嵌入的字体
// 所有字体均通过 Google Fonts CDN 加载，display=swap
export const FONT_GROUPS = [
  {
    label: '中文无衬线',
    options: [
      { label: '思源黑体 (Noto Sans SC)', value: 'Noto Sans SC' },
      { label: '思源黑体 TC (繁体)', value: 'Noto Sans TC' },
    ],
  },
  {
    label: '中文有衬线',
    options: [
      { label: '思源宋体 (Noto Serif SC)', value: 'Noto Serif SC' },
      { label: '思源宋体 TC (繁体)', value: 'Noto Serif TC' },
    ],
  },
  {
    label: '中文手写 / 展示',
    options: [
      { label: '马善政体 (Ma Shan Zheng)', value: 'Ma Shan Zheng' },
      { label: '龙藏体 (Long Cang)', value: 'Long Cang' },
      { label: '智漫行 (Zhi Mang Xing)', value: 'Zhi Mang Xing' },
    ],
  },
  {
    label: '英文无衬线',
    options: [
      { label: 'Inter', value: 'Inter' },
      { label: 'Roboto', value: 'Roboto' },
      { label: 'Open Sans', value: 'Open Sans' },
      { label: 'Lato', value: 'Lato' },
    ],
  },
  {
    label: '英文有衬线',
    options: [
      { label: 'Playfair Display', value: 'Playfair Display' },
      { label: 'Merriweather', value: 'Merriweather' },
      { label: 'Lora', value: 'Lora' },
    ],
  },
  {
    label: '等宽字体',
    options: [
      { label: 'JetBrains Mono', value: 'JetBrains Mono' },
      { label: 'Fira Code', value: 'Fira Code' },
    ],
  },
];

/** 扁平字体列表（兼容现有代码） */
export const FONT_OPTIONS = FONT_GROUPS.flatMap(g => g.options);

// 字体粗细选项（完整 100–900 数值范围）
export const WEIGHT_OPTIONS = [
  { label: '100 · 细体', value: '100' },
  { label: '200 · 特细', value: '200' },
  { label: '300 · light', value: '300' },
  { label: '400 · 常规', value: '400' },
  { label: '500 · 中等', value: '500' },
  { label: '600 · 半粗', value: '600' },
  { label: '700 · 粗体', value: '700' },
  { label: '800 · 特粗', value: '800' },
  { label: '900 · 黑体', value: '900' },
];