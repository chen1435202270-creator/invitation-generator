import { useState } from 'react';
import { useInvitation } from '@/contexts/InvitationContext';
import type { CategoryId, CanvasDimensions } from '@/types/invitation';
import { CATEGORIES, getImageDimensions } from '@/types/invitation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Upload, RotateCcw, Check, ImageIcon, Tag, Plus, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';

export default function TemplateDialog() {
  const {
    customBackgrounds,
    customTemplateNames,
    allCategories,
    setCustomBackground,
    setCustomTemplateName,
    resetAllCustomBackgrounds,
    getBackground,
    addCustomCategory,
    removeCategory,
    setCanvasDimensions,
    currentCategory,
  } = useInvitation();

  const [open, setOpen] = useState(false);
  const [tempBgs, setTempBgs] = useState<Record<string, string | null>>({});
  const [tempNames, setTempNames] = useState<Record<string, string | null>>({});
  const [tempCanvasSizes, setTempCanvasSizes] = useState<Record<string, CanvasDimensions | null>>({});

  // 新增模板相关
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [newBg, setNewBg] = useState<string | null>(null);

  // 删除确认相关
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; label: string } | null>(null);

  const handleOpen = () => {
    setTempBgs({ ...customBackgrounds });
    setTempNames({ ...customTemplateNames });
    setTempCanvasSizes({});
    setShowAddForm(false);
    setNewLabel('');
    setNewBg(null);
    setDeleteTarget(null);
    setOpen(true);
  };

  const handleClose = () => {
    setOpen(false);
    setDeleteTarget(null);
  };

  const handleFileSelect = (catId: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = reader.result as string;
        setTempBgs(prev => ({ ...prev, [catId]: dataUrl }));

        // 自动检测图片尺寸，先暂存，点击"完成"时统一提交
        try {
          const dims = await getImageDimensions(dataUrl);
          setTempCanvasSizes(prev => ({ ...prev, [catId]: dims }));
          toast.success(`已检测图片尺寸 ${dims.width}×${dims.height}，点击"完成"后生效`);
        } catch {
          // 尺寸检测失败时静默忽略
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  /** 新增模板：选择图片 */
  const handleNewBgSelect = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        setNewBg(reader.result as string);
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  /** 新增模板：提交 */
  const handleAddCategory = async () => {
    if (!newBg) {
      toast.error('请先上传模板背景图片');
      return;
    }
    const success = addCustomCategory(newLabel, newBg);
    if (success) {
      // 获取刚创建的模板的 ID（从 allCategories 中取最后一个自定义模板）
      // 然后自动检测尺寸
      setShowAddForm(false);
      setNewLabel('');
      setNewBg(null);
    }
  };

  /** 删除模板：确认 */
  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    removeCategory(deleteTarget.id);
    setDeleteTarget(null);
  };

  /** 保存所有更改 */
  const handleComplete = () => {
    for (const cat of allCategories) {
      if (tempBgs[cat.id] !== undefined) {
        setCustomBackground(cat.id, tempBgs[cat.id]);
      }
      if (tempNames[cat.id] !== undefined) {
        setCustomTemplateName(cat.id, tempNames[cat.id]);
      }
      // 提交暂存的画布尺寸
      const dims = tempCanvasSizes[cat.id];
      if (dims) {
        setCanvasDimensions(cat.id, dims.width, dims.height);
      }
    }
    handleClose();
  };

  const handleReset = () => {
    const empty: Record<string, string | null> = {};
    for (const cat of CATEGORIES) {
      empty[cat.id] = null;
    }
    setTempBgs(empty);
    setTempNames({});
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={handleOpen} className="gap-1.5">
        <Upload className="w-3.5 h-3.5" />
        更换模板
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[calc(100%-2rem)] md:max-w-lg glass-card-edge">
          <DialogHeader>
            <DialogTitle className="text-foreground">管理邀请卡模板</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
            {allCategories.map(cat => {
              const bg = tempBgs[cat.id] || getBackground(cat.id);
              const isCustomBg = !!tempBgs[cat.id] && tempBgs[cat.id] !== getBackground(cat.id);
              const displayName = tempNames[cat.id] || (isCustomBg ? '自定义模板' : cat.label);
              const canDelete = true;

              return (
                <div key={cat.id} className="p-3 rounded-lg bg-secondary space-y-2 group">
                  <div className="flex items-center gap-3">
                    {/* 模板预览 — 支持纯色、渐变和图片三种格式 */}
                    <div
                      className="w-14 h-[72px] rounded-md overflow-hidden shrink-0 border border-border"
                      style={
                        /^(#[0-9a-fA-F]{6}|linear-gradient\()/.test(bg || '')
                          ? { background: bg }
                          : { backgroundColor: 'hsl(var(--muted))' }
                      }
                    >
                      {/^(#[0-9a-fA-F]{6}|linear-gradient\()/.test(bg || '') ? null : (
                        <img src={bg || undefined} alt={cat.label} className="w-full h-full object-cover" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-2">
                      {/* 名称输入 */}
                      <div className="flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <Input
                          value={displayName}
                          onChange={e => setTempNames(prev => ({ ...prev, [cat.id]: e.target.value || null }))}
                          placeholder={`为${cat.label}模板命名`}
                          className="h-7 text-xs bg-background border-border"
                        />
                      </div>

                      {/* 操作按钮行 */}
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleFileSelect(cat.id)}
                          className="gap-1.5 text-xs h-7"
                        >
                          <ImageIcon className="w-3 h-3" />
                          {tempBgs[cat.id] ? '更换图片' : '选择本地图片'}
                        </Button>
                        <span className="text-[10px] text-muted-foreground opacity-60">支持原图 · 无大小限制</span>

                        {/* 删除按钮（仅自定义模板、仅管理员可见） */}
                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget({ id: cat.id, label: cat.label })}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                            title={`删除"${cat.label}"`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* 新增模板区域 */}
            <div className="border-t border-border pt-3">
              {!showAddForm ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddForm(true)}
                  className="w-full gap-1.5 border-dashed text-muted-foreground hover:text-foreground"
                >
                  <Plus className="w-3.5 h-3.5" />
                  新增模板
                </Button>
              ) : (
                <div className="p-3 rounded-lg bg-secondary space-y-3 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-foreground">创建新模板</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setShowAddForm(false);
                        setNewLabel('');
                        setNewBg(null);
                      }}
                      className="h-6 w-6 p-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  </div>

                  {/* 名称输入 */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">模板名称</Label>
                    <Input
                      value={newLabel}
                      onChange={e => setNewLabel(e.target.value)}
                      placeholder="输入模板名称（如：科技峰会、年会邀请）"
                      maxLength={20}
                      className="h-8 text-xs bg-background border-border"
                    />
                  </div>

                  {/* 背景图片上传 */}
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">模板背景</Label>
                    {newBg ? (
                      <div className="relative">
                        <img
                          src={newBg}
                          alt="新模板预览"
                          className="w-full h-24 object-cover rounded-md border border-border"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setNewBg(null)}
                          className="absolute top-1 right-1 h-6 w-6 p-0 bg-background/80 hover:bg-background rounded-full"
                        >
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleNewBgSelect}
                          className="w-full gap-1.5 h-16 border-dashed text-muted-foreground"
                        >
                          <ImageIcon className="w-4 h-4" />
                          点击上传背景图片
                        </Button>
                        <p className="text-[10px] text-center text-muted-foreground opacity-60 mt-1">
                          支持上传原图，无大小限制
                        </p>
                      </div>
                    )}
                  </div>

                  {/* 提交按钮 */}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={handleAddCategory}
                      disabled={!newLabel.trim() || !newBg}
                      className="flex-1 gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      确认添加
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setShowAddForm(false);
                        setNewLabel('');
                        setNewBg(null);
                      }}
                    >
                      取消
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="flex-row gap-2 sm:justify-between">
            <Button variant="outline" onClick={handleReset} className="gap-1.5">
              <RotateCcw className="w-3.5 h-3.5" />
              恢复默认
            </Button>
            <Button onClick={handleComplete} className="gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground">
              <Check className="w-3.5 h-3.5" />
              完成
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除二次确认弹窗 */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}
      >
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">确认删除模板</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground space-y-2">
              <p>
                你确定要删除模板 <span className="font-semibold text-foreground">"{deleteTarget?.label}"</span> 吗？
              </p>
              <p>
                此操作不可撤销，该模板将被从列表中移除。
                {CATEGORIES.find(c => c.id === deleteTarget?.id) && (
                  <span className="block mt-1 text-amber-500 dark:text-amber-400">
                    提示：这是内置模板，可通过「恢复默认」按钮重新找回。
                  </span>
                )}
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="bg-secondary border-border text-foreground hover:bg-accent">
              取消
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" />
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
