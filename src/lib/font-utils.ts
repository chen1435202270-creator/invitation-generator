/**
 * 字体相关工具函数
 * 供 canvas-utils.ts、invitation.ts 等模块共用
 */

/**
 * 将字体族名格式化为 Canvas 安全格式
 * - 含空格的族名自动加单引号：Noto Sans SC → 'Noto Sans SC'
 * - 已是引用形式则原样返回
 */
export function quoteFontFamily(family: string): string {
  if (
    family.includes(' ') &&
    !family.startsWith("'") &&
    !family.startsWith('"')
  ) {
    return `'${family}'`;
  }
  return family;
}

/**
 * 等待指定字体加载完成（最多等 3 秒）
 * 超时后静默继续，让浏览器使用回退字体渲染
 */
export async function waitForFont(
  family: string,
  weight: string,
  size: number,
  timeoutMs = 3000,
): Promise<void> {
  const spec = `${weight} ${size}px ${quoteFontFamily(family)}`;
  try {
    const timed = new Promise<void>((_, reject) =>
      setTimeout(() => reject(new Error('timeout')), timeoutMs),
    );
    await Promise.race([document.fonts.load(spec), timed]);
  } catch {
    // 字体未加载（离线 / Google Fonts 被挡），继续使用系统回退
  }
}
