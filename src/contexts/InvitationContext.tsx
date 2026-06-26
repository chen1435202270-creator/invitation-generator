import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import {
  type CategoryId,
  type TextStyle,
  type CustomCategory,
  type DisplayCategory,
  type CanvasDimensions,
  CATEGORIES,
  DEFAULT_CANVAS_WIDTH,
  DEFAULT_CANVAS_HEIGHT,
  getDefaultTextStyle,
  getCenterPosition,
  getImageDimensions,
  isBuiltinCategory,
} from '@/types/invitation';
import { toast } from 'sonner';

/** 获取第一个可用类目的 ID（优先内置，其次自定义） */
function getFirstAvailableCategory(customCats: CustomCategory[], deletedBuiltins: string[]): CategoryId {
  const firstBuiltin = CATEGORIES.find(c => !deletedBuiltins.includes(c.id));
  if (firstBuiltin) return firstBuiltin.id;
  const firstCustom = customCats[0];
  if (firstCustom) return firstCustom.id;
  // 极端情况：所有模板都被删了，回退到 main
  return 'main';
}

interface InvitationState {
  currentCategory: CategoryId;
  activeTab: 'single' | 'batch';
  singleName: string;
  batchNamesText: string;
  textStyle: TextStyle;
  customBackgrounds: Record<string, string | null>;
  customTemplateNames: Record<string, string | null>;
  customCategories: CustomCategory[];
  canvasSizes: Record<string, CanvasDimensions>;
  previewName: string;
  isLocked: boolean;
  showRuler: boolean;
  showGuideLines: boolean;
}

interface InvitationContextType extends InvitationState {
  effectiveTextStyle: TextStyle;
  allCategories: DisplayCategory[];
  /** 当前活跃类目的画布宽度 */
  canvasWidth: number;
  /** 当前活跃类目的画布高度 */
  canvasHeight: number;
  setCurrentCategory: (cat: CategoryId) => void;
  setActiveTab: (tab: 'single' | 'batch') => void;
  setSingleName: (name: string) => void;
  setBatchNamesText: (text: string) => void;
  updateTextStyle: (partial: Partial<TextStyle>) => void;
  /** 一键居中：根据当前文本和画布尺寸计算精确中心坐标 */
  centerTextStyle: () => void;
  setCustomBackground: (cat: CategoryId, bg: string | null) => void;
  setCustomTemplateName: (cat: CategoryId, name: string | null) => void;
  resetAllCustomBackgrounds: () => void;
  resetTextStyle: () => void;
  getBackground: (cat: CategoryId) => string;
  getCategoryLabel: (cat: CategoryId) => string;
  addCustomCategory: (label: string, backgroundUrl: string) => boolean;
  removeCustomCategory: (id: string) => void;
  removeCategory: (id: string) => void;
  /** 设置指定类目的画布尺寸 */
  setCanvasDimensions: (cat: CategoryId, width: number, height: number) => void;
  setIsLocked: (v: boolean) => void;
  setShowRuler: (v: boolean) => void;
  setShowGuideLines: (v: boolean) => void;
}

const STORAGE_KEY_BG = 'invitation_custom_backgrounds';
const STORAGE_KEY_NAME = 'invitation_custom_template_names';
const STORAGE_KEY_CUSTOM_CATS = 'invitation_custom_categories';
const STORAGE_KEY_DELETED_BUILTIN = 'invitation_deleted_builtin_categories';
const STORAGE_KEY_CANVAS_SIZES = 'invitation_canvas_sizes';

function loadStorage<T>(key: string, fallback: T, validate?: (val: unknown) => boolean): T {
  try {
    const saved = localStorage.getItem(key);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    // 类型守卫：确保反序列化结果与 fallback 结构一致
    if (validate && !validate(parsed)) return fallback;
    if (!validate) {
      // 默认结构检查：fallback 是数组则要求 parsed 也是数组，对象亦然
      if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
      if (fallback !== null && typeof fallback === 'object' && !Array.isArray(fallback) && (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))) return fallback;
    }
    return parsed;
  } catch {
    return fallback;
  }
}

const InvitationContext = createContext<InvitationContextType | null>(null);

