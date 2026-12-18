import type {
  DynamicRange,
  EffectStrength,
  FilmSimulationCode,
  FujiRecipeSettings,
  ShootingMode,
} from '@/types/recipe';

/**
 * 文本解析结果结构
 * 包含提取到的预设标题、副标题、核心参数与已识别的字段数量，方便界面向用户展示解析反馈
 */
export interface ParsedRecipeResult {
  name: string;
  subtitle: string;
  settings: FujiRecipeSettings;
  matchedFields: string[];
}

/**
 * 创建一套空白默认富士参数
 */
export function createDefaultSettings(): FujiRecipeSettings {
  return {
    filmSimulation: 'NC',
    shootingMode: '未指定',
    dynamicRange: '自动',
    whiteBalance: '自动',
    colorTemperatureK: null,
    wbShiftR: 0,
    wbShiftB: 0,
    highlight: null,
    shadow: null,
    color: null,
    sharpness: null,
    highIsoNr: null,
    colorChromeEffect: '未指定',
    colorChromeFxBlue: '未指定',
    grainEffect: '关',
    clarity: null,
    exposureCompensation: '',
    exposureTriangle: '',
  };
}

/**
 * 解析文本中的胶片模拟简称或中文名称
 */
function parseFilmSimulation(raw: string): FilmSimulationCode | null {
  const upper = raw.toUpperCase();
  if (/CLASSIC\s*NEG|经典负片|\bNC\b/.test(upper)) return 'NC';
  if (/CLASSIC\s*CHROME|经典正片|\bCC\b/.test(upper)) return 'CC';
  if (/NOSTALGIC\s*NEG|怀旧负片|\bNN\b/.test(upper)) return 'NN';
  if (/REALA/.test(upper)) return 'REALA';
  if (/VELVIA|鲜艳/.test(upper)) return 'VELVIA';
  if (/ASTIA|柔和/.test(upper)) return 'ASTIA';
  if (/PRO\s*NEG\.?\s*HI|\bNH\b/.test(upper)) return 'PRO_NEG_HI';
  if (/PRO\s*NEG\.?\s*STD|\bNS\b/.test(upper)) return 'PRO_NEG_STD';
  if (/ETERNA|电影/.test(upper)) return 'ETERNA';
  if (/ACROS/.test(upper)) return 'ACROS';
  if (/MONO|黑白/.test(upper)) return 'MONO';
  if (/PROVIA|标准/.test(upper)) return 'PROVIA';
  return null;
}

/**
 * 解析强/弱/关档位
 */
function parseEffectStrength(raw: string): EffectStrength | null {
  if (/强|STRONG/i.test(raw)) return '强';
  if (/弱|WEAK/i.test(raw)) return '弱';
  if (/关|无|OFF|NONE/i.test(raw)) return '关';
  return null;
}

/**
 * 解析带符号数字（支持 +3 / -2 / 0 / -1.5 等）
 */
