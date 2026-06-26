import { useState, useRef, useCallback, useEffect } from 'react';
import { Pencil, Undo2 } from 'lucide-react';

const STORAGE_KEY = 'invitation_custom_title';
const DEFAULT_TITLE = '智能批量邀请函生成器';
const MAX_LENGTH = 30;

/**
 * 从 localStorage 读取用户自定义标题
 */
function loadTitle(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * 保存用户自定义标题到 localStorage
 */
function saveTitle(title: string | null) {
  try {
    if (title) {
      localStorage.setItem(STORAGE_KEY, title);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch { /* ignore quota */ }
}

export default function EditableTitle() {
  const [customTitle, setCustomTitle] = useState<string | null>(() => {
    const saved = loadTitle();
    // B35: 截断超长标题
    return saved ? saved.slice(0, MAX_LENGTH) : null;
  });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const displayTitle = customTitle ?? DEFAULT_TITLE;
  const isCustom = customTitle !== null;

  // 进入编辑模式后自动聚焦 + 全选
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  // 同步浏览器标签页标题
  useEffect(() => {
    document.title = customTitle ?? DEFAULT_TITLE;
  }, [customTitle]);

  const startEditing = useCallback(() => {
    setDraft(displayTitle);
    setEditing(true);
  }, [displayTitle]);

  const commit = useCallback((newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed || trimmed === DEFAULT_TITLE) {
      // 空内容或等于默认值 → 移除自定义，恢复默认
      setCustomTitle(null);
      saveTitle(null);
    } else {
      setCustomTitle(trimmed);
      saveTitle(trimmed);
    }
    setEditing(false);
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commit(draft);
    } else if (e.key === 'Escape') {
      setEditing(false);
    } else if (e.key === ' ') {
      // B36: 阻止空格键触发页面滚动
      e.stopPropagation();
    }
  }, [commit, draft]);

  const handleBlur = useCallback(() => {
    commit(draft);
  }, [commit, draft]);

  const handleReset = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomTitle(null);
    saveTitle(null);
    setEditing(false);
  }, []);

  // ── 编辑模式：输入框 ──
  if (editing) {
    return (
      <div className="flex items-center min-w-0 animate-in fade-in-0 duration-150">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={e => setDraft(e.target.value.slice(0, MAX_LENGTH))}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          maxLength={MAX_LENGTH}
          className="h-6 px-2 text-sm font-semibold bg-background border border-primary/30
                     rounded outline-none ring-0 text-foreground
                     focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/20
                     min-w-[120px] max-w-[260px] transition-colors"
          placeholder="输入标题…"
          autoComplete="off"
          spellCheck={false}
        />
        <span className="ml-1.5 text-[10px] text-muted-foreground shrink-0 tabular-nums">
          {draft.length}/{MAX_LENGTH}
        </span>
      </div>
    );
  }

  // ── 展示模式：可点击的标题 + 编辑/重置图标 ──
  return (
    <div className="flex items-center gap-1.5 min-w-0 group/title">
      <h1
        className="text-sm font-semibold text-foreground truncate cursor-pointer
                   hover:text-primary transition-colors select-none
                   outline-none rounded px-1 -ml-1"
        onClick={startEditing}
        title="点击编辑标题"
        role="button"
        tabIndex={0}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') startEditing(); }}
      >
        {displayTitle}
      </h1>

      {/* 编辑图标 — hover 时显示 */}
      <button
        onClick={startEditing}
        className="opacity-0 group-hover/title:opacity-100 transition-opacity duration-150
                   p-0.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground shrink-0"
        title="编辑标题"
        tabIndex={-1}
        aria-label="编辑标题"
      >
        <Pencil className="w-3 h-3" />
      </button>

      {/* 恢复默认 — 仅在自定义状态下显示 */}
      {isCustom && (
        <button
          onClick={handleReset}
          className="opacity-0 group-hover/title:opacity-100 transition-opacity duration-150
                     p-0.5 rounded hover:bg-destructive/10 text-muted-foreground
                     hover:text-destructive shrink-0"
          title="恢复默认标题"
          aria-label="恢复默认标题"
        >
          <Undo2 className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
