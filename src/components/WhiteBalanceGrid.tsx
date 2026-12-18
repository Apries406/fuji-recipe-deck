import { formatWbShift } from '@/utils/recipeFormatter';

interface WhiteBalanceGridProps {
  /** 白平衡模式文字（如 "4700K" 或 "Auto 环境优先"） */
  whiteBalance: string;
  /** 红/青偏移 (-9 ~ +9) */
  shiftR: number;
  /** 蓝/黄偏移 (-9 ~ +9) */
  shiftB: number;
  /** 可选：点击网格交互式微调偏移值 */
  onShiftChange?: (nextR: number, nextB: number) => void;
}

/**
 * 富士相机白平衡偏移（WB Shift）二维坐标系可视化组件
 * 还原富士机身内 R(-9~+9) 横轴 / B(-9~+9) 纵轴色偏图，支持点击直接校准坐标
 */
export function WhiteBalanceGrid({
  whiteBalance,
  shiftR,
  shiftB,
  onShiftChange,
}: WhiteBalanceGridProps) {
  const clamp = (val: number) => Math.max(-9, Math.min(9, val));
  const r = clamp(shiftR);
  const b = clamp(shiftB);

  // SVG 网格绘图范围
  const pad = 20;
  const size = 140;
  const half = size / 2;
  const cx = pad + half + (r / 9) * half;
  // B+ 向上偏蓝，B- 向下偏黄
  const cy = pad + half - (b / 9) * half;

  /** 点击坐标网格时换算为最近的整数 R / B 偏移 */
  const handleSvgClick = (event: React.MouseEvent<SVGSVGElement>) => {
    if (!onShiftChange) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = ((event.clientX - rect.left) / rect.width) * 180;
    const relY = ((event.clientY - rect.top) / rect.height) * 180;
    const rawR = Math.round(((relX - (pad + half)) / half) * 9);
    const rawB = Math.round((((pad + half) - relY) / half) * 9);
    onShiftChange(clamp(rawR), clamp(rawB));
  };

  return (
    <div className="rounded-xl border border-[var(--deck-border)] bg-[var(--deck-surface)] p-3.5">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-[var(--deck-text)]">白平衡偏移</p>
          <p className="truncate text-[10px] text-[var(--deck-subtle)]" title={whiteBalance}>
            {whiteBalance}
          </p>
        </div>
        <span className="font-mono-tabular shrink-0 whitespace-nowrap rounded bg-[var(--deck-elevated)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--deck-text)]">
          {formatWbShift(r, b)}
        </span>
      </div>

      <svg
        viewBox="0 0 180 180"
        onClick={handleSvgClick}
        className={`mx-auto h-32 w-32 select-none ${onShiftChange ? 'cursor-crosshair' : ''}`}
        role="img"
        aria-label={`白平衡偏移图 R${r} B${b}`}
      >
        <defs>
          {/* 四角环境色微弱氛围层，还原相机液晶屏色彩方位感 */}
          <radialGradient id="wbRed" cx="100%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#ef4444" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wbCyan" cx="0%" cy="50%" r="70%">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wbBlue" cx="50%" cy="0%" r="70%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="wbAmber" cx="50%" cy="100%" r="70%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect x={pad} y={pad} width={size} height={size} rx="6" fill="url(#wbRed)" />
        <rect x={pad} y={pad} width={size} height={size} rx="6" fill="url(#wbCyan)" />
        <rect x={pad} y={pad} width={size} height={size} rx="6" fill="url(#wbBlue)" />
        <rect x={pad} y={pad} width={size} height={size} rx="6" fill="url(#wbAmber)" />

        {/* 网格边框与刻度线 */}
        <rect
          x={pad}
          y={pad}
          width={size}
          height={size}
          rx="6"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.18"
        />

        {[-6, -3, 0, 3, 6].map((step) => {
          const offset = (step / 9) * half;
          const isCenter = step === 0;
          return (
            <g key={step}>
              <line
                x1={pad + half + offset}
                y1={pad}
                x2={pad + half + offset}
                y2={pad + size}
                stroke="currentColor"
                strokeOpacity={isCenter ? '0.32' : '0.1'}
                strokeWidth={isCenter ? '1.1' : '0.8'}
              />
              <line
                x1={pad}
                y1={pad + half + offset}
                x2={pad + size}
                y2={pad + half + offset}
                stroke="currentColor"
                strokeOpacity={isCenter ? '0.32' : '0.1'}
                strokeWidth={isCenter ? '1.1' : '0.8'}
              />
            </g>
          );
        })}

        {/* 方向轴标签：B(蓝) / Ye(黄) / Cy(青) / R(红) */}
        <text x={90} y={13} textAnchor="middle" fill="#60a5fa" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          B+
        </text>
        <text x={90} y={174} textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          Ye
        </text>
        <text x={9} y={93} textAnchor="middle" fill="#22d3ee" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          Cy
        </text>
        <text x={171} y={93} textAnchor="middle" fill="#f87171" fontSize="9.5" fontWeight="700" fontFamily="monospace">
          R+
        </text>

        {/* 当前白平衡落点准星 */}
        <line x1={cx} y1={pad} x2={cx} y2={pad + size} stroke="#e86a33" strokeOpacity="0.45" strokeDasharray="2 2" />
        <line x1={pad} y1={cy} x2={pad + size} y2={cy} stroke="#e86a33" strokeOpacity="0.45" strokeDasharray="2 2" />
        <circle cx={cx} cy={cy} r="5.5" fill="#e86a33" stroke="#ffffff" strokeWidth="1.6" />
      </svg>
    </div>
  );
}
