import { FILM_SIMULATIONS, type FilmSimulationCode, type FujiRecipe } from '@/types/recipe';
import { Search, Star, X } from 'lucide-react';

interface FilterToolbarProps {
  /** 全量预设（用于动态计算各胶片模拟数量） */
  recipes: FujiRecipe[];
  /** 当前选中的胶片模拟筛选，'ALL' 表示全部 */
  selectedSim: FilmSimulationCode | 'ALL';
  onSelectSim: (sim: FilmSimulationCode | 'ALL') => void;
  /** 是否仅看收藏 */
  onlyFavorites: boolean;
  onToggleOnlyFavorites: () => void;
  /** 搜索关键词 */
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

/**
 * 胶片模拟快速筛选与搜索工具栏
 * 手机端胶片模拟胶囊单行横向滑动，不占纵向空间；搜索框提供原生 search 键盘提示
 */
export function FilterToolbar({
  recipes,
  selectedSim,
  onSelectSim,
  onlyFavorites,
  onToggleOnlyFavorites,
  searchQuery,
  onSearchChange,
}: FilterToolbarProps) {
  const simCounts = recipes.reduce<Partial<Record<FilmSimulationCode, number>>>((acc, item) => {
    const code = item.settings.filmSimulation;
    acc[code] = (acc[code] ?? 0) + 1;
    return acc;
  }, {});

  const availableSims = Object.keys(simCounts) as FilmSimulationCode[];

  return (
    <div className="flex flex-col gap-2.5 rounded-2xl border border-[var(--deck-border)] bg-[var(--deck-surface)]/85 p-3 backdrop-blur-sm sm:p-3.5 lg:flex-row lg:items-center lg:justify-between">
      {/* 左侧胶片模拟拨盘式筛选胶囊（移动端支持单行顺滑横滑） */}
      <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto sm:flex-wrap">
        <button
          type="button"
          onClick={() => onSelectSim('ALL')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition active:scale-95 cursor-pointer ${
            selectedSim === 'ALL'
              ? 'bg-[var(--deck-text)] text-[var(--deck-bg)] shadow-xs'
              : 'bg-[var(--deck-elevated)] text-[var(--deck-muted)] hover:text-[var(--deck-text)]'
          }`}
        >
          <span>全部</span>
          <span className="font-mono-tabular text-[10px] opacity-75">{recipes.length}</span>
        </button>

        {availableSims.map((code) => {
          const meta = FILM_SIMULATIONS[code];
          const active = selectedSim === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => onSelectSim(code)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition active:scale-95 cursor-pointer ${
                active
                  ? 'border-transparent text-black shadow-xs'
                  : 'border-[var(--deck-border)] bg-[var(--deck-elevated)] text-[var(--deck-muted)] hover:border-[var(--deck-border-strong)] hover:text-[var(--deck-text)]'
              }`}
              style={active ? { backgroundColor: meta.accentHex } : undefined}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: active ? '#0d0e10' : meta.accentHex }}
              />
              <span className="font-mono-tabular font-bold">{meta.shortLabel}</span>
              <span className="hidden sm:inline">{meta.chineseName}</span>
              <span className="font-mono-tabular text-[10px] opacity-75">{simCounts[code]}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onToggleOnlyFavorites}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition active:scale-95 cursor-pointer ${
            onlyFavorites
              ? 'border-amber-400/50 bg-amber-400/15 text-amber-400'
              : 'border-[var(--deck-border)] bg-[var(--deck-elevated)] text-[var(--deck-muted)] hover:text-[var(--deck-text)]'
          }`}
        >
          <Star className={`h-3.5 w-3.5 ${onlyFavorites ? 'fill-amber-400' : ''}`} />
          <span>收藏</span>
        </button>
      </div>

      {/* 右侧搜索输入框 */}
      <div className="relative w-full lg:w-72">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--deck-subtle)]" />
        <input
          type="search"
          enterKeyHint="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="搜索预设名、标签、NC、4700K..."
          className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] py-2 pr-8 pl-8.5 text-xs text-[var(--deck-text)] placeholder:text-[var(--deck-subtle)] focus:border-[var(--fuji-green)] focus:outline-none sm:py-1.5"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[var(--deck-subtle)] hover:text-[var(--deck-text)] cursor-pointer"
            aria-label="清空搜索"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
