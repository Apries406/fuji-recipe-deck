import { useRef } from 'react';
import { FILM_SIMULATIONS, type FujiRecipe } from '@/types/recipe';
import { formatSignedValue, formatToneCurve, formatWbShift } from '@/utils/recipeFormatter';
import { Check, ChevronRight, Copy, Expand, GitCompareArrows, Star } from 'lucide-react';
import { FilmCanisterCover } from './FilmCanisterCover';

interface RecipeCardProps {
  /** 预设数据 */
  recipe: FujiRecipe;
  /** 是否在详情工作台中处于激活选中态 */
  isSelected: boolean;
  /** 是否已加入对比槽 */
  isInCompare: boolean;
  /** 是否刚完成复制（用于显示“已复制”短暂反馈） */
  isCopied: boolean;
  /** 选中此卡片查看全部复刻参数 */
  onSelect: () => void;
  /** 切换收藏 */
  onToggleFavorite: () => void;
  /** 复制纯文本参数 */
  onCopyText: () => void;
  /** 切换加入对比槽 */
  onToggleCompare: () => void;
  /** 全屏灯箱预览样片 */
  onOpenLightbox: () => void;
  /** 快捷上传本地样片 */
  onUploadSample: (file: File) => void;
}

/**
 * 胶片灯箱预设卡片组件
 * 适配手机端单手触控：点击卡片瞬间弹出“样片 + 全部可打勾复刻参数”，无点击残留 hover 闪烁
 */
