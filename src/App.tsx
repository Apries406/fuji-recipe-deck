import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useRecipes } from '@/hooks/useRecipes';
import { FILM_SIMULATIONS, type FilmSimulationCode, type FujiRecipe } from '@/types/recipe';
import { formatRecipeAsText } from '@/utils/recipeFormatter';
import { compressImageFileToDataUrl } from '@/utils/imageUtils';
import { HeaderBar } from '@/components/HeaderBar';
import { FilterToolbar } from '@/components/FilterToolbar';
import { RecipeCard } from '@/components/RecipeCard';
import { RecipeInspector } from '@/components/RecipeInspector';
import { RecipeFormModal } from '@/components/RecipeFormModal';
import { CompareModal } from '@/components/CompareModal';
import { LightboxModal } from '@/components/LightboxModal';
import { AlertTriangle, Sparkles } from 'lucide-react';

const THEME_STORAGE_KEY = 'fuji-recipe-deck:v1:theme';

/**
 * FUJI RECIPE DECK 主工作台组件
 * 采用 React 19 useDeferredValue 实现无卡顿筛选检索，桌面端双栏布局（左侧胶片灯箱 + 右侧 Q-Menu 详情台）
 */
export default function App() {
  const {
    recipes,
    compareIds,
    storageWarning,
    addRecipe,
    updateRecipe,
    updateRecipeSettings,
    deleteRecipe,
    toggleFavorite,
    duplicateRecipe,
    toggleCompare,
    exportAllAsJson,
    importFromJson,
    resetToBuiltins,
  } = useRecipes();

  // 主题状态（暗房深色 / 灯箱浅色）
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  // 筛选与检索状态
  const [selectedSim, setSelectedSim] = useState<FilmSimulationCode | 'ALL'>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const deferredQuery = useDeferredValue(searchQuery);

  // 当前在右侧详情工作台展示的预设 ID
  const [activeRecipeId, setActiveRecipeId] = useState<string>(() => recipes[0]?.id ?? '');
  // 移动端抽屉是否展开
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  // 各类弹窗与轻提示状态
  const [formModalState, setFormModalState] = useState<{ open: boolean; editing: FujiRecipe | null }>({
    open: false,
    editing: null,
  });
  const [compareOpen, setCompareOpen] = useState(false);
  const [lightboxRecipe, setLightboxRecipe] = useState<FujiRecipe | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // 同步文档主题属性与移动端浏览器状态栏 theme-color
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'light' ? '#f3f1eb' : '#0d0e10');
    }
  }, [theme]);

  // 弹窗或移动端底部复刻抽屉打开时锁定背后页面滚动，避免穿透误滑
  const hasModalOpen =
    mobileInspectorOpen || formModalState.open || compareOpen || Boolean(lightboxRecipe);
  useEffect(() => {
    if (!hasModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [hasModalOpen]);

  /** 弹出底部轻提示（2.4 秒后自动淡出） */
  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // 基于 React 19 useDeferredValue 计算筛选后的预设列表
  const filteredRecipes = useMemo(() => {
    const kw = deferredQuery.trim().toLowerCase();
    return recipes.filter((item) => {
      if (selectedSim !== 'ALL' && item.settings.filmSimulation !== selectedSim) return false;
      if (onlyFavorites && !item.favorite) return false;
      if (!kw) return true;

      const simMeta = FILM_SIMULATIONS[item.settings.filmSimulation];
      const searchable = [
        item.slotCode,
        item.name,
        item.subtitle,
        item.notes,
        item.gearNote ?? '',
        ...item.tags,
        simMeta.shortLabel,
        simMeta.englishName,
        simMeta.chineseName,
        item.settings.whiteBalance,
        item.settings.dynamicRange,
        item.settings.exposureTriangle,
      ]
        .join(' ')
        .toLowerCase();

      return searchable.includes(kw);
    });
  }, [recipes, selectedSim, onlyFavorites, deferredQuery]);

  // 确保当前激活预设始终有效，并计算在当前筛选列表中的索引以便手机端上一套/下一套快速翻页
  const activeRecipe = useMemo(() => {
    return (
      recipes.find((item) => item.id === activeRecipeId) ??
      filteredRecipes[0] ??
      recipes[0] ??
      null
    );
  }, [recipes, filteredRecipes, activeRecipeId]);

  const navList = filteredRecipes.length > 0 ? filteredRecipes : recipes;
  const activeNavIndex = activeRecipe
    ? navList.findIndex((item) => item.id === activeRecipe.id)
    : -1;

  const handleStepRecipe = (delta: -1 | 1) => {
    if (navList.length <= 1 || activeNavIndex < 0) return;
    const nextIndex = (activeNavIndex + delta + navList.length) % navList.length;
    const nextItem = navList[nextIndex];
    if (nextItem) setActiveRecipeId(nextItem.id);
  };

  /** 一键复制纯文本富士参数 */
  const handleCopyRecipeText = async (recipe: FujiRecipe) => {
    const text = formatRecipeAsText(recipe);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // 降级兜底复制
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(recipe.id);
    showToast(`已复制「${recipe.name}」参数，可直接粘贴至备忘录`);
    window.setTimeout(() => {
      setCopiedId((current) => (current === recipe.id ? null : current));
    }, 1800);
  };

  /** 为任意预设快捷上传/替换样片 */
  const handleUploadSample = async (recipeId: string, file: File) => {
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      updateRecipe(recipeId, {
        sampleImage: dataUrl,
        sampleCaption: `自定义上传样片 · ${file.name}`,
      });
      showToast('实拍样片已更新并自动保存');
    } catch {
      showToast('样片读取失败，请确认选择的是有效图片文件');
    }
  };

  /** 导入 JSON 备份文件 */
  const handleImportJsonFile = async (file: File) => {
    const content = await file.text();
    const res = importFromJson(content);
    showToast(res.message);
  };

  /** 恢复内置初始预设 */
  const handleResetBuiltins = () => {
    if (window.confirm('确认恢复为初始内置的 4 套富士预设吗？当前未备份的自定义预设将被重置。')) {
      resetToBuiltins();
      showToast('已恢复初始 4 套富士预设');
    }
  };

  /** 删除指定预设 */
  const handleDeleteRecipe = (recipe: FujiRecipe) => {
    if (window.confirm(`确定要删除「${recipe.name}」吗？`)) {
      deleteRecipe(recipe.id);
      setMobileInspectorOpen(false);
      showToast(`已删除「${recipe.name}」`);
    }
  };

  return (
    <div className="bg-light-table flex min-h-[100dvh] flex-col">
      <HeaderBar
        totalCount={recipes.length}
        compareCount={compareIds.length}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onOpenCreate={() => setFormModalState({ open: true, editing: null })}
        onOpenCompare={() => setCompareOpen(true)}
        onExportJson={() => {
          exportAllAsJson();
          showToast('已导出全部预设 JSON 备份');
        }}
        onImportJsonFile={handleImportJsonFile}
        onResetBuiltins={handleResetBuiltins}
      />

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-3.5 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:gap-5 sm:px-6 sm:py-5">
        {storageWarning && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{storageWarning}</span>
          </div>
        )}

        {/* 胶片模拟筛选与搜索栏 */}
        <FilterToolbar
          recipes={recipes}
          selectedSim={selectedSim}
          onSelectSim={setSelectedSim}
          onlyFavorites={onlyFavorites}
          onToggleOnlyFavorites={() => setOnlyFavorites((prev) => !prev)}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
        />

        {/* 主体双栏工作台：左侧预设灯箱网格 + 右侧 Q-Menu 详情检视台 */}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          <section className="xl:col-span-7">
            {filteredRecipes.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--deck-border-strong)] bg-[var(--deck-surface)]/70 px-6 py-16 text-center">
                <Sparkles className="mb-3 h-8 w-8 text-[var(--fuji-green)] opacity-80" />
                <p className="text-sm font-semibold text-[var(--deck-text)]">没有找到匹配的富士预设</p>
                <p className="mt-1 text-xs text-[var(--deck-muted)]">
                  试试切换胶片模拟筛选、清空搜索词，或者点击右上角录入一套新配方
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSim('ALL');
                    setOnlyFavorites(false);
                    setSearchQuery('');
                  }}
                  className="mt-4 rounded-lg border border-[var(--deck-border-strong)] bg-[var(--deck-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--deck-text)] cursor-pointer"
                >
                  重置筛选条件
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {filteredRecipes.map((recipe) => (
                  <RecipeCard
                    key={recipe.id}
                    recipe={recipe}
                    isSelected={activeRecipe?.id === recipe.id}
                    isInCompare={compareIds.includes(recipe.id)}
                    isCopied={copiedId === recipe.id}
                    onSelect={() => {
                      setActiveRecipeId(recipe.id);
                      setMobileInspectorOpen(true);
                    }}
                    onToggleFavorite={() => toggleFavorite(recipe.id)}
                    onCopyText={() => handleCopyRecipeText(recipe)}
                    onToggleCompare={() => {
                      toggleCompare(recipe.id);
                      showToast(
                        compareIds.includes(recipe.id)
                          ? `已将「${recipe.name}」移出对比`
                          : `已将「${recipe.name}」加入对比台`,
                      );
                    }}
                    onOpenLightbox={() => setLightboxRecipe(recipe)}
                    onUploadSample={(file) => handleUploadSample(recipe.id, file)}
                  />
                ))}
              </div>
            )}
          </section>

          {/* 桌面端右侧常驻 Q-Menu 详情工作台 */}
          {activeRecipe && (
            <div className="hidden xl:sticky xl:top-24 xl:col-span-5 xl:block">
              <RecipeInspector
                recipe={activeRecipe}
                isCopied={copiedId === activeRecipe.id}
                onCopyText={() => handleCopyRecipeText(activeRecipe)}
                onEdit={() => setFormModalState({ open: true, editing: activeRecipe })}
                onDuplicate={() => {
                  const cloned = duplicateRecipe(activeRecipe);
                  setActiveRecipeId(cloned.id);
                  showToast(`已复制为新槽位 ${cloned.slotCode}`);
                }}
                onDelete={() => handleDeleteRecipe(activeRecipe)}
                onOpenLightbox={() => setLightboxRecipe(activeRecipe)}
                onUploadSample={(file) => handleUploadSample(activeRecipe.id, file)}
                onPatchSettings={(patch) => updateRecipeSettings(activeRecipe.id, patch)}
              />
            </div>
          )}
        </div>
      </main>

      {/* 手机 / 平板端全屏底部 Sheet 复刻抽屉 */}
      {mobileInspectorOpen && activeRecipe && (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center sm:p-4 xl:hidden"
          onClick={() => setMobileInspectorOpen(false)}
        >
          <div
            className="flex w-full justify-center sm:max-w-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <RecipeInspector
              recipe={activeRecipe}
              isCopied={copiedId === activeRecipe.id}
              isMobileSheet
              currentIndex={activeNavIndex >= 0 ? activeNavIndex : undefined}
              totalCount={navList.length}
              onPrevRecipe={() => handleStepRecipe(-1)}
              onNextRecipe={() => handleStepRecipe(1)}
              onClose={() => setMobileInspectorOpen(false)}
              onCopyText={() => handleCopyRecipeText(activeRecipe)}
              onEdit={() => setFormModalState({ open: true, editing: activeRecipe })}
              onDuplicate={() => {
                const cloned = duplicateRecipe(activeRecipe);
                setActiveRecipeId(cloned.id);
                showToast(`已复制为新槽位 ${cloned.slotCode}`);
              }}
              onDelete={() => handleDeleteRecipe(activeRecipe)}
              onOpenLightbox={() => setLightboxRecipe(activeRecipe)}
              onUploadSample={(file) => handleUploadSample(activeRecipe.id, file)}
              onPatchSettings={(patch) => updateRecipeSettings(activeRecipe.id, patch)}
            />
          </div>
        </div>
      )}

      {/* 新建 / 编辑预设弹窗 */}
      {formModalState.open && (
        <RecipeFormModal
          editingRecipe={formModalState.editing}
          onClose={() => setFormModalState({ open: false, editing: null })}
          onSave={(payload) => {
            if (payload.id) {
              const { id, ...rest } = payload;
              updateRecipe(id, rest);
              showToast(`已保存「${payload.name}」修改`);
            } else {
              const created = addRecipe(payload);
              setActiveRecipeId(created.id);
              showToast(`已录入新预设「${created.name}」至 ${created.slotCode}`);
            }
          }}
        />
      )}

      {/* 双预设参数 Diff 对比台 */}
      {compareOpen && (
        <CompareModal
          recipes={recipes}
          initialCompareIds={compareIds}
          onClose={() => setCompareOpen(false)}
        />
      )}

      {/* 样片全屏大图灯箱 */}
      {lightboxRecipe && (
        <LightboxModal recipe={lightboxRecipe} onClose={() => setLightboxRecipe(null)} />
      )}

      {/* 底部全局 Toast 轻提示（避让底部安全区） */}
      {toastMessage && (
        <div className="pointer-events-none fixed right-1/2 bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] z-50 w-max max-w-[90vw] translate-x-1/2 rounded-full border border-[var(--fuji-green)]/45 bg-[#121518]/95 px-4 py-2 text-center text-xs font-medium text-[#f2f0ea] shadow-xl backdrop-blur-md">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
