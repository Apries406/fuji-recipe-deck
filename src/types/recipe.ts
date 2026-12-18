/**
 * 富士胶片模拟（Film Simulation）标准代码枚举
 * 覆盖 X-Trans IV / V 机身常见胶片模拟，支持简称与全称映射
 */
export type FilmSimulationCode =
  | 'NC'
  | 'CC'
  | 'NN'
  | 'REALA'
  | 'PROVIA'
  | 'VELVIA'
  | 'ASTIA'
  | 'PRO_NEG_HI'
  | 'PRO_NEG_STD'
  | 'ETERNA'
  | 'ACROS'
  | 'MONO';

/**
 * 胶片模拟元数据，用于在界面上展示富士色标、英文全称、中文名与暗盒风格配色
 */
export interface FilmSimulationMeta {
  code: FilmSimulationCode;
  shortLabel: string;
  englishName: string;
  chineseName: string;
  /** 富士胶片主题强调色（十六进制） */
  accentHex: string;
  /** 暗盒封面的辅助渐变色 */
  secondaryHex: string;
  /** 一句话风格概括 */
  character: string;
}

/**
 * 富士相机常见胶片模拟字典
 */
export const FILM_SIMULATIONS: Record<FilmSimulationCode, FilmSimulationMeta> = {
  NC: {
    code: 'NC',
    shortLabel: 'NC',
    englishName: 'CLASSIC Neg.',
    chineseName: '经典负片',
    accentHex: '#00A870',
    secondaryHex: '#234C3E',
    character: '高对比暗调复古胶片感，红绿分离极具电影氛围',
  },
  CC: {
    code: 'CC',
    shortLabel: 'CC',
    englishName: 'CLASSIC CHROME',
    chineseName: '经典正片',
    accentHex: '#6EA8C8',
    secondaryHex: '#2A3F4E',
    character: '低饱和度纪实与清透通透色调，肤色干净耐看',
  },
  NN: {
    code: 'NN',
    shortLabel: 'NN',
    englishName: 'NOSTALGIC Neg.',
    chineseName: '怀旧负片',
    accentHex: '#E08A44',
    secondaryHex: '#4E3422',
    character: '琥珀暖调高光与饱满阴影，70 年代美式杂志感',
  },
  REALA: {
    code: 'REALA',
    shortLabel: 'REALA',
    englishName: 'REALA ACE',
    chineseName: 'REALA ACE',
    accentHex: '#5BB5A2',
    secondaryHex: '#223D39',
    character: '忠实色彩还原与硬朗明暗层次，全能日系写实',
  },
  PROVIA: {
    code: 'PROVIA',
    shortLabel: 'STD',
    englishName: 'PROVIA / Standard',
    chineseName: '标准',
    accentHex: '#8E9AAF',
    secondaryHex: '#2F343D',
    character: '自然均衡的富士标准直出色彩',
  },
  VELVIA: {
    code: 'VELVIA',
    shortLabel: 'V',
    englishName: 'Velvia / Vivid',
    chineseName: '鲜艳',
    accentHex: '#D95D5D',
    secondaryHex: '#4B2326',
    character: '高饱和鲜明风光与夕阳色彩',
  },
  ASTIA: {
    code: 'ASTIA',
    shortLabel: 'S',
    englishName: 'ASTIA / Soft',
    chineseName: '柔和',
    accentHex: '#E49B9B',
    secondaryHex: '#493135',
    character: '柔和过渡与粉嫩肤色表现',
  },
  PRO_NEG_HI: {
    code: 'PRO_NEG_HI',
    shortLabel: 'NH',
    englishName: 'PRO Neg. Hi',
    chineseName: '专业负片高反差',
    accentHex: '#B6916A',
    secondaryHex: '#3E3227',
    character: '偏硬朗的影棚人像与街头反差',
  },
  PRO_NEG_STD: {
    code: 'PRO_NEG_STD',
    shortLabel: 'NS',
    englishName: 'PRO Neg. Std',
    chineseName: '专业负片标准',
    accentHex: '#C5B49A',
    secondaryHex: '#3C372E',
    character: '柔和细腻的皮肤过渡与低反差质感',
  },
  ETERNA: {
    code: 'ETERNA',
    shortLabel: 'E',
    englishName: 'ETERNA / Cinema',
    chineseName: '电影胶片',
    accentHex: '#5E8C8A',
    secondaryHex: '#243535',
    character: '低对比柔和宽容度，自带电影滤镜',
  },
  ACROS: {
    code: 'ACROS',
    shortLabel: 'ACROS',
    englishName: 'ACROS',
    chineseName: 'ACROS 黑白',
    accentHex: '#D4D4D8',
    secondaryHex: '#27272A',
    character: '丝滑细腻的黑白灰阶与丰富细节',
  },
  MONO: {
    code: 'MONO',
    shortLabel: 'M',
    englishName: 'MONOCHROME',
    chineseName: '黑白',
    accentHex: '#A1A1AA',
    secondaryHex: '#27272A',
    character: '经典纯粹单色影像',
  },
};

