import { useState } from 'react';
import { FILM_SIMULATIONS, type FujiRecipe } from '@/types/recipe';
import { formatSignedValue, formatToneCurve, formatWbShift } from '@/utils/recipeFormatter';
import { GitCompareArrows, X } from 'lucide-react';
import { ToneCurveChart } from './ToneCurveChart';

interface CompareModalProps {
  /** 全量预设列表，允许在对比台内随时切换左右两侧预设 */
  recipes: FujiRecipe[];
  /** 外部已勾选的对比预设 ID 列表（0~2 个） */
  initialCompareIds: string[];
  onClose: () => void;
}

/**
 * 双预设参数并排 Diff 对比台
 * 自动标出两套富士配方的所有参数差异，适合快速决定出门带哪套或写入机身 C1/C2 槽位
 */
export function CompareModal({ recipes, initialCompareIds, onClose }: CompareModalProps) {
  const [leftId, setLeftId] = useState<string>(initialCompareIds[0] ?? recipes[0]?.id ?? '');
  const [rightId, setRightId] = useState<string>(
    initialCompareIds[1] ?? recipes[1]?.id ?? recipes[0]?.id ?? '',
  );

  const leftRecipe = recipes.find((r) => r.id === leftId) ?? recipes[0];
  const rightRecipe = recipes.find((r) => r.id === rightId) ?? recipes[1] ?? recipes[0];

  if (!leftRecipe || !rightRecipe) return null;

  const leftSim = FILM_SIMULATIONS[leftRecipe.settings.filmSimulation];
  const rightSim = FILM_SIMULATIONS[rightRecipe.settings.filmSimulation];

  /** 构建逐项对比矩阵 */
  const rows: Array<{ label: string; leftVal: string; rightVal: string }> = [
    {
      label: '胶片模拟',
      leftVal: `${leftSim.shortLabel} (${leftSim.chineseName})`,
      rightVal: `${rightSim.shortLabel} (${rightSim.chineseName})`,
    },
    { label: '拍摄档位', leftVal: leftRecipe.settings.shootingMode, rightVal: rightRecipe.settings.shootingMode },
    { label: '动态范围', leftVal: leftRecipe.settings.dynamicRange, rightVal: rightRecipe.settings.dynamicRange },
    { label: '白平衡', leftVal: leftRecipe.settings.whiteBalance, rightVal: rightRecipe.settings.whiteBalance },
    {
      label: '白平衡偏移',
      leftVal: formatWbShift(leftRecipe.settings.wbShiftR, leftRecipe.settings.wbShiftB),
      rightVal: formatWbShift(rightRecipe.settings.wbShiftR, rightRecipe.settings.wbShiftB),
    },
    {
      label: '色调曲线',
      leftVal: formatToneCurve(leftRecipe.settings.highlight, leftRecipe.settings.shadow),
      rightVal: formatToneCurve(rightRecipe.settings.highlight, rightRecipe.settings.shadow),
    },
    {
      label: '色彩 Color',
      leftVal: formatSignedValue(leftRecipe.settings.color),
      rightVal: formatSignedValue(rightRecipe.settings.color),
    },
    {
      label: '锐度 Sharpness',
      leftVal: formatSignedValue(leftRecipe.settings.sharpness),
      rightVal: formatSignedValue(rightRecipe.settings.sharpness),
    },
    {
      label: '高ISO降噪 NR',
      leftVal: formatSignedValue(leftRecipe.settings.highIsoNr),
      rightVal: formatSignedValue(rightRecipe.settings.highIsoNr),
    },
    {
      label: '色彩效果 CCR',
      leftVal: leftRecipe.settings.colorChromeEffect,
      rightVal: rightRecipe.settings.colorChromeEffect,
    },
    {
      label: '彩色FX蓝色 CCB',
      leftVal: leftRecipe.settings.colorChromeFxBlue,
      rightVal: rightRecipe.settings.colorChromeFxBlue,
    },
    {
      label: '颗粒效果',
      leftVal: leftRecipe.settings.grainEffect || '未指定',
      rightVal: rightRecipe.settings.grainEffect || '未指定',
    },
    {
      label: '曝光三要素',
      leftVal: leftRecipe.settings.exposureTriangle || '—',
      rightVal: rightRecipe.settings.exposureTriangle || '—',
    },
  ];

  const diffCount = rows.filter((row) => row.leftVal !== row.rightVal).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="预设参数 Diff 对比台"
        className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between border-b border-[var(--deck-border)] bg-[var(--deck-elevated)] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <GitCompareArrows className="h-4.5 w-4.5 text-[var(--fuji-amber)]" />
            <div>
              <h2 className="text-base font-bold text-[var(--deck-text)]">预设参数 Diff 对比台</h2>
              <p className="text-xs text-[var(--deck-muted)]">
                共发现 <span className="font-mono-tabular font-bold text-[var(--fuji-amber)]">{diffCount}</span> 项参数差异（已高亮标出）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--deck-muted)] hover:bg-[var(--deck-surface)] hover:text-[var(--deck-text)] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 内容滚动区 */}
        <div className="scroll-contain flex-1 space-y-4 overflow-y-auto p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:p-5">
          {/* 选择对比双槽 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              { title: '方案 A', value: leftId, onChange: setLeftId, recipe: leftRecipe, sim: leftSim },
              { title: '方案 B', value: rightId, onChange: setRightId, recipe: rightRecipe, sim: rightSim },
            ].map((slot) => (
              <div key={slot.title} className="space-y-3 rounded-xl border border-[var(--deck-border)] bg-[var(--deck-bg)] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tabular text-[11px] font-bold text-[var(--deck-subtle)]">
                    {slot.title}
                  </span>
                  <select
                    value={slot.value}
                    onChange={(e) => slot.onChange(e.target.value)}
                    className="flex-1 rounded-lg border border-[var(--deck-border)] bg-[var(--deck-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--deck-text)]"
                  >
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        [{r.slotCode}] {r.name} ({r.settings.filmSimulation})
                      </option>
                    ))}
                  </select>
                </div>

                <ToneCurveChart
                  highlight={slot.recipe.settings.highlight}
                  shadow={slot.recipe.settings.shadow}
                  accentHex={slot.sim.accentHex}
                />
              </div>
            ))}
          </div>

          {/* 逐项差异对比表 */}
          <div className="overflow-hidden rounded-xl border border-[var(--deck-border)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--deck-border)] bg-[var(--deck-elevated)] text-[var(--deck-muted)]">
                  <th className="w-36 px-3.5 py-2.5 font-semibold">机身参数项</th>
                  <th className="px-3.5 py-2.5 font-semibold">{leftRecipe.name}</th>
                  <th className="px-3.5 py-2.5 font-semibold">{rightRecipe.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--deck-border)]">
                {rows.map((row) => {
                  const isDiff = row.leftVal !== row.rightVal;
                  return (
                    <tr
                      key={row.label}
                      className={isDiff ? 'bg-[var(--fuji-amber)]/8' : 'bg-transparent'}
                    >
                      <td className="px-3.5 py-2.5 font-medium text-[var(--deck-muted)]">
                        <div className="flex items-center gap-1.5">
                          <span>{row.label}</span>
                          {isDiff && (
                            <span className="font-mono-tabular rounded bg-[var(--fuji-amber)]/20 px-1 py-0.5 text-[9px] font-bold text-[var(--fuji-amber)]">
                              DIFF
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="font-mono-tabular px-3.5 py-2.5 font-semibold text-[var(--deck-text)]">
                        {row.leftVal}
                      </td>
                      <td className="font-mono-tabular px-3.5 py-2.5 font-semibold text-[var(--deck-text)]">
                        {row.rightVal}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
