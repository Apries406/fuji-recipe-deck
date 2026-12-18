import { formatSignedValue } from '@/utils/recipeFormatter';

interface ToneCurveChartProps {
  /** 高光值（-2 ~ +4） */
  highlight: number | null;
  /** 阴影值（-2 ~ +4） */
  shadow: number | null;
  /** 强调色（来自当前胶片模拟色标） */
  accentHex?: string;
}

/**
 * 富士色调曲线（Tone Curve）实时 SVG 可视化组件
 * 模拟富士机内菜单的 H/S 曲线表现：
 * - Shadow 为正时压暗阴影区（曲线下凹），为负时提亮暗部（曲线上抬）
 * - Highlight 为正时提亮高光区（曲线上拱），为负时柔化压制高光（曲线下压）
 */
export function ToneCurveChart({
  highlight,
  shadow,
  accentHex = '#00A870',
}: ToneCurveChartProps) {
  const hVal = highlight ?? 0;
  const sVal = shadow ?? 0;

  // 坐标系：x ∈ [16, 184]（暗部到高光），y ∈ [16, 124]（上方为亮，下方为暗）
  const left = 16;
  const right = 184;
  const top = 16;
  const bottom = 124;
  const midX = (left + right) / 2;
  const midY = (top + bottom) / 2;

  // 暗部 1/4 点与高光 3/4 点偏移映射
  const q1X = left + (right - left) * 0.27;
  const q1BaseY = bottom - (bottom - top) * 0.27;
  // 富士定义：Shadow + 意味着暗部更深（y 增大），Shadow - 意味着暗部更亮（y 减小）
  const q1Y = Math.max(top + 8, Math.min(bottom - 6, q1BaseY + sVal * 5.2));

  const q3X = left + (right - left) * 0.73;
  const q3BaseY = bottom - (bottom - top) * 0.73;
  // 富士定义：Highlight + 意味着高光更硬更亮（y 减小），Highlight - 意味着高光更柔和（y 增大）
  const q3Y = Math.max(top + 6, Math.min(bottom - 8, q3BaseY - hVal * 5.2));

  // 平滑二次/三次贝塞尔曲线路径
  const curvePath = `M ${left} ${bottom} C ${q1X - 10} ${q1Y + 8}, ${q1X + 12} ${q1Y}, ${midX} ${midY} S ${q3X + 10} ${q3Y - 6}, ${right} ${top}`;
  const fillPath = `${curvePath} L ${right} ${bottom} Z`;

  return (
    <div className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-surface)] p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[var(--deck-text)]">色调曲线</p>
          <p className="font-mono-tabular truncate text-[10px] text-[var(--deck-subtle)]">TONE CURVE</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 font-mono-tabular text-[11px]">
          <span className="whitespace-nowrap rounded bg-[var(--deck-elevated)] px-1.5 py-0.5 font-semibold text-[var(--deck-text)]">
            H{highlight === null ? '0' : formatSignedValue(highlight)}
          </span>
          <span className="whitespace-nowrap rounded bg-[var(--deck-elevated)] px-1.5 py-0.5 font-semibold text-[var(--deck-text)]">
            S{shadow === null ? '0' : formatSignedValue(shadow)}
          </span>
        </div>
      </div>

      <svg viewBox="0 0 200 140" className="h-32 w-full overflow-visible" role="img" aria-label="富士色调曲线图">
        <defs>
          <linearGradient id="toneCurveFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
            <stop offset="100%" stopColor={accentHex} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* 4×4 参考网格 */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const x = left + (right - left) * t;
          const y = top + (bottom - top) * t;
          return (
            <g key={t}>
              <line x1={x} y1={top} x2={x} y2={bottom} stroke="currentColor" strokeOpacity="0.09" strokeWidth="1" />
              <line x1={left} y1={y} x2={right} y2={y} stroke="currentColor" strokeOpacity="0.09" strokeWidth="1" />
            </g>
          );
        })}

        {/* 线性基准对角线 */}
        <line
          x1={left}
          y1={bottom}
          x2={right}
          y2={top}
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeDasharray="3 3"
          strokeWidth="1"
        />

        {/* 曲线填充与主线 */}
        <path d={fillPath} fill="url(#toneCurveFill)" />
        <path d={curvePath} fill="none" stroke={accentHex} strokeWidth="2.4" strokeLinecap="round" />

        {/* 控制锚点 */}
        <circle cx={q1X} cy={q1Y} r="3.5" fill={accentHex} stroke="#0d0e10" strokeWidth="1.5" />
        <circle cx={midX} cy={midY} r="2.5" fill="currentColor" fillOpacity="0.55" />
        <circle cx={q3X} cy={q3Y} r="3.5" fill={accentHex} stroke="#0d0e10" strokeWidth="1.5" />

        {/* 坐标轴文字 */}
        <text x={left} y={136} fill="currentColor" fillOpacity="0.45" fontSize="9" fontFamily="monospace">
          SHADOW
        </text>
        <text
          x={right}
          y={136}
          textAnchor="end"
          fill="currentColor"
          fillOpacity="0.45"
          fontSize="9"
          fontFamily="monospace"
        >
          HIGHLIGHT
        </text>
      </svg>
    </div>
  );
}
