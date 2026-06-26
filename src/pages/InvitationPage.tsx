import { useInvitation } from '@/contexts/InvitationContext';
import { useTheme } from '@/contexts/ThemeContext';
import CanvasPreview from '@/components/CanvasPreview';
import CategoryTabs from '@/components/CategoryTabs';
import TemplateDialog from '@/components/TemplateDialog';
import GeneratePanel from '@/components/GeneratePanel';
import StylePanel from '@/components/StylePanel';
import EditableTitle from '@/components/common/EditableTitle';
import { Button } from '@/components/ui/button';
import { Ruler, Crosshair, Sun, Moon, Monitor } from 'lucide-react';

export default function InvitationPage() {
  const { currentCategory, getCategoryLabel, showRuler, setShowRuler, showGuideLines, setShowGuideLines } = useInvitation();
  const { theme, setTheme } = useTheme();

  const catLabel = getCategoryLabel(currentCategory);

  return (
    <div className="flex flex-col lg:flex-row lg:h-screen w-full glass-bg-page lg:overflow-hidden">
      {/* ══════════════════════════════════════════════════════
          左侧 / 上方：画布预览区
          ══════════════════════════════════════════════════════ */}
      <div className="flex-1 min-w-0 flex flex-col lg:border-r border-border overflow-hidden">
        {/* ── 顶部工具栏 ── */}
        <header className="flex items-center justify-between px-4 py-2.5 shrink-0 gap-2 notranslate glass-panel-sm glass-highlight border-b-0 mx-2 mt-2" translate="no">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <EditableTitle />
            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded shrink-0 select-none">
              {catLabel}
            </span>
          </div>

          {/* 工具栏按钮 — 移动端仅图标，平板+展示文字 */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div className="flex items-center border border-border rounded-lg overflow-hidden">
              <Button
                variant={theme === 'light' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setTheme('light')}
                className="h-7 w-7 p-0 rounded-none"
                title="明亮模式"
              >
                <Sun className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={theme === 'dark' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setTheme('dark')}
                className="h-7 w-7 p-0 rounded-none"
                title="暗黑模式"
              >
                <Moon className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant={theme === 'system' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setTheme('system')}
                className="h-7 w-7 p-0 rounded-none"
                title="跟随系统"
              >
                <Monitor className="w-3.5 h-3.5" />
              </Button>
            </div>
            <Button
              variant={showRuler ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setShowRuler(!showRuler)}
              className="gap-1 text-xs h-7 px-2"
              title="标尺"
            >
              <Ruler className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">标尺</span>
            </Button>
            <Button
              variant={showGuideLines ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => setShowGuideLines(!showGuideLines)}
              className="gap-1 text-xs h-7 px-2"
              title="参考线"
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">参考线</span>
            </Button>
            <TemplateDialog />
          </div>
        </header>

        {/* ── 类目切换 ── */}
        <div className="shrink-0">
          <CategoryTabs />
        </div>

        {/* ── 画布预览 ── */}
        <div className="flex-1 min-h-0 flex flex-col mx-2 mb-2 glass-panel-sm overflow-hidden">
          <CanvasPreview />
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          右侧 / 下方：配置面板
          桌面端 ≥1024：固定 300px 侧栏
          平板 / 移动：全宽堆叠
          ══════════════════════════════════════════════════════ */}
      <aside className="lg:w-[360px] shrink-0 flex flex-col gap-4 p-4 lg:overflow-y-auto lg:overflow-x-hidden lg:min-h-0">
        <div className="shrink-0"><GeneratePanel /></div>
        <div className="shrink-0"><StylePanel /></div>
      </aside>
    </div>
  );
}
