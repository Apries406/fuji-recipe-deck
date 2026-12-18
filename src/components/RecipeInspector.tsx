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
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CopyPlus,
  Download,
  Expand,
  Pencil,
  RotateCcw,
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
  /** 是否以移动端全屏底部抽屉形态渲染 */
  isMobileSheet?: boolean;
  /** 当前在列表中的序号与总数（用于手机端上一套/下一套快速翻页） */
  currentIndex?: number;
  totalCount?: number;
  /** 切换到上一套/下一套预设 */
  onPrevRecipe?: () => void;
  onNextRecipe?: () => void;
  /** 关闭抽屉（仅移动端/窄屏形态下显示关闭按钮） */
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
 * 富士相机 Q-Menu 沉浸式复刻工作台
 * 核心体验：
 * 1. 样片 + 全部机身参数置顶呈现，掏出手机即可一眼照抄
 * 2. 点击任意参数项即可打勾标记“已在相机上设好”，方便逐项复刻不漏项
 * 3. 下方附带实时色调曲线、白平衡偏移网格与拨盘微调能力
 */
export function RecipeInspector({
  recipe,
  isCopied,
  isMobileSheet = false,
  currentIndex,
  totalCount,
  onPrevRecipe,
  onNextRecipe,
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
  /** 按预设 ID 记录本次会话已勾选复刻的参数代码，方便多套来回切换时不丢失进度 */
  const [checkedByRecipe, setCheckedByRecipe] = useState<Record<string, string[]>>({});
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const sim = FILM_SIMULATIONS[recipe.settings.filmSimulation];
  const s = recipe.settings;

  const checkedCodes = checkedByRecipe[recipe.id] ?? [];

  /** 切换单项参数的复刻完成状态 */
  const toggleParamChecked = (code: string) => {
    setCheckedByRecipe((prev) => {
      const current = prev[recipe.id] ?? [];
      const next = current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code];
      return { ...prev, [recipe.id]: next };
    });
  };

  /** 清空当前预设的勾选进度 */
  const resetChecked = () => {
    setCheckedByRecipe((prev) => ({ ...prev, [recipe.id]: [] }));
  };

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

  /**
   * 富士 Q-Menu 全部机身参数清单
   * 按摄影师在富士相机里设置的自然顺序排列：胶片模拟 -> 档位 -> 动态范围 -> 白平衡/偏移 -> 曲线 -> 色彩/锐度/降噪 -> 效果/颗粒
   */
  const qMenuCells: Array<{
    code: string;
    label: string;
    value: string;
    highlight?: boolean;
    /** 标记该项是否为明确设置值（非“未指定”/“—”），用于计算核心复刻项 */
    isConfigured: boolean;
  }> = [
    {
      code: 'FILM',
      label: '胶片模拟',
      value: `${sim.shortLabel} · ${sim.chineseName}`,
      highlight: true,
      isConfigured: true,
    },
    {
      code: 'MODE',
      label: '拍摄档位',
      value: s.shootingMode,
      isConfigured: s.shootingMode !== '未指定',
    },
    {
      code: 'DR',
      label: '动态范围',
      value: s.dynamicRange,
      isConfigured: true,
    },
    {
      code: 'WB',
      label: '白平衡',
      value: s.whiteBalance,
      isConfigured: Boolean(s.whiteBalance),
    },
    {
      code: 'SHIFT',
      label: 'WB 偏移',
      value: formatWbShift(s.wbShiftR, s.wbShiftB),
      isConfigured: s.wbShiftR !== 0 || s.wbShiftB !== 0,
    },
    {
      code: 'TONE',
      label: '色调曲线',
      value: formatToneCurve(s.highlight, s.shadow),
      isConfigured: s.highlight !== null || s.shadow !== null,
    },
    {
      code: 'COLOR',
      label: '色彩',
      value: formatSignedValue(s.color),
      isConfigured: s.color !== null,
    },
    {
      code: 'SHARP',
      label: '锐度',
      value: formatSignedValue(s.sharpness),
      isConfigured: s.sharpness !== null,
    },
    {
      code: 'NR',
      label: '高ISO降噪',
      value: formatSignedValue(s.highIsoNr),
      isConfigured: s.highIsoNr !== null,
    },
    {
      code: 'CCR',
      label: '色彩效果',
      value: s.colorChromeEffect,
      isConfigured: s.colorChromeEffect !== '未指定',
    },
    {
      code: 'CCB',
      label: 'FX 蓝色',
      value: s.colorChromeFxBlue,
      isConfigured: s.colorChromeFxBlue !== '未指定',
    },
    {
      code: 'GRAIN',
      label: '颗粒效果',
      value: s.grainEffect || '未指定',
      isConfigured: Boolean(s.grainEffect && s.grainEffect !== '未指定'),
    },
  ];

  // 若该预设包含推荐曝光三要素，追加为复刻项方便直接对照
  if (s.exposureTriangle) {
    qMenuCells.push({
      code: 'EXP',
      label: '参考三要素',
      value: s.exposureTriangle,
      isConfigured: true,
    });
  }

  const configuredCount = qMenuCells.filter((c) => c.isConfigured).length;
  const checkedCount = checkedCodes.length;
  const isAllDone = checkedCount >= configuredCount && configuredCount > 0;

  return (
    <aside
      className={`flex flex-col overflow-hidden border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] shadow-xl shadow-black/25 ${
        isMobileSheet
          ? 'h-[94dvh] w-full rounded-t-3xl border-b-0 sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl sm:border-b'
          : 'rounded-2xl'
      }`}
    >
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        onChange={handleSampleChange}
        className="hidden"
      />

      {/* 手机端 Sheet 顶部拖拽指示条 */}
      {isMobileSheet && (
        <div className="flex shrink-0 justify-center bg-[var(--deck-elevated)]/85 pt-2.5 pb-1 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-[var(--deck-border-strong)]" />
        </div>
      )}

      {/* 顶部机背栏：槽位号 + 标题 + 快捷操作 */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--deck-border)] bg-[var(--deck-elevated)]/85 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="font-mono-tabular shrink-0 rounded-md px-2 py-0.5 text-xs font-extrabold text-black"
            style={{ backgroundColor: sim.accentHex }}
          >
            {recipe.slotCode}
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-[var(--deck-text)] sm:text-base">
              {recipe.name}
            </h2>
            <p className="font-mono-tabular truncate text-[10px] tracking-wider text-[var(--deck-subtle)] uppercase">
              {sim.shortLabel} · {sim.englishName}
              {currentIndex !== undefined && totalCount ? ` · ${currentIndex + 1}/${totalCount}` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--deck-muted)] transition active:scale-95 hover:bg-[var(--deck-surface)] hover:text-[var(--deck-text)] cursor-pointer"
            title="完整编辑预设"
            aria-label="编辑预设"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="hidden h-9 w-9 items-center justify-center rounded-lg text-[var(--deck-muted)] transition active:scale-95 hover:bg-[var(--deck-surface)] hover:text-[var(--deck-text)] sm:inline-flex cursor-pointer"
            title="复制为新预设"
            aria-label="复制预设"
          >
            <CopyPlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--deck-muted)] transition active:scale-95 hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
            title="删除该预设"
            aria-label="删除预设"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="ml-0.5 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--deck-surface)] text-[var(--deck-text)] transition active:scale-95 cursor-pointer"
              aria-label="关闭详情"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          )}
        </div>
      </div>

      {/* 主体可滚动内容区：样片 + 全部复刻参数置顶，图表与微调紧随其后 */}
      <div className="scroll-contain flex-1 space-y-4 overflow-y-auto p-4">
        {/* 1. 高清样片区（点击图片可直接全屏放大） */}
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-[var(--deck-border)] bg-black/40 sm:aspect-[16/10]">
          {recipe.sampleImage ? (
            <>
              <img
                src={recipe.sampleImage}
                alt={recipe.name}
                onClick={onOpenLightbox}
                className="h-full w-full cursor-zoom-in object-cover"
              />
              <div className="absolute right-2.5 bottom-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition active:scale-95 hover:bg-black/85 cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>换样片</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenLightbox}
                  className="inline-flex items-center gap-1 rounded-lg bg-black/65 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition active:scale-95 hover:bg-black/85 cursor-pointer"
                >
                  <Expand className="h-3.5 w-3.5" />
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

        {/* 2. 富士全部参数复刻清单（核心区域：点一项打勾一项，照着相机轻松抄完） */}
        <div>
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[var(--deck-text)]">
                全部机身参数（点按可打勾复刻）
              </span>
              <span
                className={`font-mono-tabular rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isAllDone
                    ? 'bg-[var(--fuji-green)] text-[#08150f]'
                    : 'bg-[var(--deck-elevated)] text-[var(--deck-muted)]'
                }`}
              >
                {isAllDone ? '已全部复刻 ✓' : `${checkedCount}/${qMenuCells.length}`}
              </span>
            </div>

            {checkedCount > 0 && (
              <button
                type="button"
                onClick={resetChecked}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-[var(--deck-muted)] transition active:scale-95 hover:bg-[var(--deck-elevated)] hover:text-[var(--deck-text)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>重置</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {qMenuCells.map((cell) => {
              const isChecked = checkedCodes.includes(cell.code);
              const isFullWidth = cell.code === 'EXP';

              return (
                <button
                  key={cell.code}
                  type="button"
                  onClick={() => toggleParamChecked(cell.code)}
                  className={`group relative flex min-h-[58px] flex-col justify-between rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.97] cursor-pointer ${
                    isFullWidth ? 'col-span-2 sm:col-span-3' : ''
                  } ${
                    isChecked
                      ? 'border-[var(--fuji-green)]/70 bg-[var(--fuji-green)]/12'
                      : cell.isConfigured
                        ? 'border-[var(--deck-border-strong)] bg-[var(--deck-bg)]/90'
                        : 'border-[var(--deck-border)] bg-[var(--deck-bg)]/45 opacity-65'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="text-[11px] font-medium text-[var(--deck-muted)]">
                      {cell.label}
                    </span>
                    {isChecked ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--fuji-green)]" />
                    ) : (
                      <span className="font-mono-tabular text-[9px] tracking-wider text-[var(--deck-subtle)] opacity-75">
                        {cell.code}
                      </span>
                    )}
                  </div>
                  <p
                    className={`font-mono-tabular mt-1 truncate text-sm font-bold ${
                      isChecked ? 'line-through opacity-75' : ''
                    }`}
                    style={{
                      color: isChecked
                        ? 'var(--fuji-green)'
                        : cell.highlight
                          ? sim.accentHex
                          : 'var(--deck-text)',
                    }}
                    title={cell.value}
                  >
                    {cell.value}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. 配方说明与拍摄建议 */}
        {(recipe.subtitle || recipe.notes || recipe.gearNote) && (
          <div className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-elevated)]/45 p-3">
            {recipe.subtitle && (
              <p className="text-xs font-medium leading-relaxed text-[var(--deck-text)]">
                {recipe.subtitle}
              </p>
            )}
            {recipe.notes && (
              <p className="mt-1 text-xs leading-relaxed text-[var(--deck-muted)]">
                {recipe.notes}
              </p>
            )}
            {recipe.gearNote && (
              <p className="mt-2 inline-block rounded-md border border-[var(--deck-border)] bg-[var(--deck-surface)] px-2 py-1 text-[11px] text-[var(--deck-muted)]">
                📷 {recipe.gearNote}
              </p>
            )}
          </div>
        )}

        {/* 4. 实时可视化双仪表：色调曲线 + 白平衡偏移坐标网格 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <ToneCurveChart highlight={s.highlight} shadow={s.shadow} accentHex={sim.accentHex} />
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

        {/* 5. 实时拨盘微调开关 */}
        <div className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-elevated)]/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-[var(--fuji-green)]" />
              <span className="truncate text-xs font-semibold text-[var(--deck-text)]">
                实时拨盘微调
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLiveDialOpen((prev) => !prev)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-95 cursor-pointer ${
                liveDialOpen
                  ? 'bg-[var(--fuji-green)] text-[#08150f]'
                  : 'bg-[var(--deck-surface)] text-[var(--deck-muted)] hover:text-[var(--deck-text)]'
              }`}
            >
              {liveDialOpen ? '收起拨盘' : '开启微调'}
            </button>
          </div>

          {liveDialOpen && (
            <div className="mt-3.5 grid grid-cols-1 gap-3.5 border-t border-[var(--deck-border)] pt-3 sm:grid-cols-2">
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
                  <div className="mb-1.5 flex items-center justify-between text-xs">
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
                    className="h-2 w-full accent-[var(--fuji-green)] cursor-pointer"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 底部固定操作栏（适配 iPhone 底部安全区，手机端支持直接切换上一套/下一套） */}
      <div
        className={`flex shrink-0 items-center gap-2 border-t border-[var(--deck-border)] bg-[var(--deck-elevated)]/95 px-3.5 pt-3 ${
          isMobileSheet ? 'pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]' : 'pb-3.5'
        }`}
      >
        {isMobileSheet && onPrevRecipe && onNextRecipe && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onPrevRecipe}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] text-[var(--deck-text)] transition active:scale-95 cursor-pointer"
              aria-label="上一套预设"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={onNextRecipe}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] text-[var(--deck-text)] transition active:scale-95 cursor-pointer"
              aria-label="下一套预设"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onCopyText}
          className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--fuji-green)] px-3 text-xs font-semibold text-[#08150f] transition active:scale-[0.98] hover:brightness-110 cursor-pointer"
        >
          {isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          <span>{isCopied ? '已复制参数' : '复制参数'}</span>
        </button>

        <button
          type="button"
          onClick={handleExportPng}
          disabled={exportingCard}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] px-3 text-xs font-medium text-[var(--deck-text)] transition active:scale-[0.98] hover:bg-[var(--deck-elevated)] disabled:opacity-60 cursor-pointer"
        >
          <Download className="h-4 w-4" />
          <span className="hidden sm:inline">{exportingCard ? '生成中...' : '导出分享卡 PNG'}</span>
          <span className="sm:hidden">{exportingCard ? '生成中' : '存图'}</span>
        </button>
      </div>
    </aside>
  );
}
