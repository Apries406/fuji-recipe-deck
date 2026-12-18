import { useActionState, useRef, useState } from 'react';
import {
  FILM_SIMULATIONS,
  type DynamicRange,
  type EffectStrength,
  type FilmSimulationCode,
  type FujiRecipe,
  type FujiRecipeSettings,
  type ShootingMode,
} from '@/types/recipe';
import { createDefaultSettings, parseFujiRecipeText } from '@/utils/recipeParser';
import { compressImageFileToDataUrl } from '@/utils/imageUtils';
import { ImagePlus, Sparkles, Trash2, X } from 'lucide-react';

interface RecipeFormModalProps {
  /** 若传入预设则为编辑模式，否则为新建模式 */
  editingRecipe: FujiRecipe | null;
  /** 关闭弹窗 */
  onClose: () => void;
  /** 提交保存回调 */
  onSave: (
    data: Omit<FujiRecipe, 'id' | 'createdAt' | 'updatedAt'> & { id?: string },
  ) => void;
}

interface FormActionState {
  error: string | null;
}

const SHOOTING_MODES: ShootingMode[] = ['M档', 'A档', 'S档', 'P档', '自动', '未指定'];
const DYNAMIC_RANGES: DynamicRange[] = ['DR100', 'DR200', 'DR400', '自动', 'DR-P 弱', 'DR-P 强'];
const EFFECT_STRENGTHS: EffectStrength[] = ['关', '弱', '强', '未指定'];

/**
 * 新建 / 编辑富士预设弹窗
 * 特性：
 * 1. 基于 React 19 useActionState 管理表单提交流程与校验错误
 * 2. 支持粘贴小红书/备忘录纯文本，一键智能解析全部富士机身参数
 * 3. 支持上传本地实拍样片并自动等比压缩
 */
