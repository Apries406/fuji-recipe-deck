import { FILM_SIMULATIONS, type FujiRecipe } from '@/types/recipe';

/**
 * 将数值格式化为富士机身风格的有符号字符串（例如 +3、-1、0；未设置时返回 "—"）
 */
export function formatSignedValue(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  if (value > 0) return `+${value}`;
  return `${value}`;
}

/**
 * 格式化色调曲线速览字符串（例如 "H-1 / S-1"）
 */
export function formatToneCurve(highlight: number | null, shadow: number | null): string {
  if (highlight === null && shadow === null) return '默认 (0 / 0)';
  const h = highlight === null ? '0' : formatSignedValue(highlight);
  const s = shadow === null ? '0' : formatSignedValue(shadow);
  return `H${h} · S${s}`;
}

/**
 * 格式化白平衡偏移文本（例如 "R-2 / B+1"；无偏移时返回 "R0 · B0"）
 */
export function formatWbShift(r: number, b: number): string {
  const rText = r > 0 ? `R+${r}` : `R${r}`;
  const bText = b > 0 ? `B+${b}` : `B${b}`;
  return `${rText} · ${bText}`;
}

/**
 * 导出适合复制到相机备忘录、小红书或聊天记录的纯文本配方
 */
export function formatRecipeAsText(recipe: FujiRecipe): string {
  const sim = FILM_SIMULATIONS[recipe.settings.filmSimulation];
  const s = recipe.settings;

  const lines: string[] = [
    `${recipe.name}${recipe.subtitle ? `（${recipe.subtitle}）` : ''}`,
    `胶片模拟：${sim.shortLabel} (${sim.englishName} · ${sim.chineseName})`,
  ];

  if (s.shootingMode !== '未指定') lines.push(`档位：${s.shootingMode}`);
  lines.push(`动态范围：${s.dynamicRange}`);

  const wbShiftStr =
    s.wbShiftR !== 0 || s.wbShiftB !== 0 ? `（偏移 ${formatWbShift(s.wbShiftR, s.wbShiftB)}）` : '';
  lines.push(`白平衡：${s.whiteBalance}${wbShiftStr}`);

  if (s.highlight !== null || s.shadow !== null) {
    lines.push(`色调曲线：${formatToneCurve(s.highlight, s.shadow)}`);
  }
  if (s.color !== null) lines.push(`色彩：${formatSignedValue(s.color)}`);
  if (s.sharpness !== null) lines.push(`锐度：${formatSignedValue(s.sharpness)}`);
  if (s.highIsoNr !== null) lines.push(`高ISO降噪：${formatSignedValue(s.highIsoNr)}`);
  if (s.colorChromeEffect !== '未指定') lines.push(`色彩效果 (CCR)：${s.colorChromeEffect}`);
  if (s.colorChromeFxBlue !== '未指定') lines.push(`彩色FX蓝色 (CCB)：${s.colorChromeFxBlue}`);
  if (s.grainEffect) lines.push(`颗粒效果：${s.grainEffect}`);
  if (s.clarity !== null) lines.push(`清晰度：${formatSignedValue(s.clarity)}`);
  if (s.exposureCompensation) lines.push(`曝光补偿：${s.exposureCompensation}`);
  if (s.exposureTriangle) lines.push(`推荐三要素：${s.exposureTriangle}`);

  return lines.join('\n');
}

/**
 * 加载图片对象，用于 Canvas 绘制分享卡片
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('样片加载失败'));
    img.src = src;
  });
}

/**
 * 在浏览器端通过 Canvas 生成精美的富士预设分享卡片 PNG（1080×1440）
 * 无需额外第三方截图库，画质清晰锐利，支持离线直接保存
 */
