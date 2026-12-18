import { describe, expect, it } from 'vitest';
import { parseFujiRecipeText } from './recipeParser';

describe('parseFujiRecipeText 富士参数智能解析引擎', () => {
  it('能够准确解析第一套完整 NC 参数', () => {
    const raw = `
胶片模拟：NC
档位: M档
色调曲线：H-1 S-1
色彩：+3
高ISO降噪：-2
白平衡：auto环境优先
锐度：+3
动态范围: 200%
CCR: 强
CCB: 强
颗粒感：无
`;
    const result = parseFujiRecipeText(raw);
    expect(result.settings.filmSimulation).toBe('NC');
    expect(result.settings.shootingMode).toBe('M档');
    expect(result.settings.highlight).toBe(-1);
    expect(result.settings.shadow).toBe(-1);
    expect(result.settings.color).toBe(3);
    expect(result.settings.highIsoNr).toBe(-2);
    expect(result.settings.whiteBalance).toBe('auto环境优先');
    expect(result.settings.sharpness).toBe(3);
    expect(result.settings.dynamicRange).toBe('DR200');
    expect(result.settings.colorChromeEffect).toBe('强');
    expect(result.settings.colorChromeFxBlue).toBe('强');
    expect(result.settings.grainEffect).toBe('无');
  });

  it('能够准确解析「室内复古胶片」与三要素', () => {
    const raw = `
🍋室内复古胶片（胶片感满满，直出的神！！）
胶片模拟：NC
色彩效果：弱
颗粒效果：关
白平衡：自动
色彩：+2
动态范围：dr400
FX蓝色：关
三要素ss1/550 f1.4 iso640
`;
    const result = parseFujiRecipeText(raw);
    expect(result.name).toBe('🍋室内复古胶片');
    expect(result.subtitle).toBe('胶片感满满，直出的神！！');
    expect(result.settings.filmSimulation).toBe('NC');
    expect(result.settings.colorChromeEffect).toBe('弱');
    expect(result.settings.dynamicRange).toBe('DR400');
    expect(result.settings.colorChromeFxBlue).toBe('关');
    expect(result.settings.exposureTriangle).toBe('ss1/550 f1.4 iso640');
  });

  it('能够准确解析「清透冷白皮」的独立档位行与 CC 模拟', () => {
    const raw = `
🌛清透冷白皮（谁用谁是韩国女团）
胶片模拟：cc
A档
颗粒效果：关
色彩效果：强
动态范围：自动
色彩：+2
锐度：+2
高ISO降噪：-2
`;
    const result = parseFujiRecipeText(raw);
    expect(result.name).toBe('🌛清透冷白皮');
    expect(result.settings.filmSimulation).toBe('CC');
    expect(result.settings.shootingMode).toBe('A档');
    expect(result.settings.colorChromeEffect).toBe('强');
    expect(result.settings.dynamicRange).toBe('自动');
    expect(result.settings.color).toBe(2);
    expect(result.settings.sharpness).toBe(2);
    expect(result.settings.highIsoNr).toBe(-2);
  });

  it('能够准确解析「万能参数」的色温、R/B 偏移与色彩曲线', () => {
    const raw = `
🌟万能参数（不喜欢调参数，希望能通用就用这套！！）
胶片模拟：Nc
白平衡：r-2.b1
色温：4700k
颗粒效果：关
色彩效果：+3
色彩曲线：s-2，h-2
动态范围：DR400
`;
    const result = parseFujiRecipeText(raw);
    expect(result.name).toBe('🌟万能参数');
    expect(result.settings.filmSimulation).toBe('NC');
    expect(result.settings.wbShiftR).toBe(-2);
    expect(result.settings.wbShiftB).toBe(1);
    expect(result.settings.colorTemperatureK).toBe(4700);
    expect(result.settings.whiteBalance).toBe('4700K');
    expect(result.settings.color).toBe(3);
    expect(result.settings.highlight).toBe(-2);
    expect(result.settings.shadow).toBe(-2);
    expect(result.settings.dynamicRange).toBe('DR400');
  });
});