export function RecipeFormModal({ editingRecipe, onClose, onSave }: RecipeFormModalProps) {
  const [rawPasteText, setRawPasteText] = useState('');
  const [parseFeedback, setParseFeedback] = useState<string | null>(null);

  const [slotCode, setSlotCode] = useState(editingRecipe?.slotCode ?? '');
  const [name, setName] = useState(editingRecipe?.name ?? '');
  const [subtitle, setSubtitle] = useState(editingRecipe?.subtitle ?? '');
  const [tagsText, setTagsText] = useState(editingRecipe?.tags.join(', ') ?? '');
  const [gearNote, setGearNote] = useState(editingRecipe?.gearNote ?? '');
  const [notes, setNotes] = useState(editingRecipe?.notes ?? '');
  const [sampleImage, setSampleImage] = useState<string | null>(editingRecipe?.sampleImage ?? null);
  const [settings, setSettings] = useState<FujiRecipeSettings>(
    editingRecipe?.settings ?? createDefaultSettings(),
  );
  const [uploadingImage, setUploadingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  /** 更新单个机身参数字段 */
  const patchSetting = <K extends keyof FujiRecipeSettings>(key: K, value: FujiRecipeSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  /** 一键解析小红书或纯文本配方 */
  const handleSmartParse = () => {
    if (!rawPasteText.trim()) {
      setParseFeedback('请先粘贴一段富士参数文本再点击解析。');
      return;
    }
    const parsed = parseFujiRecipeText(rawPasteText);
    if (parsed.name && !name.trim()) setName(parsed.name);
    if (parsed.subtitle && !subtitle.trim()) setSubtitle(parsed.subtitle);
    setSettings(parsed.settings);

    if (parsed.matchedFields.length > 0) {
      setParseFeedback(`已自动识别 ${parsed.matchedFields.length} 项参数：${parsed.matchedFields.join('、')}`);
    } else {
      setParseFeedback('未识别到标准富士参数行，请检查是否包含“胶片模拟：NC”等键值格式。');
    }
  };

  /** 上传并压缩本地样片 */
  const handleSampleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setSampleImage(dataUrl);
    } catch {
      setParseFeedback('样片处理失败，请更换 JPG/PNG/WebP 图片重试。');
    } finally {
      setUploadingImage(false);
      event.target.value = '';
    }
  };

  /** React 19 useActionState 表单提交动作 */
  const [actionState, formAction, isPending] = useActionState<FormActionState, FormData>(
    async (_prevState) => {
      if (!name.trim()) {
        return { error: '请填写预设名称（例如：室内复古胶片）' };
      }

      const tags = tagsText
        .split(/[,，、\s]+/)
        .map((item) => item.trim())
        .filter(Boolean);

      onSave({
        id: editingRecipe?.id,
        slotCode: slotCode.trim(),
        name: name.trim(),
        subtitle: subtitle.trim(),
        tags,
        sampleImage,
        sampleCaption: editingRecipe?.sampleCaption,
        gearNote: gearNote.trim(),
        notes: notes.trim(),
        settings,
        favorite: editingRecipe?.favorite ?? false,
        isBuiltin: editingRecipe?.isBuiltin ?? false,
      });

      onClose();
      return { error: null };
    },
    { error: null },
  );

  /** 解析可选数字输入（空字符串代表未指定 null） */
  const parseNullableNumber = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const num = Number.parseFloat(raw);
    return Number.isFinite(num) ? num : null;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingRecipe ? '编辑富士预设' : '录入新的富士胶片预设'}
        className="flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--deck-border-strong)] bg-[var(--deck-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 弹窗头部 */}
        <div className="flex items-center justify-between border-b border-[var(--deck-border)] bg-[var(--deck-elevated)] px-5 py-3.5">
          <div>
            <h2 className="text-base font-bold text-[var(--deck-text)]">
              {editingRecipe ? `编辑预设 · ${editingRecipe.slotCode}` : '录入新的富士胶片预设'}
            </h2>
            <p className="text-xs text-[var(--deck-muted)]">
              支持直接粘贴小红书参数文本自动识别，或手动逐项精调
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--deck-muted)] hover:bg-[var(--deck-surface)] hover:text-[var(--deck-text)] cursor-pointer"
            aria-label="关闭弹窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 表单内容区 */}
        <form action={formAction} className="flex flex-1 flex-col overflow-hidden">
          <div className="scroll-contain flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
            {/* 一键粘贴文本智能解析模块 */}
            {!editingRecipe && (
              <div className="rounded-xl border border-[var(--fuji-green)]/30 bg-[var(--fuji-green)]/5 p-3.5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fuji-green)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    文本一键解析（小红书 / 备忘录参数直接贴）
                  </span>
                  <button
                    type="button"
                    onClick={handleSmartParse}
                    className="rounded-lg bg-[var(--fuji-green)] px-3 py-1 text-xs font-semibold text-[#08150f] transition hover:brightness-110 cursor-pointer"
                  >
                    智能识别填入
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={rawPasteText}
                  onChange={(e) => setRawPasteText(e.target.value)}
                  placeholder={`示例：\n🌟万能参数（日系通吃）\n胶片模拟：NC\n白平衡：r-2.b1\n色温：4700k\n色调曲线：H-2 S-2\n色彩：+3\n动态范围：DR400`}
                  className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] p-2.5 text-xs text-[var(--deck-text)] placeholder:text-[var(--deck-subtle)] focus:border-[var(--fuji-green)] focus:outline-none"
                />
                {parseFeedback && (
                  <p className="mt-1.5 text-[11px] text-[var(--fuji-green)]">{parseFeedback}</p>
                )}
              </div>
            )}

            {/* 基础信息 + 样片上传 */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="space-y-3 md:col-span-2">
                <div className="grid grid-cols-3 gap-3">
                  <label className="col-span-2 block">
                    <span className="mb-1 block text-xs font-medium text-[var(--deck-muted)]">
                      预设名称 *
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="例如：🍋 室内复古胶片"
                      className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-3 py-2 text-xs text-[var(--deck-text)] focus:border-[var(--fuji-green)] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-[var(--deck-muted)]">
                      槽位号（可选）
                    </span>
                    <input
                      type="text"
                      value={slotCode}
                      onChange={(e) => setSlotCode(e.target.value)}
                      placeholder="自动如 C5"
                      className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-3 py-2 text-xs text-[var(--deck-text)] focus:border-[var(--fuji-green)] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--deck-muted)]">
                    副标题 / 风格一句话
                  </span>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="例如：胶片感满满，直出的神！！"
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-3 py-2 text-xs text-[var(--deck-text)] focus:border-[var(--fuji-green)] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-[var(--deck-muted)]">
                    场景标签（逗号或空格分隔）
                  </span>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="室内, 复古胶片, 咖啡馆"
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-3 py-2 text-xs text-[var(--deck-text)] focus:border-[var(--fuji-green)] focus:outline-none"
                  />
                </label>
              </div>

              {/* 样片上传区域 */}
              <div className="flex flex-col">
                <span className="mb-1 block text-xs font-medium text-[var(--deck-muted)]">
                  实拍样片（可选）
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSampleFileChange}
                  className="hidden"
                />
                {sampleImage ? (
                  <div className="relative flex-1 min-h-[148px] overflow-hidden rounded-xl border border-[var(--deck-border)] bg-black/40">
                    <img src={sampleImage} alt="样片预览" className="h-full w-full object-cover" />
                    <div className="absolute right-2 bottom-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="rounded-md bg-black/70 px-2 py-1 text-[11px] text-white hover:bg-black/90 cursor-pointer"
                      >
                        更换
                      </button>
                      <button
                        type="button"
                        onClick={() => setSampleImage(null)}
                        className="rounded-md bg-red-600/80 p-1 text-white hover:bg-red-600 cursor-pointer"
                        title="移除样片"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadingImage}
                    className="flex flex-1 min-h-[148px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--deck-border-strong)] bg-[var(--deck-bg)] text-xs text-[var(--deck-muted)] transition hover:border-[var(--fuji-green)] hover:text-[var(--deck-text)] cursor-pointer"
                  >
                    <ImagePlus className="h-6 w-6 opacity-70" />
                    <span>{uploadingImage ? '压缩处理中...' : '点击上传实拍样片'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* 富士核心参数网格 */}
            <div className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-elevated)]/45 p-4">
              <h3 className="font-mono-tabular mb-3 text-xs font-bold tracking-wider text-[var(--deck-text)] uppercase">
                FUJIFILM 机身核心参数
              </h3>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">胶片模拟</span>
                  <select
                    value={settings.filmSimulation}
                    onChange={(e) =>
                      patchSetting('filmSimulation', e.target.value as FilmSimulationCode)
                    }
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  >
                    {Object.values(FILM_SIMULATIONS).map((sim) => (
                      <option key={sim.code} value={sim.code}>
                        {sim.shortLabel} · {sim.chineseName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">拍摄档位</span>
                  <select
                    value={settings.shootingMode}
                    onChange={(e) => patchSetting('shootingMode', e.target.value as ShootingMode)}
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  >
                    {SHOOTING_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">动态范围</span>
                  <select
                    value={settings.dynamicRange}
                    onChange={(e) => patchSetting('dynamicRange', e.target.value as DynamicRange)}
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  >
                    {DYNAMIC_RANGES.map((dr) => (
                      <option key={dr} value={dr}>
                        {dr}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">白平衡 / 色温</span>
                  <input
                    type="text"
                    value={settings.whiteBalance}
                    onChange={(e) => patchSetting('whiteBalance', e.target.value)}
                    placeholder="自动 / Auto 环境优先 / 4700K"
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">WB 红青偏移 R (-9~+9)</span>
                  <input
                    type="number"
                    min={-9}
                    max={9}
                    value={settings.wbShiftR}
                    onChange={(e) => patchSetting('wbShiftR', Number.parseInt(e.target.value || '0', 10))}
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">WB 蓝黄偏移 B (-9~+9)</span>
                  <input
                    type="number"
                    min={-9}
                    max={9}
                    value={settings.wbShiftB}
                    onChange={(e) => patchSetting('wbShiftB', Number.parseInt(e.target.value || '0', 10))}
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">高光 Highlight (-2~+4)</span>
                  <input
                    type="number"
                    min={-2}
                    max={4}
                    step={0.5}
                    value={settings.highlight ?? ''}
                    onChange={(e) => patchSetting('highlight', parseNullableNumber(e.target.value))}
                    placeholder="留空为默认"
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">阴影 Shadow (-2~+4)</span>
                  <input
                    type="number"
                    min={-2}
                    max={4}
                    step={0.5}
                    value={settings.shadow ?? ''}
                    onChange={(e) => patchSetting('shadow', parseNullableNumber(e.target.value))}
                    placeholder="留空为默认"
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">色彩 Color (-4~+4)</span>
                  <input
                    type="number"
                    min={-4}
                    max={4}
                    value={settings.color ?? ''}
                    onChange={(e) => patchSetting('color', parseNullableNumber(e.target.value))}
                    placeholder="例如 2 或 3"
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">锐度 Sharpness (-4~+4)</span>
                  <input
                    type="number"
                    min={-4}
                    max={4}
                    value={settings.sharpness ?? ''}
                    onChange={(e) => patchSetting('sharpness', parseNullableNumber(e.target.value))}
                    placeholder="留空为默认"
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">高ISO降噪 NR (-4~+4)</span>
                  <input
                    type="number"
                    min={-4}
                    max={4}
                    value={settings.highIsoNr ?? ''}
                    onChange={(e) => patchSetting('highIsoNr', parseNullableNumber(e.target.value))}
                    placeholder="常见为 -2"
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">颗粒效果 Grain</span>
                  <input
                    type="text"
                    value={settings.grainEffect}
                    onChange={(e) => patchSetting('grainEffect', e.target.value)}
                    placeholder="关 / 无 / 弱小 / 强大"
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">色彩效果 CCR</span>
                  <select
                    value={settings.colorChromeEffect}
                    onChange={(e) =>
                      patchSetting('colorChromeEffect', e.target.value as EffectStrength)
                    }
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  >
                    {EFFECT_STRENGTHS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">彩色FX蓝色 CCB</span>
                  <select
                    value={settings.colorChromeFxBlue}
                    onChange={(e) =>
                      patchSetting('colorChromeFxBlue', e.target.value as EffectStrength)
                    }
                    className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  >
                    {EFFECT_STRENGTHS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-[11px] text-[var(--deck-muted)]">推荐三要素（可选）</span>
                  <input
                    type="text"
                    value={settings.exposureTriangle}
                    onChange={(e) => patchSetting('exposureTriangle', e.target.value)}
                    placeholder="SS 1/550 · f/1.4 · ISO 640"
                    className="font-mono-tabular w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-2.5 py-2 text-xs text-[var(--deck-text)]"
                  />
                </label>
              </div>
            </div>

            {/* 器材与拍摄心得备注 */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[var(--deck-muted)]">
                  器材 / 光线建议
                </span>
                <input
                  type="text"
                  value={gearNote}
                  onChange={(e) => setGearNote(e.target.value)}
                  placeholder="例如：X-M5 + 25mm f/1.7 窗边散射光"
                  className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-3 py-2 text-xs text-[var(--deck-text)]"
                />
              </label>

              <label className="block">
                <span className="mb-1 block text-xs font-medium text-[var(--deck-muted)]">
                  配方心得备注
                </span>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="记录适用场景或避坑提示..."
                  className="w-full rounded-lg border border-[var(--deck-border)] bg-[var(--deck-bg)] px-3 py-2 text-xs text-[var(--deck-text)]"
                />
              </label>
            </div>

            {actionState.error && (
              <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                {actionState.error}
              </p>
            )}
          </div>

          {/* 底部提交栏 */}
          <div className="flex items-center justify-end gap-2 border-t border-[var(--deck-border)] bg-[var(--deck-elevated)] px-5 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-surface)] px-4 py-2 text-xs font-medium text-[var(--deck-muted)] hover:text-[var(--deck-text)] cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-xl bg-[var(--fuji-green)] px-5 py-2 text-xs font-semibold text-[#08150f] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {isPending ? '保存中...' : editingRecipe ? '保存修改' : '保存到预设台'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
