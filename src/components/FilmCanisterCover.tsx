import { FILM_SIMULATIONS, type FujiRecipe } from '@/types/recipe';
import { formatToneCurve, formatWbShift } from '@/utils/recipeFormatter';
import { Upload } from 'lucide-react';

interface FilmCanisterCoverProps {
  /** 当前预设实体 */
  recipe: FujiRecipe;
  /** 可选：点击上传样片按钮的回调 */
  onQuickUploadClick?: () => void;
  /** 紧凑模式（用于卡片封面）或宽松模式（用于详情台头部） */
  compact?: boolean;
}

/**
 * 富士胶片暗盒风封面占位组件
 * 当某套预设尚未上传实拍样片时，基于其胶片模拟代码与核心参数动态渲染暗盒视觉卡片
 */
export function FilmCanisterCover({
  recipe,
  onQuickUploadClick,
  compact = false,
}: FilmCanisterCoverProps) {
  const sim = FILM_SIMULATIONS[recipe.settings.filmSimulation];
  const s = recipe.settings;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden select-none"
      style={{
        background: `linear-gradient(135deg, ${sim.secondaryHex} 0%, #121417 68%, #0c0d0f 100%)`,
      }}
    >
      {/* 顶部胶片齿孔饰带：卡片紧凑模式时外层已悬浮槽位与收藏星标，留白避让防遮挡 */}
      {compact ? (
        <div className="h-9 shrink-0" />
      ) : (
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
          <span className="font-mono-tabular text-[10px] tracking-[0.22em] text-white/60 uppercase">
            FUJIFILM // 36 EXP
          </span>
          <span
            className="font-mono-tabular rounded px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-black"
            style={{ backgroundColor: sim.accentHex }}
          >
            {s.dynamicRange}
          </span>
        </div>
      )}

      {/* 居中胶片模拟大字标 */}
      <div className={`relative z-10 flex flex-col justify-center px-5 ${compact ? 'py-2' : 'py-7'}`}>
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span
              className={`font-mono-tabular font-black tracking-tight ${compact ? 'text-4xl' : 'text-5xl'}`}
              style={{ color: sim.accentHex }}
            >
              {sim.shortLabel}
            </span>
            <span className="font-mono-tabular truncate text-xs tracking-widest text-white/75 uppercase">
              {sim.englishName}
            </span>
          </div>
          {compact && (
            <span
              className="font-mono-tabular shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold text-black"
              style={{ backgroundColor: sim.accentHex }}
            >
              {s.dynamicRange}
            </span>
          )}
        </div>
        <p className="mt-1.5 text-xs text-white/70">{sim.chineseName} · {sim.character}</p>

        {/* 参数微型条形码指示区 */}
        <div className="mt-4 flex flex-wrap gap-1.5 font-mono-tabular text-[10px] text-white/80">
          <span className="rounded bg-black/35 px-2 py-0.5 border border-white/10">
            WB {s.whiteBalance}
          </span>
          {(s.wbShiftR !== 0 || s.wbShiftB !== 0) && (
            <span className="rounded bg-black/35 px-2 py-0.5 border border-white/10">
              {formatWbShift(s.wbShiftR, s.wbShiftB)}
            </span>
          )}
          <span className="rounded bg-black/35 px-2 py-0.5 border border-white/10">
            {formatToneCurve(s.highlight, s.shadow)}
          </span>
        </div>
      </div>

      {/* 底部待配图提示与快捷上传 */}
      <div className="relative z-10 flex items-center justify-between border-t border-white/10 bg-black/25 px-4 py-2">
        <span className="font-mono-tabular text-[10px] text-white/50">
          SLOT {recipe.slotCode} · 暂无样片
        </span>
        {onQuickUploadClick && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickUploadClick();
            }}
            className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/10 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-white/20 cursor-pointer"
          >
            <Upload className="h-3 w-3" />
            上传样片
          </button>
        )}
      </div>

      {/* 装饰性大圆环水印 */}
      <div
        className="pointer-events-none absolute -right-10 -bottom-10 h-40 w-40 rounded-full border-[18px] opacity-15"
        style={{ borderColor: sim.accentHex }}
      />
    </div>
  );
}
