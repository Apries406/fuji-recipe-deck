import { useRef } from 'react';
import {
  Aperture,
  Download,
  GitCompareArrows,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';

interface HeaderBarProps {
  /** 当前总预设数 */
  totalCount: number;
  /** 已加入对比槽的预设数量 */
  compareCount: number;
  /** 当前主题（dark 暗房 / light 灯箱） */
  theme: 'dark' | 'light';
  /** 切换主题回调 */
  onToggleTheme: () => void;
  /** 打开新建预设弹窗 */
  onOpenCreate: () => void;
  /** 打开双预设对比台 */
  onOpenCompare: () => void;
  /** 导出 JSON 备份 */
  onExportJson: () => void;
  /** 导入 JSON 文件内容回调 */
  onImportJsonFile: (file: File) => void;
  /** 恢复内置默认预设 */
  onResetBuiltins: () => void;
}

/**
 * 富士机顶铭牌风格顶部导航栏
 * 适配手机端刘海屏安全区（pt-safe），小屏下单行紧凑呈现不挤压首屏内容
 */
export function HeaderBar({
  totalCount,
  compareCount,
  theme,
  onToggleTheme,
  onOpenCreate,
  onOpenCompare,
  onExportJson,
  onImportJsonFile,
  onResetBuiltins,
}: HeaderBarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    event.target.value = '';
  };

  return (
    <header className="pt-safe sticky top-0 z-30 border-b border-[var(--deck-border)] bg-[var(--deck-bg)]/92 backdrop-blur-md">
      {/* 顶部细微胶片齿孔装饰线 */}
      <div className="film-sprockets h-1 w-full opacity-45 sm:h-1.5" />

      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3.5">
        {/* 左侧品牌铭牌 */}
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] shadow-inner sm:h-10 sm:w-10">
            <Aperture className="h-4.5 w-4.5 text-[var(--fuji-green)] sm:h-5 sm:w-5" />
            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-[var(--fuji-amber)]" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-mono-tabular truncate text-sm font-bold tracking-wider text-[var(--deck-text)] sm:text-lg">
                FUJI RECIPE DECK
              </h1>
              <span className="hidden rounded border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold text-[var(--fuji-green)] sm:inline-block">
                X-TRANS LAB
              </span>
            </div>
            <p className="truncate text-[11px] text-[var(--deck-muted)] sm:text-xs">
              富士预设台 ·{' '}
              <span className="font-mono-tabular font-semibold text-[var(--deck-text)]">
                {totalCount}
              </span>{' '}
              套配方
            </p>
          </div>
        </div>

        {/* 右侧操作按钮区 */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* 参数对比入口 */}
          <button
            type="button"
            onClick={onOpenCompare}
            className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition active:scale-95 sm:px-3 cursor-pointer ${
              compareCount > 0
                ? 'border-[var(--fuji-amber)]/60 bg-[var(--fuji-amber)]/15 text-[var(--deck-text)]'
                : 'border-[var(--deck-border)] bg-[var(--deck-surface)] text-[var(--deck-muted)] hover:border-[var(--deck-border-strong)] hover:text-[var(--deck-text)]'
            }`}
            title="并排对比两套预设参数差异"
            aria-label="对比台"
          >
            <GitCompareArrows className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">对比台</span>
            {compareCount > 0 && (
              <span className="font-mono-tabular rounded-full bg-[var(--fuji-amber)] px-1.5 py-0.2 text-[10px] font-bold text-white">
                {compareCount}/2
              </span>
            )}
          </button>

          {/* 导入 / 导出 / 重置（桌面端直接展示） */}
          <div className="hidden items-center overflow-hidden rounded-lg border border-[var(--deck-border)] bg-[var(--deck-surface)] md:flex">
            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex h-9 items-center gap-1.5 px-2.5 text-xs text-[var(--deck-muted)] transition hover:bg-[var(--deck-elevated)] hover:text-[var(--deck-text)] cursor-pointer"
              title="导出全部预设为 JSON 备份"
            >
              <Download className="h-3.5 w-3.5" />
              导出
            </button>
            <div className="h-4 w-px bg-[var(--deck-border)]" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 px-2.5 text-xs text-[var(--deck-muted)] transition hover:bg-[var(--deck-elevated)] hover:text-[var(--deck-text)] cursor-pointer"
              title="从 JSON 备份导入预设"
            >
              <Upload className="h-3.5 w-3.5" />
              导入
            </button>
            <div className="h-4 w-px bg-[var(--deck-border)]" />
            <button
              type="button"
              onClick={onResetBuiltins}
              className="inline-flex h-9 items-center gap-1 px-2.5 text-xs text-[var(--deck-muted)] transition hover:bg-[var(--deck-elevated)] hover:text-[var(--deck-text)] cursor-pointer"
              title="恢复内置初始 4 套预设"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* 暗房 / 灯箱主题切换 */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--deck-border)] bg-[var(--deck-surface)] text-[var(--deck-muted)] transition active:scale-95 hover:border-[var(--deck-border-strong)] hover:text-[var(--deck-text)] cursor-pointer"
            title={theme === 'dark' ? '切换至灯箱浅色模式' : '切换至暗房深色模式'}
            aria-label="切换明暗主题"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* 主 CTA：新建或粘贴解析预设 */}
          <button
            type="button"
            onClick={onOpenCreate}
            className="inline-flex h-9 items-center gap-1 rounded-lg bg-[var(--fuji-green)] px-3 text-xs font-semibold text-[#08150f] shadow-sm transition active:scale-95 hover:brightness-110 sm:px-3.5 cursor-pointer"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            <span className="hidden sm:inline">录入新预设</span>
            <span className="sm:hidden">录入</span>
          </button>
        </div>
      </div>
    </header>
  );
}
