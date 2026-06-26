import { useState } from 'react';
import { useInvitation } from '@/contexts/InvitationContext';
import { downloadSingle, exportSingleImage } from '@/lib/canvas-utils';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Download, FileSpreadsheet, Upload, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

export default function GeneratePanel() {
  const {
    currentCategory,
    activeTab,
    setActiveTab,
    singleName,
    setSingleName,
    batchNamesText,
    setBatchNamesText,
    effectiveTextStyle,
    getBackground,
    canvasWidth,
    canvasHeight,
  } = useInvitation();

  const handleSingleDownload = async () => {
    if (!singleName.trim()) {
      toast.error('请输入受邀人姓名');
      return;
    }
    try {
      const bg = getBackground(currentCategory);
      await downloadSingle(bg, singleName.trim(), effectiveTextStyle, canvasWidth, canvasHeight);
      toast.success('邀请函已下载');
    } catch {
      toast.error('下载失败，请重试');
    }
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const json = XLSX.utils.sheet_to_json<Record<string, string>>(sheet, { header: 1 });

        const names = json
          .map(row => String(row[0] || '').trim())
          .filter(Boolean);

        if (names.length === 0) {
          toast.error('未找到有效姓名数据');
          return;
        }

        setBatchNamesText(names.join('\n'));
        toast.success(`已解析 ${names.length} 个姓名`);
      } catch {
        toast.error('Excel文件解析失败');
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([
      ['姓名'],
      ['张三'],
      ['李四'],
      ['王五'],
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, '邀请函姓名模板.xlsx');
  };

  return (
    <div className="glass-card-edge p-4">
      <h3 className="text-sm font-semibold text-foreground mb-4">生成设置</h3>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'single' | 'batch')}>
        <TabsList className="w-full bg-secondary p-1 rounded-lg">
          <TabsTrigger value="single" className="flex-1 text-xs data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=active]:shadow-sm rounded-md">
            单个生成
          </TabsTrigger>
          <TabsTrigger value="batch" className="flex-1 text-xs data-[state=active]:bg-muted data-[state=active]:text-foreground data-[state=active]:shadow-sm rounded-md">
            批量生成
          </TabsTrigger>
        </TabsList>

        <TabsContent value="single" className="mt-4 space-y-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">受邀人姓名</Label>
            <Input
              value={singleName}
              onChange={e => setSingleName(e.target.value)}
              placeholder="请输入姓名"
              className="bg-secondary border-border text-foreground rounded-lg h-9"
            />
          </div>
          <Button
            onClick={handleSingleDownload}
            disabled={!singleName.trim()}
            className="w-full gap-1.5 h-9 rounded-lg font-medium"
          >
            <Download className="w-3.5 h-3.5" />
            生成并下载邀请函
          </Button>
        </TabsContent>

        <TabsContent value="batch" className="mt-4 space-y-3">
          <div>
            <Label className="text-xs text-muted-foreground mb-1.5 block">受邀人姓名列表</Label>
            <Textarea
              value={batchNamesText}
              onChange={e => setBatchNamesText(e.target.value)}
              placeholder="每行输入一个姓名"
              rows={6}
              className="bg-secondary border-border text-foreground resize-none rounded-lg"
            />
          </div>

          <p className="text-[11px] text-muted-foreground leading-relaxed bg-muted/60 rounded-lg px-3 py-2">
            💡 每行输入一个姓名，建议名字长度一致（如全为2字或3字），避免排版错位。
          </p>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={downloadTemplate}
              className="flex-1 gap-1.5 text-xs h-8 rounded-lg"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              下载模板
            </Button>
            <label className="flex-1">
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleExcelUpload}
                className="hidden"
              />
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-1.5 text-xs h-8 rounded-lg"
                onClick={(e) => {
                  const input = (e.currentTarget.parentElement as HTMLLabelElement).querySelector('input');
                  input?.click();
                }}
              >
                <Upload className="w-3.5 h-3.5" />
                上传Excel
              </Button>
            </label>
          </div>

          <BatchDownloadButton />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** 净化文件名中的非法字符 */
function sanitizeFilename(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').replace(/\s+/g, '_').slice(0, 120);
}

function BatchDownloadButton() {
  const { currentCategory, batchNamesText, effectiveTextStyle, getBackground, getCategoryLabel, canvasWidth, canvasHeight } = useInvitation();
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const names = batchNamesText.split('\n').map(n => n.trim()).filter(Boolean);

  const handleBatchDownload = async () => {
    if (names.length === 0 || processing) return;

    setProcessing(true);
    setProgress({ current: 0, total: names.length });
    const progressToastId = toast.loading(`正在导出 0/${names.length}...`);

    try {
      const JSZip = (await import('jszip')).default;
      const zip = new JSZip();
      const bg = getBackground(currentCategory);
      const catLabel = getCategoryLabel(currentCategory);

      // 检测重名，构建去重文件名映射
      const nameCount: Record<string, number> = {};
      const safeNames = names.map(name => {
        const safe = sanitizeFilename(name);
        nameCount[safe] = (nameCount[safe] || 0) + 1;
        return safe;
      });
      // 追踪每个 safe name 已出现的次数（用于去重后缀）
      const seen: Record<string, number> = {};

      // 并发渲染图片（限制同时 4 个，防止浏览器崩溃）
      const CONCURRENT_LIMIT = 4;
      for (let i = 0; i < names.length; i += CONCURRENT_LIMIT) {
        const batch = names.slice(i, i + CONCURRENT_LIMIT);
        const results = await Promise.all(
          batch.map(async (displayName, batchIdx) => {
            const globalIdx = i + batchIdx;
            let fileName = safeNames[globalIdx];

            if (nameCount[fileName] > 1) {
              seen[fileName] = (seen[fileName] || 0) + 1;
              if (seen[fileName] > 1) {
                const dotIndex = fileName.lastIndexOf('.');
                if (dotIndex > 0) {
                  fileName = `${fileName.slice(0, dotIndex)}_${seen[fileName]}${fileName.slice(dotIndex)}`;
                } else {
                  fileName = `${fileName}_${seen[fileName]}`;
                }
              }
            }

            const blob = await exportSingleImage(bg, displayName, effectiveTextStyle, canvasWidth, canvasHeight);
            return { blob, fileName, index: globalIdx };
          }),
        );

        for (const { blob, fileName, index } of results) {
          zip.file(`邀请函_${fileName}.png`, blob);
          setProgress({ current: index + 1, total: names.length });
          toast.loading(`正在导出 ${index + 1}/${names.length}...`, { id: progressToastId });
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      const safeLabel = sanitizeFilename(catLabel);
      a.download = `${safeLabel}_批量邀请函.zip`;
      a.click();
      URL.revokeObjectURL(url);

      toast.success(`已导出 ${names.length} 张邀请函`, { id: progressToastId });
    } catch (err) {
      const message = err instanceof Error ? err.message : '未知错误';
      toast.error(`导出失败: ${message}`, { id: progressToastId, duration: 5000 });
      console.error('[BatchDownload]', err);
    } finally {
      setProcessing(false);
      setProgress({ current: 0, total: 0 });
    }
  };

  const isDisabled = names.length === 0 || processing;

  return (
    <div>
      <Button
        onClick={handleBatchDownload}
        disabled={isDisabled}
        className="w-full gap-1.5 h-9 rounded-lg font-medium"
      >
        {processing ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Download className="w-3.5 h-3.5" />
        )}
        {processing
          ? `导出中 ${progress.current}/${progress.total}...`
          : `全部下载 (${names.length} 张)`}
      </Button>
    </div>
  );
}