export function RecipeCard({
  recipe,
  isSelected,
  isInCompare,
  isCopied,
  onSelect,
  onToggleFavorite,
  onCopyText,
  onToggleCompare,
  onOpenLightbox,
  onUploadSample,
}: RecipeCardProps) {
  const sim = FILM_SIMULATIONS[recipe.settings.filmSimulation];
  const s = recipe.settings;
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onUploadSample(file);
    event.target.value = '';
  };

  return (
    <article
      onClick={onSelect}
      className={`card-hover-lift group relative flex flex-col overflow-hidden rounded-2xl border bg-[var(--deck-surface)] transition duration-150 active:scale-[0.985] cursor-pointer ${
        isSelected
          ? 'border-[var(--fuji-green)] ring-1 ring-[var(--fuji-green)]/50 shadow-lg shadow-black/25'
          : 'border-[var(--deck-border)] hover:border-[var(--deck-border-strong)]'
      }`}
    >
      {/* 隐藏的本地样片上传控件 */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* 上半部分：样片预览或胶片暗盒封面（4:3 复古画幅） */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/40">
        {recipe.sampleImage ? (
          <>
            <img
              src={recipe.sampleImage}
              alt={`${recipe.name} 样片`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 sm:group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

            {/* 看大图按钮：手机端常显低干扰图标，桌面端悬浮渐显 */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenLightbox();
              }}
              className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition active:scale-95 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-black/80 cursor-pointer"
              title="查看大图样片"
            >
              <Expand className="h-3 w-3" />
              <span>看样片</span>
            </button>
          </>
        ) : (
          <FilmCanisterCover
            recipe={recipe}
            compact
            onQuickUploadClick={() => uploadInputRef.current?.click()}
          />
        )}

        {/* 左上角槽位与胶片模拟色标 */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5">
          <span className="font-mono-tabular rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-bold text-white backdrop-blur-sm">
            {recipe.slotCode}
          </span>
          <span
            className="font-mono-tabular rounded-md px-2 py-0.5 text-[11px] font-extrabold text-black shadow-xs"
            style={{ backgroundColor: sim.accentHex }}
          >
            {sim.shortLabel}
          </span>
          {s.shootingMode !== '未指定' && (
            <span className="font-mono-tabular rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white/90 backdrop-blur-sm">
              {s.shootingMode}
            </span>
          )}
        </div>

        {/* 右上角快捷收藏（增大触控热区到 34×34px） */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite();
          }}
          className="absolute top-2 right-2 inline-flex h-8.5 w-8.5 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition active:scale-90 hover:bg-black/80 cursor-pointer"
          aria-label={recipe.favorite ? '取消收藏' : '收藏预设'}
        >
          <Star
            className={`h-4 w-4 ${recipe.favorite ? 'fill-amber-400 text-amber-400' : 'text-white/85'}`}
          />
        </button>
      </div>

      {/* 下半部分：标题、核心参数 LCD 速览与快捷按钮 */}
      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h2 className="line-clamp-1 text-base font-bold text-[var(--deck-text)]">
              {recipe.name}
            </h2>
            <span className="shrink-0 font-mono-tabular text-[11px] text-[var(--deck-subtle)]">
              {sim.chineseName}
            </span>
          </div>

          {recipe.subtitle && (
            <p className="mt-1 line-clamp-1 text-xs text-[var(--deck-muted)]">{recipe.subtitle}</p>
          )}

          {/* 4 格核心参数 LCD 速览条 */}
          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--deck-border)] bg-[var(--deck-elevated)]/70 p-2 font-mono-tabular text-[11px]">
            <div className="flex items-center justify-between rounded-md bg-[var(--deck-surface)]/80 px-2 py-1">
              <span className="text-[var(--deck-subtle)]">DR</span>
              <span className="font-semibold text-[var(--deck-text)]">{s.dynamicRange}</span>
            </div>
            <div className="flex items-center justify-between rounded-md bg-[var(--deck-surface)]/80 px-2 py-1">
              <span className="text-[var(--deck-subtle)]">色彩</span>
              <span className="font-semibold text-[var(--deck-text)]">
                {formatSignedValue(s.color)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-md bg-[var(--deck-surface)]/80 px-2 py-1">
              <span className="text-[var(--deck-subtle)]">曲线</span>
              <span className="truncate font-semibold text-[var(--deck-text)]">
                {s.highlight !== null || s.shadow !== null
                  ? formatToneCurve(s.highlight, s.shadow)
                  : '默认'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-md bg-[var(--deck-surface)]/80 px-2 py-1">
              <span className="text-[var(--deck-subtle)]">WB</span>
              <span className="truncate font-semibold text-[var(--deck-text)]" title={s.whiteBalance}>
                {s.wbShiftR !== 0 || s.wbShiftB !== 0
                  ? `${s.whiteBalance} ${formatWbShift(s.wbShiftR, s.wbShiftB)}`
                  : s.whiteBalance}
              </span>
            </div>
          </div>

          {/* 若该预设记录了曝光三要素，以高亮芯片展示 */}
          {s.exposureTriangle && (
            <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-[var(--fuji-amber)]/30 bg-[var(--fuji-amber)]/10 px-2.5 py-1 font-mono-tabular text-[11px] text-[var(--fuji-amber)]">
              <span className="font-semibold">三要素</span>
              <span className="truncate">{s.exposureTriangle}</span>
            </div>
          )}
        </div>

        {/* 底部操作条：手机端突出“点开复刻全部参数”，同时保留复制与对比 */}
        <div className="mt-3 flex items-center justify-between border-t border-[var(--deck-border)] pt-2.5">
          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[var(--fuji-green)] xl:hidden">
            <span>查看全部参数</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </span>

          <div className="hidden flex-wrap gap-1 overflow-hidden xl:flex">
            {recipe.tags.slice(0, 2).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-[var(--deck-elevated)] px-2 py-0.5 text-[10px] text-[var(--deck-muted)]"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCompare();
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium transition active:scale-95 cursor-pointer ${
                isInCompare
                  ? 'bg-[var(--fuji-amber)] text-white'
                  : 'text-[var(--deck-muted)] hover:bg-[var(--deck-elevated)] hover:text-[var(--deck-text)]'
              }`}
              title={isInCompare ? '移出对比' : '加入参数对比'}
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              <span>{isInCompare ? '已选' : '对比'}</span>
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onCopyText();
              }}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-[var(--deck-muted)] transition active:scale-95 hover:bg-[var(--deck-elevated)] hover:text-[var(--deck-text)] cursor-pointer"
              title="一键复制预设文本参数"
            >
              {isCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[var(--fuji-green)]" />
                  <span className="text-[var(--fuji-green)]">已复制</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>复制</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
