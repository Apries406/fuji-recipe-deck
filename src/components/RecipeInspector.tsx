import { useRef, useState } from 'react';
import { FILM_SIMULATIONS, type FujiRecipe, type FujiRecipeSettings } from '@/types/recipe';
import {
  exportRecipeCardPng,
  formatSignedValue,
  formatToneCurve,
  formatWbShift,
} from '@/utils/recipeFormatter';
import {
  Check,
  Copy,
  CopyPlus,
  Download,
  Expand,
  Pencil,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { FilmCanisterCover } from './FilmCanisterCover';
import { ToneCurveChart } from './ToneCurveChart';
import { WhiteBalanceGrid } from './WhiteBalanceGrid';

interface RecipeInspectorProps {
  /** 当前检视的预设 */
  recipe: FujiRecipe;
  /** 是否刚完成复制 */
  isCopied: boolean;
  /** 关闭抽屉（仅窄屏弹窗形态下显示关闭按钮） */
  onClose?: () => void;
  /** 一键复制纯文本参数 */
  onCopyText: () => void;
  /** 打开完整编辑弹窗 */
  onEdit: () => void;
  /** 复制为新预设 */
  onDuplicate: () => void;
  /** 删除当前预设 */
  onDelete: () => void;
  /** 全屏灯箱看样片 */
  onOpenLightbox: () => void;
  /** 更换/上传本地样片 */
  onUploadSample: (file: File) => void;
  /** 实时微调机身参数（同步持久化） */
  onPatchSettings: (patch: Partial<FujiRecipeSettings>) => void;
}

/**
 * 富士相机 Q-Menu 沉浸式详情与实时调参工作台
 * 左侧为卡片流时，右侧固定展示该面板，方便摄影师对照机身 Q 菜单逐项设置或现场微调
 */
export function RecipeInspector({
  recipe,
  isCopied,
  onClose,
  onCopyText,
  onEdit,
  onDuplicate,
  onDelete,
  onOpenLightbox,
  onUploadSample,
  onPatchSettings,
}: RecipeInspectorProps) {
  const [liveDialOpen, setLiveDialOpen] = useState(false);
  const [exportingCard, setExportingCard] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const sim = FILM_SIMULATIONS[recipe.settings.filmSimulation];
  const s = recipe.settings;

  const handleExportPng = async () => {
    setExportingCard(true);
    try {
      await exportRecipeCardPng(recipe);
    } finally {
      setExportingCard(false);
    }
  };

  const handleSampleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) onUploadSample(file);
    event.target.value = '';
  };

  /** 富士 Q 菜单 12 宫格参数定义 */
  const qMenuCells: Array<{ code: string; label: string; value: string; highlight?: boolean }> = [
    { code: 'FILM', label: '胶片模拟', value: `${sim.shortLabel} · ${sim.chineseName}`, highlight: true },
    { code: 'MODE', label: '拍摄档位', value: s.shootingMode },
    { code: 'DR', label: '动态范围', value: s.dynamicRange },
    { code: 'WB', label: '白平衡', value: s.whiteBalance },
    { code: 'SHIFT', label: 'WB 偏移', value: formatWbShift(s.wbShiftR, s.wbShiftB) },
    { code: 'TONE', label: '色调曲线', value: formatToneCurve(s.highlight, s.shadow) },
    { code: 'COLOR', label: '色彩', value: formatSignedValue(s.color) },
    { code: 'SHARP', label: '锐度', value: formatSignedValue(s.sharpness) },
    { code: 'NR', label: '高ISO降噪', value: formatSignedValue(s.highIsoNr) },
    { code: 'CCR', label: '色彩效果', value: s.colorChromeEffect },
    { code: 'CCB', label: 'FX 蓝色', value: s.colorChromeFxBlue },
    { code: 'GRAIN', label: '颗粒效果', value: s.grainEffect || '未指定' },
  ];

  return (
    <aside className="flex flex-col overflow-hidden rounded-2xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] shadow-xl shadow-black/20">
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleSampleChange}
        className="hidden"
      />

      {/* 顶部机背栏：槽位号 + 标题 + 关闭/编辑 */}
      <div className="flex items-center justify-between border-b border-[var(--deck-border)] bg-[var(--deck-elevated)]/80 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="font-mono-tabular shrink-0 rounded px-2 py-0.5 text-xs font-extrabold text-black"
            style={{ backgroundColor: sim.accentHex }}
          >
            {recipe.slotCode}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[var(--deck-text)]">{recipe.name}</h2>
            <p className="font-mono-tabular text-[10px] tracking-wider text-[var(--deck-subtle)] uppercase">
              Q-MENU INSPECTOR · {sim.englishName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--deck-muted)] transition hover:bg-[var(--deck-surface)] hover:text-[var(--deck-text)] cursor-pointer"
            title="完整编辑预设"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--deck-muted)] transition hover:bg-[var(--deck-surface)] hover:text-[var(--deck-text)] cursor-pointer"
            title="复制为新预设"
          >
            <CopyPlus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--deck-muted)] transition hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
            title="删除该预设"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="ml-1 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--deck-muted)] transition hover:bg-[var(--deck-surface)] hover:text-[var(--deck-text)] cursor-pointer"
              aria-label="关闭详情"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* 主体可滚动内容区 */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* 样片展示区 */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[var(--deck-border)] bg-black/40">
          {recipe.sampleImage ? (
            <>
              <img
                src={recipe.sampleImage}
                alt={recipe.name}
                className="h-full w-full object-cover"
              />
              <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-black/85 cursor-pointer"
                >
                  <Upload className="h-3 w-3" />
                  <span>换样片</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLightbox}
                  className="inline-flex items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-black/85 cursor-pointer"
                >
                  <Expand className="h-3 w-3" />
                  <span>大图</span>
                </button>
              </div>
            </>
          ) : (
            <FilmCanisterCover
              recipe={recipe}
              onQuickUploadClick={() => uploadInputRef.current?.click()}
            />
          )}
        </div>

        {/* 副标题与标签 */}
        <div>
          {recipe.subtitle && (
            <p className="text-xs leading-relaxed text-[var(--deck-text)]">{recipe.subtitle}</p>
          )}
          {recipe.notes && (
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--deck-muted)]">{recipe.notes}</p>
          )}
          {(recipe.gearNote || s.exposureTriangle) && (
            <div className="mt-2.5 flex flex-wrap gap-2">
              {s.exposureTriangle && (
                <span className="font-mono-tabular rounded-lg border border-[var(--fuji-amber)]/35 bg-[var(--fuji-amber)]/10 px-2.5 py-1 text-[11px] font-medium text-[var(--fuji-amber)]">
                  三要素：{s.exposureTriangle}
                </span>
              )}
              {recipe.gearNote && (
                <span className="rounded-lg border border-[var(--deck-border)] bg-[var(--deck-elevated)] px-2.5 py-1 text-[11px] text-[var(--deck-muted)]">
                  {recipe.gearNote}
                </span>
              )}
            </div>
          )}
        </div>

        {/* 实时可视化双仪表：色调曲线 + 白平衡偏移坐标网格 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ToneCurveChart
            highlight={s.highlight}
            shadow={s.shadow}
            accentHex={sim.accentHex}
          />
          <WhiteBalanceGrid
            whiteBalance={s.whiteBalance}
            shiftR={s.wbShiftR}
            shiftB={s.wbShiftB}
            onShiftChange={
              liveDialOpen
                ? (nextR, nextB) => onPatchSettings({ wbShiftR: nextR, wbShiftB: nextB })
                : undefined
            }
          />
        </div>

        {/* 实时拨盘微调开关 */}
        <div className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-elevated)]/60 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--fuji-green)]" />
              <span className="text-xs font-semibold text-[var(--deck-text)]">实时拨盘微调</span>
              <span className="text-[11px] text-[var(--deck-subtle)]">
                {liveDialOpen ? '可直接点击上方 WB 网格或拖动滑块' : '展开现场精调 H/S/色彩/WB'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLiveDialOpen((prev) => !prev)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                liveDialOpen
                  ? 'bg-[var(--fuji-green)] text-[#08150f]'
                  : 'bg-[var(--deck-surface)] text-[var(--deck-muted)] hover:text-[var(--deck-text)]'
              }`}
            >
              {liveDialOpen ? '收起拨盘' : '开启微调'}
            </button>
          </div>

          {liveDialOpen && (
            <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[var(--deck-border)] pt-3 sm:grid-cols-2">
              {[
                {
                  key: 'highlight' as const,
                  label: '高光 Highlight',
                  min: -2,
                  max: 4,
                  step: 0.5,
                  value: s.highlight ?? 0,
                },
                {
                  key: 'shadow' as const,
                  label: '阴影 Shadow',
                  min: -2,
                  max: 4,
                  step: 0.5,
                  value: s.shadow ?? 0,
                },
                {
                  key: 'color' as const,
                  label: '色彩 Color',
                  min: -4,
                  max: 4,
                  step: 1,
                  value: s.color ?? 0,
                },
                {
                  key: 'sharpness' as const,
                  label: '锐度 Sharpness',
                  min: -4,
                  max: 4,
                  step: 1,
                  value: s.sharpness ?? 0,
                },
                {
                  key: 'highIsoNr' as const,
                  label: '高ISO降噪 NR',
                  min: -4,
                  max: 4,
                  step: 1,
                  value: s.highIsoNr ?? 0,
                },
              ].map((dial) => (
                <label key={dial.key} className="block">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-[var(--deck-muted)]">{dial.label}</span>
                    <span className="font-mono-tabular font-bold text-[var(--deck-text)]">
                      {formatSignedValue(dial.value)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={dial.min}
                    max={dial.max}
                    step={dial.step}
                    value={dial.value}
                    onChange={(e) =>
                      onPatchSettings({ [dial.key]: Number.parseFloat(e.target.value) })
                    }
                    className="h-1.5 w-full accent-[var(--fuji-green)] cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* 富士机背 Q-Menu 12 宫格参数矩阵 */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono-tabular text-[11px] font-semibold tracking-wider text-[var(--deck-muted)] uppercase">
              CAMERA Q-MENU PARAMETERS
            </span>
            <span className="text-[11px] text-[var(--deck-subtle)]">对照富士机身快速抄录</span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {qMenuCells.map((cell) => (
              <div
                key={cell.code}
                className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-bg)]/80 px-3 py-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-[var(--deck-subtle)]">{cell.label}</span>
                  <span className="font-mono-tabular text-[9px] tracking-wider text-[var(--deck-subtle)] opacity-70">
                    {cell.code}
                  </span>
                </div>
                <p
                  className="font-mono-tabular mt-1 truncate text-xs font-bold"
                  style={{ color: cell.highlight ? sim.accentHex : 'var(--deck-text)' }}
                  title={cell.value}
                >
                  {cell.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 底部快捷导出栏 */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--deck-border)] bg-[var(--deck-elevated)]/80 p-3.5">
        <button
          type="button"
          onClick={onCopyText}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--fuji-green)] px-3.5 py-2.5 text-xs font-semibold text-[#08150f] transition hover:brightness-110 cursor-pointer"
        >
          {isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{isCopied ? '已复制参数文本' : '一键复制配方'}</span>
        </button>

        <button
          type="button"
          onClick={handleExportPng}
          disabled={exportingCard}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] px-3.5 py-2.5 text-xs font-medium text-[var(--deck-text)] transition hover:bg-[var(--deck-elevated)] disabled:opacity-60 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span>{exportingCard ? '生成中...' : '导出分享卡 PNG'}</span>
        </button>
      </div>
    </aside>
  );
}