export async function exportRecipeCardPng(recipe: FujiRecipe): Promise<void> {
  const width = 1080;
  const height = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('浏览器不支持 Canvas 2D 上下文');

  const sim = FILM_SIMULATIONS[recipe.settings.filmSimulation];
  const s = recipe.settings;

  // 背景底色（富士暗房磨砂炭黑）
  ctx.fillStyle = '#111214';
  ctx.fillRect(0, 0, width, height);

  // 顶部胶片齿孔装饰条
  ctx.fillStyle = '#1c1e22';
  for (let x = 44; x < width - 44; x += 58) {
    ctx.beginPath();
    ctx.roundRect(x, 22, 30, 18, 4);
    ctx.fill();
  }

  // 顶部铭牌信息
  ctx.fillStyle = sim.accentHex;
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`FUJI RECIPE DECK  //  ${recipe.slotCode}`, 60, 88);

  ctx.fillStyle = '#9ca3af';
  ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(sim.englishName.toUpperCase(), width - 60, 88);
  ctx.textAlign = 'left';

  // 样片或胶片暗盒封面区域
  const imgX = 60;
  const imgY = 114;
  const imgW = width - 120;
  const imgH = 620;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(imgX, imgY, imgW, imgH, 16);
  ctx.clip();

  if (recipe.sampleImage) {
    try {
      const img = await loadImage(recipe.sampleImage);
      const scale = Math.max(imgW / img.width, imgH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = imgX + (imgW - drawW) / 2;
      const drawY = imgY + (imgH - drawH) / 2;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    } catch {
      ctx.fillStyle = sim.secondaryHex;
      ctx.fillRect(imgX, imgY, imgW, imgH);
    }
  } else {
    const grad = ctx.createLinearGradient(imgX, imgY, imgX + imgW, imgY + imgH);
    grad.addColorStop(0, sim.secondaryHex);
    grad.addColorStop(1, '#14161a');
    ctx.fillStyle = grad;
    ctx.fillRect(imgX, imgY, imgW, imgH);

    ctx.fillStyle = sim.accentHex;
    ctx.font = '800 132px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(sim.shortLabel, imgX + 56, imgY + 340);

    ctx.fillStyle = '#f2f0ea';
    ctx.font = '600 32px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(`${sim.englishName} · ${sim.chineseName}`, imgX + 58, imgY + 410);
  }
  ctx.restore();

  // 标题与副标题
  ctx.fillStyle = '#f2f0ea';
  ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText(recipe.name, 60, 800);

  if (recipe.subtitle) {
    ctx.fillStyle = '#a1a1aa';
    ctx.font = '400 24px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText(recipe.subtitle.slice(0, 42), 60, 844);
  }

  // 分隔线
  ctx.strokeStyle = '#27292e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, 878);
  ctx.lineTo(width - 60, 878);
  ctx.stroke();

  // 参数 3 列网格（类似相机 Q 菜单）
  const gridItems: Array<[string, string]> = [
    ['胶片模拟', `${sim.shortLabel} · ${sim.chineseName}`],
    ['动态范围', s.dynamicRange],
    ['拍摄档位', s.shootingMode],
    ['白平衡', s.whiteBalance],
    ['白平衡偏移', formatWbShift(s.wbShiftR, s.wbShiftB)],
    ['色调曲线', formatToneCurve(s.highlight, s.shadow)],
    ['色彩 COLOR', formatSignedValue(s.color)],
    ['锐度 SHARP', formatSignedValue(s.sharpness)],
    ['高ISO降噪', formatSignedValue(s.highIsoNr)],
    ['色彩效果 CCR', s.colorChromeEffect],
    ['FX 蓝色 CCB', s.colorChromeFxBlue],
    ['颗粒效果', s.grainEffect || '未指定'],
  ];

  const colCount = 3;
  const gapX = 20;
  const gapY = 18;
  const cellW = (width - 120 - gapX * (colCount - 1)) / colCount;
  const cellH = 92;
  const startY = 906;

  gridItems.forEach(([label, val], idx) => {
    const col = idx % colCount;
    const row = Math.floor(idx / colCount);
    const cx = 60 + col * (cellW + gapX);
    const cy = startY + row * (cellH + gapY);

    ctx.fillStyle = '#181a1e';
    ctx.beginPath();
    ctx.roundRect(cx, cy, cellW, cellH, 10);
    ctx.fill();

    ctx.strokeStyle = '#262930';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#8b909a';
    ctx.font = '500 18px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(label, cx + 18, cy + 34);

    ctx.fillStyle = '#f2f0ea';
    ctx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, sans-serif';
    ctx.fillText(val, cx + 18, cy + 70);
  });

  // 底部三要素或版权落款
  ctx.fillStyle = '#71717a';
  ctx.font = '500 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  const footerLeft = s.exposureTriangle
    ? `EXPOSURE: ${s.exposureTriangle}`
    : `X-TRANS RECIPE ARCHIVE · ${new Date().toISOString().slice(0, 10)}`;
  ctx.fillText(footerLeft, 60, height - 48);

  ctx.textAlign = 'right';
  ctx.fillStyle = sim.accentHex;
  ctx.fillText('FUJIFILM RECIPE DECK', width - 60, height - 48);

  // 触发下载
  const link = document.createElement('a');
  const safeName = recipe.name.replace(/[^\u4e00-\u9fa5a-zA-Z0-9_-]/g, '').slice(0, 24) || recipe.slotCode;
  link.download = `fuji-recipe-${safeName}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