/** 拍摄曝光模式（档位） */
export type ShootingMode = 'M档' | 'A档' | 'S档' | 'P档' | '自动' | '未指定';

/** 动态范围选项 */
export type DynamicRange = 'DR100' | 'DR200' | 'DR400' | '自动' | 'DR-P 弱' | 'DR-P 强';

/** 效果强弱档位（用于 CCR 色彩效果、CCB 彩色FX蓝色、颗粒感） */
export type EffectStrength = '关' | '弱' | '强' | '未指定';

/**
 * 富士预设完整参数结构
 * 所有可省略参数使用 null 或 '未指定'，严格区分「明确设置为 0/关」与「该预设未要求调整」
 */
export interface FujiRecipeSettings {
  /** 胶片模拟 */
  filmSimulation: FilmSimulationCode;
  /** 拍摄档位（M/A/S/P） */
  shootingMode: ShootingMode;
  /** 动态范围（如 DR200 / DR400 / 自动） */
  dynamicRange: DynamicRange;
  /** 白平衡模式（如 Auto 环境优先、自动、4700K、日光等） */
  whiteBalance: string;
  /** 色温 K 值（仅使用 K 值白平衡时记录，例如 4700） */
  colorTemperatureK: number | null;
  /** 白平衡红青偏移（范围 -9 ~ +9，对应相机 R 值） */
  wbShiftR: number;
  /** 白平衡蓝黄偏移（范围 -9 ~ +9，对应相机 B 值） */
  wbShiftB: number;
  /** 色调曲线 - 高光（Highlight，富士机身范围 -2 ~ +4，步长 0.5） */
  highlight: number | null;
  /** 色调曲线 - 阴影（Shadow，富士机身范围 -2 ~ +4，步长 0.5） */
  shadow: number | null;
  /** 色彩饱和度（Color，范围 -4 ~ +4） */
  color: number | null;
  /** 锐度（Sharpness，范围 -4 ~ +4） */
  sharpness: number | null;
  /** 高 ISO 降噪（High ISO NR，范围 -4 ~ +4） */
  highIsoNr: number | null;
  /** 色彩效果（Color Chrome Effect / CCR） */
  colorChromeEffect: EffectStrength;
  /** 彩色 FX 蓝色（Color Chrome FX Blue / CCB） */
  colorChromeFxBlue: EffectStrength;
  /** 颗粒效果（Grain Effect） */
  grainEffect: string;
  /** 清晰度（Clarity，范围 -5 ~ +5，可选） */
  clarity: number | null;
  /** 曝光补偿建议（如 +1/3 EV，可选） */
  exposureCompensation: string;
  /** 推荐曝光三要素（如 SS 1/550 · f/1.4 · ISO 640） */
  exposureTriangle: string;
}

/**
 * 预设实体对象
 */
export interface FujiRecipe {
  id: string;
  /** 预设编号（如 #01、#02），方便像相机自定义槽位 C1~C7 一样管理 */
  slotCode: string;
  /** 预设主标题 */
  name: string;
  /** 副标题 / 卖点 / 一句话感受 */
  subtitle: string;
  /** 情绪或场景标签 */
  tags: string[];
  /** 样片 URL（本地 public 路径或上传后的 DataURL） */
  sampleImage: string | null;
  /** 样片说明 */
  sampleCaption?: string;
  /** 推荐机身/镜头备注 */
  gearNote?: string;
  /** 参数说明与原始记录备注 */
  notes: string;
  /** 核心富士机身参数 */
  settings: FujiRecipeSettings;
  /** 是否收藏 */
  favorite: boolean;
  /** 是否为内置初始预设 */
  isBuiltin?: boolean;
  /** 创建时间 ISO 字符串 */
  createdAt: string;
  /** 最后更新时间 ISO 字符串 */
  updatedAt: string;
}
