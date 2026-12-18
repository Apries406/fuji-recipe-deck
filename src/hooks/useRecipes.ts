import { useCallback, useEffect, useState } from 'react';
import { INITIAL_RECIPES } from '@/data/initialRecipes';
import type { FujiRecipe, FujiRecipeSettings } from '@/types/recipe';

const STORAGE_KEY = 'fuji-recipe-deck:v1:recipes';

/**
 * 规范化样片路径：兼容旧版缓存的 /samples/... 绝对路径在 GitHub Pages 子路径下的访问
 */
function normalizeSamplePath(sampleImage: string | null): string | null {
  if (!sampleImage) return null;
  if (sampleImage.startsWith('/samples/')) {
    return `${import.meta.env.BASE_URL}${sampleImage.slice(1)}`;
  }
  return sampleImage;
}

/**
 * 从 localStorage 安全恢复预设列表；若首次打开或数据损坏则回退到内置初始预设
 */
function loadInitialRecipes(): FujiRecipe[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_RECIPES;
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return INITIAL_RECIPES;
    return (parsed as FujiRecipe[]).map((item) => ({
      ...item,
      sampleImage: normalizeSamplePath(item.sampleImage),
    }));
  } catch {
    return INITIAL_RECIPES;
  }
}

/**
 * 自动计算下一个相机自定义槽位号（如 C5、C6...）
 */
function getNextSlotCode(recipes: FujiRecipe[]): string {
  const maxNumber = recipes.reduce((acc, item) => {
    const match = item.slotCode.match(/^C(\d+)$/i);
    if (!match?.[1]) return acc;
    return Math.max(acc, Number.parseInt(match[1], 10));
  }, 0);
  return `C${maxNumber + 1}`;
}

/**
 * 预设核心状态管理 Hook
 * 封装增删改查、收藏、样片替换、参数实时微调、双预设对比槽以及 JSON 备份恢复
 */
export function useRecipes() {
  const [recipes, setRecipes] = useState<FujiRecipe[]>(loadInitialRecipes);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [storageWarning, setStorageWarning] = useState<string | null>(null);

  // 自动同步至 localStorage，捕获配额溢出异常并给出友好提示
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(recipes));
      setStorageWarning(null);
    } catch {
      setStorageWarning('本地存储空间已满，建议先导出 JSON 备份或减小上传样片体积。');
    }
  }, [recipes]);

  /** 新增预设 */
  const addRecipe = useCallback(
    (payload: Omit<FujiRecipe, 'id' | 'slotCode' | 'createdAt' | 'updatedAt'> & { slotCode?: string }) => {
      const now = new Date().toISOString();
      const newRecipe: FujiRecipe = {
        ...payload,
        id: `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        slotCode: payload.slotCode?.trim() || getNextSlotCode(recipes),
        createdAt: now,
        updatedAt: now,
      };
      setRecipes((prev) => [newRecipe, ...prev]);
      return newRecipe;
    },
    [recipes],
  );

  /** 更新已有预设的全部字段 */
  const updateRecipe = useCallback((id: string, patch: Partial<Omit<FujiRecipe, 'id' | 'createdAt'>>) => {
    setRecipes((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              ...patch,
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
  }, []);

  /** 仅微调某套预设的机身参数（供详情台实时滑块/拨盘调用） */
  const updateRecipeSettings = useCallback((id: string, settingsPatch: Partial<FujiRecipeSettings>) => {
    setRecipes((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              settings: { ...item.settings, ...settingsPatch },
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
  }, []);

  /** 删除预设 */
  const deleteRecipe = useCallback((id: string) => {
    setRecipes((prev) => prev.filter((item) => item.id !== id));
    setCompareIds((prev) => prev.filter((cid) => cid !== id));
  }, []);

  /** 切换收藏状态 */
  const toggleFavorite = useCallback((id: string) => {
    setRecipes((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              favorite: !item.favorite,
              updatedAt: new Date().toISOString(),
            }
          : item,
      ),
    );
  }, []);

  /** 复制一份预设作为新方案（方便基于现有配方二创） */
  const duplicateRecipe = useCallback(
    (source: FujiRecipe) => {
      const now = new Date().toISOString();
      const cloned: FujiRecipe = {
        ...source,
        id: `recipe-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        slotCode: getNextSlotCode(recipes),
        name: `${source.name} (副本)`,
        isBuiltin: false,
        createdAt: now,
        updatedAt: now,
      };
      setRecipes((prev) => [cloned, ...prev]);
      return cloned;
    },
    [recipes],
  );

  /** 切换对比选中状态（最多保留 2 套预设，超过时自动顶替最早选中的） */
  const toggleCompare = useCallback((id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1]!, id];
      return [...prev, id];
    });
  }, []);

  const clearCompare = useCallback(() => setCompareIds([]), []);

  /** 导出所有预设为 JSON 文件 */
  const exportAllAsJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(recipes, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fuji-recipe-deck-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [recipes]);

  /** 从 JSON 文本导入并合并（按 id 去重） */
  const importFromJson = useCallback((jsonText: string): { ok: boolean; count: number; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as unknown;
      if (!Array.isArray(parsed)) {
        return { ok: false, count: 0, message: 'JSON 格式不正确，需要预设数组' };
      }
      const validItems = parsed.filter(
        (item): item is FujiRecipe =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as FujiRecipe).name === 'string' &&
          typeof (item as FujiRecipe).settings === 'object',
      );
      if (validItems.length === 0) {
        return { ok: false, count: 0, message: '未找到有效的富士预设条目' };
      }

      setRecipes((prev) => {
        const existingIds = new Set(prev.map((item) => item.id));
        const merged = [...prev];
        for (const item of validItems) {
          if (existingIds.has(item.id)) {
            const idx = merged.findIndex((x) => x.id === item.id);
            if (idx >= 0) merged[idx] = item;
          } else {
            merged.unshift(item);
          }
        }
        return merged;
      });

      return { ok: true, count: validItems.length, message: `成功导入 ${validItems.length} 套富士预设` };
    } catch {
      return { ok: false, count: 0, message: 'JSON 解析失败，请检查文件内容' };
    }
  }, []);

  /** 重置为内置默认 4 套预设 */
  const resetToBuiltins = useCallback(() => {
    setRecipes(INITIAL_RECIPES);
    setCompareIds([]);
  }, []);

  return {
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
    clearCompare,
    exportAllAsJson,
    importFromJson,
    resetToBuiltins,
  };
}