function parseSignedNumber(raw: string): number | null {
  const match = raw.match(/([+-]?\d+(?:\.\d+)?)/);
  if (!match?.[1]) return null;
  const parsed = Number.parseFloat(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * 解析动态范围（200% / DR400 / 自动等）
 */
function parseDynamicRange(raw: string): DynamicRange | null {
  const upper = raw.toUpperCase();
  if (/400/.test(upper)) return 'DR400';
  if (/200/.test(upper)) return 'DR200';
  if (/100/.test(upper)) return 'DR100';
  if (/自动|AUTO/.test(upper)) return '自动';
  if (/DR-?P.*强/.test(upper)) return 'DR-P 强';
  if (/DR-?P.*弱/.test(upper)) return 'DR-P 弱';
  return null;
}

/**
 * 解析拍摄档位（M档 / A档 / S档 / P档）
 */
function parseShootingMode(raw: string): ShootingMode | null {
  const upper = raw.toUpperCase();
  if (/\bM\b|M档|手动/.test(upper)) return 'M档';
  if (/\bA\b|A档|光圈优先/.test(upper)) return 'A档';
  if (/\bS\b|S档|快门优先/.test(upper)) return 'S档';
  if (/\bP\b|P档/.test(upper)) return 'P档';
  if (/AUTO|自动/.test(upper)) return '自动';
  return null;
}

/**
 * 富士预设自然语言 / 小红书笔记一键智能解析器
 * 支持逐行提取键值对，也兼容无冒号的行（如单独一行的 "A档"、"三要素ss1/550 f1.4 iso640"）
 */
export function parseFujiRecipeText(input: string): ParsedRecipeResult {
  const settings = createDefaultSettings();
  const matchedFields: string[] = [];
  let name = '';
  let subtitle = '';

  const lines = input
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? '';
    const colonMatch = line.match(/^([^：:]+)[：:]\s*(.+)$/);

    // 首行若不是键值对，通常为预设标题（如 "🍋室内复古胶片（胶片感满满，直出的神！！）"）
    if (index === 0 && !colonMatch) {
      const parenMatch = line.match(/^(.+?)[（(](.+)[)）]$/);
      if (parenMatch?.[1] && parenMatch[2]) {
        name = parenMatch[1].trim();
        subtitle = parenMatch[2].trim();
      } else {
        name = line;
      }
      continue;
    }

    // 处理独立成行的拍摄档位（例如 "A档"）
    if (!colonMatch && /^[MASP]\s*档$/i.test(line)) {
      const mode = parseShootingMode(line);
      if (mode) {
        settings.shootingMode = mode;
        matchedFields.push('档位');
      }
      continue;
    }

    // 处理曝光三要素（兼容无冒号写法，如 "三要素ss1/550 f1.4 iso640"）
    if (/三要素|SS\s*\d|ISO\s*\d/i.test(line)) {
      const cleaned = line.replace(/^三要素[：:\s]*/i, '').trim();
      if (cleaned) {
        settings.exposureTriangle = cleaned;
        matchedFields.push('曝光三要素');
      }
      continue;
    }

    if (!colonMatch) continue;
    const key = (colonMatch[1] ?? '').trim();
    const value = (colonMatch[2] ?? '').trim();

    if (/胶片模拟|胶片|FILM/i.test(key)) {
      const sim = parseFilmSimulation(value);
      if (sim) {
        settings.filmSimulation = sim;
        matchedFields.push('胶片模拟');
      }
      continue;
    }

    if (/档位|模式|MODE/i.test(key)) {
      const mode = parseShootingMode(value);
      if (mode) {
        settings.shootingMode = mode;
        matchedFields.push('档位');
      }
      continue;
    }

    if (/色调曲线|色彩曲线|曲线|TONE/i.test(key)) {
      const hMatch = value.match(/H\s*([+-]?\d+(?:\.\d+)?)/i);
      const sMatch = value.match(/S\s*([+-]?\d+(?:\.\d+)?)/i);
      if (hMatch?.[1]) settings.highlight = Number.parseFloat(hMatch[1]);
      if (sMatch?.[1]) settings.shadow = Number.parseFloat(sMatch[1]);
      if (hMatch || sMatch) matchedFields.push('色调曲线');
      continue;
    }

    if (/动态范围|DR/i.test(key)) {
      const dr = parseDynamicRange(value);
      if (dr) {
        settings.dynamicRange = dr;
        matchedFields.push('动态范围');
      }
      continue;
    }

    if (/色温|KELVIN/i.test(key)) {
      const kMatch = value.match(/(\d{4})\s*K?/i);
      if (kMatch?.[1]) {
        const kelvin = Number.parseInt(kMatch[1], 10);
        settings.colorTemperatureK = kelvin;
        settings.whiteBalance = `${kelvin}K`;
        matchedFields.push('色温');
      }
      continue;
    }

    if (/白平衡|WB/i.test(key)) {
      // 提取 R/B 偏移量（例如 "r-2.b1"、"R-2 B+1"、"红-2 蓝+1"）
      const rMatch = value.match(/[R红]\s*([+-]?\d+)/i);
      const bMatch = value.match(/[B蓝]\s*([+-]?\d+)/i);
      if (rMatch?.[1]) settings.wbShiftR = Number.parseInt(rMatch[1], 10);
      if (bMatch?.[1]) settings.wbShiftB = Number.parseInt(bMatch[1], 10);

      // 若同时包含 K 值色温
      const kMatch = value.match(/(\d{4})\s*K/i);
      if (kMatch?.[1]) {
        const kelvin = Number.parseInt(kMatch[1], 10);
        settings.colorTemperatureK = kelvin;
        settings.whiteBalance = `${kelvin}K`;
      } else if (!rMatch && !bMatch) {
        // 纯模式描述，如 "auto环境优先" 或 "自动"
        settings.whiteBalance = value;
      } else {
        // 如果前缀还有模式名则保留，否则按是否已设色温决定
        const prefix = value.replace(/[R红B蓝]\s*[+-]?\d+[\s.,，]*/gi, '').trim();
        if (prefix) {
          settings.whiteBalance = prefix;
        }
      }
      matchedFields.push('白平衡');
      continue;
    }

    if (/FX\s*蓝|蓝色|CCB/i.test(key)) {
      const strength = parseEffectStrength(value);
      if (strength) {
        settings.colorChromeFxBlue = strength;
        matchedFields.push('彩色FX蓝色');
      }
      continue;
    }

    if (/色彩效果|CCR/i.test(key)) {
      // 小红书笔记有时把「色彩 +3」误写成「色彩效果：+3」，这里做智能兼容
      const strength = parseEffectStrength(value);
      if (strength) {
        settings.colorChromeEffect = strength;
        matchedFields.push('色彩效果');
      } else {
        const numeric = parseSignedNumber(value);
        if (numeric !== null) {
          settings.color = numeric;
          matchedFields.push('色彩');
        }
      }
      continue;
    }

    if (/^色彩$|^饱和度$|^COLOR$/i.test(key)) {
      const numeric = parseSignedNumber(value);
      if (numeric !== null) {
        settings.color = numeric;
        matchedFields.push('色彩');
      }
      continue;
    }

    if (/锐度|SHARP/i.test(key)) {
      const numeric = parseSignedNumber(value);
      if (numeric !== null) {
        settings.sharpness = numeric;
        matchedFields.push('锐度');
      }
      continue;
    }

    if (/降噪|NR/i.test(key)) {
      const numeric = parseSignedNumber(value);
      if (numeric !== null) {
        settings.highIsoNr = numeric;
        matchedFields.push('高ISO降噪');
      }
      continue;
    }

    if (/颗粒|GRAIN/i.test(key)) {
      settings.grainEffect = value;
      matchedFields.push('颗粒效果');
      continue;
    }

    if (/清晰度|CLARITY/i.test(key)) {
      const numeric = parseSignedNumber(value);
      if (numeric !== null) {
        settings.clarity = numeric;
        matchedFields.push('清晰度');
      }
      continue;
    }

    if (/曝光补偿|EV/i.test(key)) {
      settings.exposureCompensation = value;
      matchedFields.push('曝光补偿');
    }
  }

  return {
    name,
    subtitle,
    settings,
    matchedFields: Array.from(new Set(matchedFields)),
  };
}