export function InvitationProvider({ children }: { children: React.ReactNode }) {
  // B30: 验证初始 currentCategory 是否已被删除
  const initialCategory = (() => {
    const savedDeleted = loadStorage<string[]>(STORAGE_KEY_DELETED_BUILTIN, []);
    const savedCustomCats = loadStorage<CustomCategory[]>(STORAGE_KEY_CUSTOM_CATS, []);
    return getFirstAvailableCategory(savedCustomCats, savedDeleted);
  })();

  const [currentCategory, setCurrentCategoryState] = useState<CategoryId>(initialCategory);
  const [activeTab, setActiveTab] = useState<'single' | 'batch'>('single');
  const [singleName, setSingleName] = useState('');
  const [batchNamesText, setBatchNamesText] = useState('');
  const [textStyle, setTextStyle] = useState<TextStyle>(getDefaultTextStyle());
  const [customBackgrounds, setCustomBackgrounds] = useState<Record<string, string | null>>(
    () => loadStorage(STORAGE_KEY_BG, {})
  );
  const [customTemplateNames, setCustomTemplateNames] = useState<Record<string, string | null>>(
    () => loadStorage(STORAGE_KEY_NAME, {})
  );
  const [customCategories, setCustomCategories] = useState<CustomCategory[]>(
    () => loadStorage(STORAGE_KEY_CUSTOM_CATS, [])
  );
  const [deletedBuiltinCategories, setDeletedBuiltinCategories] = useState<string[]>(
    () => loadStorage(STORAGE_KEY_DELETED_BUILTIN, [])
  );
  const [canvasSizes, setCanvasSizes] = useState<Record<string, CanvasDimensions>>(
    () => loadStorage(STORAGE_KEY_CANVAS_SIZES, {})
  );
  const [isLocked, setIsLocked] = useState(true);
  const [showRuler, setShowRuler] = useState(true);
  const [showGuideLines, setShowGuideLines] = useState(true);

  const rawPreviewName = useMemo(
    () => activeTab === 'single' ? singleName : batchNamesText.split('\n').filter(Boolean)[0] || '',
    [activeTab, singleName, batchNamesText]
  );

  /** 当前活跃类目的画布尺寸 */
  const canvasWidth = canvasSizes[currentCategory]?.width ?? DEFAULT_CANVAS_WIDTH;
  const canvasHeight = canvasSizes[currentCategory]?.height ?? DEFAULT_CANVAS_HEIGHT;

  /** 锁定状态下，文字始终居中；解锁后使用用户设置的位置 */
  const previewName = rawPreviewName;
  const effectiveTextStyle = useMemo<TextStyle>(() => {
    if (!isLocked || !previewName) return textStyle;
    const center = getCenterPosition(previewName, textStyle, canvasWidth, canvasHeight);
    return { ...textStyle, posX: center.posX, posY: center.posY };
  }, [isLocked, previewName, textStyle, canvasWidth, canvasHeight]);

  /** 统一类目列表：内置（过滤已删除） + 自定义 */
  const allCategories = useMemo<DisplayCategory[]>(() => {
    const deletedSet = new Set(deletedBuiltinCategories);
    const builtin: DisplayCategory[] = CATEGORIES
      .filter(c => !deletedSet.has(c.id))
      .map(c => ({
        id: c.id,
        label: c.label,
        defaultBg: c.defaultBg,
        isBuiltin: true,
      }));
    const custom: DisplayCategory[] = customCategories.map(c => ({
      id: c.id,
      label: c.label,
      defaultBg: c.backgroundUrl,
      isBuiltin: false,
    }));
    return [...builtin, ...custom];
  }, [customCategories, deletedBuiltinCategories]);

  const setCurrentCategory = useCallback((cat: CategoryId) => {
    setCurrentCategoryState(cat);
    // 根据目标类目的画布尺寸重置文字样式
    const dims = canvasSizes[cat];
    setTextStyle(getDefaultTextStyle(dims?.width, dims?.height));
    setIsLocked(true);
  }, [canvasSizes]);

  const updateTextStyle = useCallback((partial: Partial<TextStyle>) => {
    if (isLocked) return;
    setTextStyle(prev => ({ ...prev, ...partial }));
  }, [isLocked]);

  const setCustomBackground = useCallback((cat: CategoryId, bg: string | null) => {
    setCustomBackgrounds(prev => {
      const next = { ...prev, [cat]: bg };
      localStorage.setItem(STORAGE_KEY_BG, JSON.stringify(next));
      return next;
    });
  }, []);

  const setCustomTemplateName = useCallback((cat: CategoryId, name: string | null) => {
    setCustomTemplateNames(prev => {
      const next = { ...prev, [cat]: name };
      localStorage.setItem(STORAGE_KEY_NAME, JSON.stringify(next));
      return next;
    });
  }, []);

  const resetAllCustomBackgrounds = useCallback(() => {
    const empty: Record<string, string | null> = {};
    for (const cat of CATEGORIES) {
      empty[cat.id] = null;
    }
    setCustomBackgrounds(empty);
    setCustomTemplateNames({});
    setDeletedBuiltinCategories([]);
    setCanvasSizes({});
    localStorage.setItem(STORAGE_KEY_BG, JSON.stringify(empty));
    localStorage.setItem(STORAGE_KEY_NAME, JSON.stringify({}));
    localStorage.setItem(STORAGE_KEY_DELETED_BUILTIN, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEY_CANVAS_SIZES, JSON.stringify({}));
  }, []);

  const resetTextStyle = useCallback(() => {
    const dims = canvasSizes[currentCategory];
    setTextStyle(getDefaultTextStyle(dims?.width, dims?.height));
    setIsLocked(true);
  }, [currentCategory, canvasSizes]);

  /** 一键居中：根据当前文本字符测量计算精确中心位置，始终可用（不受 isLocked 限制） */
  const centerTextStyle = useCallback(() => {
    setTextStyle(prev => {
      const center = getCenterPosition(previewName || '示例', prev, canvasWidth, canvasHeight);
      return { ...prev, posX: center.posX, posY: center.posY };
    });
  }, [previewName, canvasWidth, canvasHeight]);

  /** 获取类目的背景图 */
  const getBackground = useCallback((cat: CategoryId): string => {
    // 优先使用自定义背景（data URL）
    const customBg = customBackgrounds[cat];
    if (customBg) return customBg;

    // 内置类目：使用默认背景
    const builtin = CATEGORIES.find(c => c.id === cat);
    if (builtin) return builtin.defaultBg;

    // 自定义类目：使用其存储的背景
    const custom = customCategories.find(c => c.id === cat);
    if (custom) return custom.backgroundUrl;

    return '';
  }, [customBackgrounds, customCategories]);

  /** 获取类目显示名称 */
  const getCategoryLabel = useCallback((cat: CategoryId): string => {
    // 优先使用自定义模板名称
    const customName = customTemplateNames[cat];
    if (customName) return customName;

    // 内置类目
    const builtin = CATEGORIES.find(c => c.id === cat);
    if (builtin) return builtin.label;

    // 自定义类目
    const custom = customCategories.find(c => c.id === cat);
    if (custom) return custom.label;

    return cat;
  }, [customTemplateNames, customCategories]);

  /** 设置指定类目的画布尺寸（仅下限保护，无上限 — 支持任意尺寸原图） */
  const setCanvasDimensions = useCallback((cat: CategoryId, width: number, height: number) => {
    if (width < 100 || height < 100) {
      toast.error('画布最小尺寸为 100×100 px');
      return;
    }
    setCanvasSizes(prev => {
      const next = { ...prev, [cat]: { width: Math.round(width), height: Math.round(height) } };
      localStorage.setItem(STORAGE_KEY_CANVAS_SIZES, JSON.stringify(next));
      return next;
    });
  }, []);

  /** 添加自定义类目 */
  const addCustomCategory = useCallback((label: string, backgroundUrl: string): boolean => {
    const trimmed = label.trim();
    if (!trimmed) {
      toast.error('模板名称不能为空');
      return false;
    }
    if (trimmed.length > 20) {
      toast.error('模板名称不能超过20个字符');
      return false;
    }

    // 检查名称冲突
    const allLabels = [
      ...CATEGORIES.map(c => c.label),
      ...customCategories.map(c => c.label),
    ];
    if (allLabels.some(l => l === trimmed)) {
      toast.error(`模板名称"${trimmed}"已存在`);
      return false;
    }

    if (!backgroundUrl) {
      toast.error('请上传模板背景图片');
      return false;
    }

    const newCat: CustomCategory = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      label: trimmed,
      backgroundUrl,
      createdAt: Date.now(),
    };

    setCustomCategories(prev => {
      const next = [...prev, newCat];
      localStorage.setItem(STORAGE_KEY_CUSTOM_CATS, JSON.stringify(next));
      return next;
    });

    // 自动切换到新创建的类目
    setCurrentCategoryState(newCat.id);
    setTextStyle(getDefaultTextStyle());
    setIsLocked(true);

    // 自动检测背景图片尺寸并应用，完成后同步更新文字样式
    getImageDimensions(backgroundUrl).then(dims => {
      setCanvasSizes(prev => {
        const next = { ...prev, [newCat.id]: dims };
        localStorage.setItem(STORAGE_KEY_CANVAS_SIZES, JSON.stringify(next));
        return next;
      });
      // 用实际图片尺寸重新计算文字默认样式（字体大小 + 居中位置）
      setTextStyle(getDefaultTextStyle(dims.width, dims.height));
      setIsLocked(true);
    }).catch(() => { /* 检测失败，保持默认尺寸 */ });

    toast.success(`模板"${trimmed}"已添加`);
    return true;
  }, [customCategories]);

  /** 删除自定义类目 */
  const removeCustomCategory = useCallback((id: string) => {
    const target = customCategories.find(c => c.id === id);
    if (!target) {
      toast.error('未找到要删除的模板');
      return;
    }

    setCustomCategories(prev => {
      const next = prev.filter(c => c.id !== id);
      localStorage.setItem(STORAGE_KEY_CUSTOM_CATS, JSON.stringify(next));
      return next;
    });

    // 清理关联数据
    setCustomBackgrounds(prev => {
      const next = { ...prev };
      delete next[id];
      localStorage.setItem(STORAGE_KEY_BG, JSON.stringify(next));
      return next;
    });
    setCustomTemplateNames(prev => {
      const next = { ...prev };
      delete next[id];
      localStorage.setItem(STORAGE_KEY_NAME, JSON.stringify(next));
      return next;
    });
    setCanvasSizes(prev => {
      const next = { ...prev };
      delete next[id];
      localStorage.setItem(STORAGE_KEY_CANVAS_SIZES, JSON.stringify(next));
      return next;
    });

    // 如果当前选中的是被删除的类目，切回第一个可用类目
    if (currentCategory === id) {
      setCurrentCategoryState(getFirstAvailableCategory(customCategories.filter(c => c.id !== id), deletedBuiltinCategories));
      setTextStyle(getDefaultTextStyle());
      setIsLocked(true);
    }

    toast.success(`模板"${target.label}"已删除`);
  }, [customCategories, currentCategory]);

  /** 删除任意模板（内置 + 自定义），统一入口 */
  const removeCategory = useCallback((id: string) => {
    // 禁止删除最后一个模板
    if (allCategories.length <= 1) {
      toast.error('至少需要保留一个模板');
      return;
    }

    if (isBuiltinCategory(id)) {
      // 内置模板：加入"已删除"集合
      const target = CATEGORIES.find(c => c.id === id);
      setDeletedBuiltinCategories(prev => {
        const next = [...prev, id];
        localStorage.setItem(STORAGE_KEY_DELETED_BUILTIN, JSON.stringify(next));
        return next;
      });

      // 清理该模板的自定义背景和名称
      setCustomBackgrounds(prev => {
        const next = { ...prev };
        delete next[id];
        localStorage.setItem(STORAGE_KEY_BG, JSON.stringify(next));
        return next;
      });
      setCustomTemplateNames(prev => {
        const next = { ...prev };
        delete next[id];
        localStorage.setItem(STORAGE_KEY_NAME, JSON.stringify(next));
        return next;
      });
      setCanvasSizes(prev => {
        const next = { ...prev };
        delete next[id];
        localStorage.setItem(STORAGE_KEY_CANVAS_SIZES, JSON.stringify(next));
        return next;
      });

      // 如果当前选中的是被删除的类目，切回第一个可用类目
      if (currentCategory === id) {
        const remaining = allCategories.filter(c => c.id !== id);
        setCurrentCategoryState(remaining[0]?.id ?? 'main');
        setTextStyle(getDefaultTextStyle());
        setIsLocked(true);
      }

      toast.success(`内置模板"${target?.label ?? id}"已移除`);
    } else {
      // 自定义模板：委托给现有逻辑
      removeCustomCategory(id);
    }
  }, [allCategories, currentCategory, removeCustomCategory]);

  return (
    <InvitationContext.Provider value={{
      currentCategory,
      activeTab,
      singleName,
      batchNamesText,
      textStyle,
      customBackgrounds,
      customTemplateNames,
      customCategories,
      canvasSizes,
      previewName,
      isLocked,
      showRuler,
      showGuideLines,
      effectiveTextStyle,
      allCategories,
      canvasWidth,
      canvasHeight,
      setCurrentCategory,
      setActiveTab,
      setSingleName,
      setBatchNamesText,
      updateTextStyle,
      centerTextStyle,
      setCustomBackground,
      setCustomTemplateName,
      resetAllCustomBackgrounds,
      resetTextStyle,
      getBackground,
      getCategoryLabel,
      addCustomCategory,
      removeCustomCategory,
      removeCategory,
      setCanvasDimensions,
      setIsLocked,
      setShowRuler,
      setShowGuideLines,
    }}>
      {children}
    </InvitationContext.Provider>
  );
}

export function useInvitation() {
  const ctx = useContext(InvitationContext);
  if (!ctx) throw new Error('useInvitation must be used within InvitationProvider');
  return ctx;
}
