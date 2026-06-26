/**
 * Liquid Glass SVG Filters
 *
 * 四层液态玻璃效果：
 * 1. feTurbulence + feDisplacementMap → 内容折射扭曲
 * 2. backdrop-filter: blur()          → 背景模糊（CSS 层，见 index.css）
 * 3. 边缘散射光晕                      → feGaussianBlur + feComposite 边缘扩散
 * 4. 高光滑过效果                      → CSS 伪元素动画（见 index.css）
 *
 * 性能策略：
 * - displacement map 使用低频率 turbulence，避免每帧重算
 * - edge glow 使用固定高斯模糊，不依赖动态输入
 * - 所有滤镜在 .glass-filter-root 作用域内，不影响非玻璃元素
 */
export default function GlassFilter() {
  return (
    <svg
      aria-hidden="true"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {/* ══════════════════════════════════════════
            滤镜 1：液态折射 (Displacement Refraction)
            低频噪声 → 位移映射 → 模拟玻璃厚度引起的光线偏折
            ══════════════════════════════════════════ */}
        <filter
          id="glass-refraction"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          {/* 噪声源：低频 + 低强度，避免过度扭曲 */}
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.015"
            numOctaves="2"
            seed="5"
            result="noise"
          />
          {/* 位移映射：用噪声的 R/G 通道偏移像素 */}
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="3"
            xChannelSelector="R"
            yChannelSelector="G"
            result="displaced"
          />
        </filter>

        {/* ══════════════════════════════════════════
            滤镜 2：边缘散射光晕 (Edge Scatter Glow)
            高斯模糊叠加 → 模拟光线在玻璃边缘的色散
            ══════════════════════════════════════════ */}
        <filter
          id="glass-edge-glow"
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
          colorInterpolationFilters="sRGB"
        >
          {/* 原始图像 */}
          <feImage
            href=""
            result="source"
            preserveAspectRatio="xMidYMid slice"
          />
          {/* 提取亮度边缘 */}
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          {/* 色散偏移：RGB 三通道分开偏移，模拟棱镜色散 */}
          <feOffset in="blur" dx="-2" dy="0" result="r-offset" />
          <feOffset in="blur" dx="2" dy="0" result="b-offset" />
          {/* 合并色散后的模糊层 */}
          <feMerge result="chromatic">
            <feMergeNode in="r-offset" />
            <feMergeNode in="blur" />
            <feMergeNode in="b-offset" />
          </feMerge>
          {/* 叠加到原始图像上 */}
          <feComposite in="chromatic" in2="SourceGraphic" operator="over" />
        </filter>

        {/* ══════════════════════════════════════════
            滤镜 3：玻璃基底纹理 (Glass Base Texture)
            极低频噪声 → 叠加到背景 → 模拟玻璃表面的微瑕疵
            ══════════════════════════════════════════ */}
        <filter
          id="glass-texture"
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            seed="12"
            result="texture"
          />
          <feColorMatrix
            type="saturate"
            values="0"
            in="texture"
            result="gray"
          />
          {/* 极低不透明度叠加 */}
          <feComponentTransfer in="gray" result="faint">
            <feFuncA type="linear" slope="0.03" />
          </feComponentTransfer>
          <feComposite in="faint" in2="SourceGraphic" operator="in" />
        </filter>

        {/* ══════════════════════════════════════════
            滤镜 4：强折射变体 (Strong Refraction)
            用于焦点卡片，扭曲强度更大
            ══════════════════════════════════════════ */}
        <filter
          id="glass-refraction-strong"
          x="-25%"
          y="-25%"
          width="150%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.02"
            numOctaves="3"
            seed="8"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="5"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
