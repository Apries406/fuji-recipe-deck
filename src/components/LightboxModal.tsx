import { useEffect } from 'react';
import { FILM_SIMULATIONS, type FujiRecipe } from '@/types/recipe';
import { formatSignedValue, formatToneCurve, formatWbShift } from '@/utils/recipeFormatter';
import { X } from 'lucide-react';

interface LightboxModalProps {
  /** 需要全屏预览样片的预设 */
  recipe: FujiRecipe;
  onClose: () => void;
}

/**
 * 暗房样片全屏灯箱查看器
 * 支持 Esc 快捷键关闭，底部以 EXIF 胶片条风格呈现该样片的核心配方摘要
 */
export function LightboxModal({ recipe, onClose }: LightboxModalProps) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  if (!recipe.sampleImage) return null;

  const sim = FILM_SIMULATIONS[recipe.settings.filmSimulation];
  const s = recipe.settings;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/92 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
        aria-label="关闭大图预览"
      >
        <X className="h-5 w-5" />
      </button>

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${recipe.name} 样片全屏预览`}
        className="flex max-h-[88dvh] max-w-5xl flex-col items-center overflow-hidden rounded-2xl border border-white/15 bg-[#101214]"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={recipe.sampleImage}
          alt={recipe.name}
          className="max-h-[70dvh] w-auto object-contain"
        />

        <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3 text-xs text-white/90">
          <div className="flex items-center gap-2.5">
            <span
              className="font-mono-tabular rounded px-2 py-0.5 text-[11px] font-extrabold text-black"
              style={{ backgroundColor: sim.accentHex }}
            >
              {sim.shortLabel}
            </span>
            <span className="font-bold">{recipe.name}</span>
            {recipe.sampleCaption && (
              <span className="hidden text-white/55 sm:inline">· {recipe.sampleCaption}</span>
            )}
          </div>

          <div className="font-mono-tabular flex flex-wrap items-center gap-2 text-[11px] text-white/75">
            <span>{s.dynamicRange}</span>
            <span>·</span>
            <span>WB {s.whiteBalance}</span>
            {(s.wbShiftR !== 0 || s.wbShiftB !== 0) && (
              <>
                <span>·</span>
                <span>{formatWbShift(s.wbShiftR, s.wbShiftB)}</span>
              </>
            )}
            <span>·</span>
            <span>{formatToneCurve(s.highlight, s.shadow)}</span>
            {s.color !== null && (
              <>
                <span>·</span>
                <span>色彩 {formatSignedValue(s.color)}</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
