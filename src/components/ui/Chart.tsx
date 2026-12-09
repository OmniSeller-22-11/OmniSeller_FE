import React, { useState, useMemo, useId, useCallback } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

/* ─── Shared Types ─── */

export interface ChartDataItem {
  label: string;
  value: number;
  color: string;
}

type ChartType = 'donut' | 'bar';

interface BaseChartProps {
  data: ChartDataItem[];
  /** SVG width */
  width?: number;
  /** SVG height (donut: includes legend; bar: chart area only) */
  height?: number;
  className?: string;
  ariaLabel?: string;
}

interface DonutChartProps extends BaseChartProps {
  type: 'donut';
  /** Inner radius as fraction of outer (0 = pie, 0.6 = default donut) */
  innerRadiusFraction?: number;
  /** Show value inside donut hole */
  centerLabel?: string;
  centerValue?: string;
}

interface BarChartProps extends BaseChartProps {
  type: 'bar';
  /** Horizontal threshold line value */
  thresholdValue?: number;
  /** Threshold label */
  thresholdLabel?: string;
  /** Format value for display */
  formatValue?: (v: number) => string;
}

type ChartProps = DonutChartProps | BarChartProps;

/* ─── Tooltip ─── */

interface TooltipState {
  x: number;
  y: number;
  label: string;
  value: string;
  color: string;
}

const ChartTooltip: React.FC<{ tip: TooltipState | null }> = ({ tip }) => (
  <AnimatePresence>
    {tip && (
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.12 }}
        className="absolute pointer-events-none z-10 px-2.5 py-1.5 rounded-lg bg-inverse-surface text-inverse-on-surface text-[12px] font-medium shadow-md whitespace-nowrap"
        style={{
          left: tip.x,
          top: tip.y,
          transform: 'translate(-50%, -100%) translateY(-8px)',
        }}
      >
        <span
          className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
          style={{ backgroundColor: tip.color }}
        />
        <span className="align-middle">{tip.label}: {tip.value}</span>
      </motion.div>
    )}
  </AnimatePresence>
);

/* ─── Legend ─── */

const ChartLegend: React.FC<{
  items: ChartDataItem[];
  total: number;
  onHover?: (idx: number | null) => void;
  activeIdx?: number | null;
}> = ({ items, total, onHover, activeIdx }) => (
  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
    {items.map((item, i) => {
      const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0';
      const dimmed = activeIdx != null && activeIdx !== i;
      return (
        <div
          key={item.label}
          className={`flex items-center gap-1.5 text-[12px] cursor-default transition-opacity duration-150 ${dimmed ? 'opacity-40' : ''}`}
          onMouseEnter={() => onHover?.(i)}
          onMouseLeave={() => onHover?.(null)}
        >
          <span
            className="w-2.5 h-2.5 rounded-[3px] shrink-0"
            style={{ backgroundColor: item.color }}
          />
          <span className="text-on-surface font-medium">{item.label}</span>
          <span className="text-on-surface-muted tabular-nums">{pct}%</span>
        </div>
      );
    })}
  </div>
);

/* ─── Donut ─── */

const DonutChart: React.FC<DonutChartProps & { id: string }> = ({
  data,
  width = 200,
  height = 200,
  innerRadiusFraction = 0.6,
  centerLabel,
  centerValue,
  ariaLabel,
  id,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tipState, setTipState] = useState<TooltipState | null>(null);

  const total = useMemo(() => data.reduce((s, d) => s + d.value, 0), [data]);

  const svgSize = Math.min(width, height);
  const cx = svgSize / 2;
  const cy = svgSize / 2;
  const outerR = svgSize / 2 - 4;
  const innerR = outerR * innerRadiusFraction;

  const arcs = useMemo(() => {
    if (total === 0) return [];
    let cumAngle = -Math.PI / 2; // start at top
    return data.map((d) => {
      const angle = (d.value / total) * Math.PI * 2;
      const startAngle = cumAngle;
      cumAngle += angle;
      const endAngle = cumAngle;
      const largeArc = angle > Math.PI ? 1 : 0;

      const x1o = cx + outerR * Math.cos(startAngle);
      const y1o = cy + outerR * Math.sin(startAngle);
      const x2o = cx + outerR * Math.cos(endAngle);
      const y2o = cy + outerR * Math.sin(endAngle);

      const x1i = cx + innerR * Math.cos(endAngle);
      const y1i = cy + innerR * Math.sin(endAngle);
      const x2i = cx + innerR * Math.cos(startAngle);
      const y2i = cy + innerR * Math.sin(startAngle);

      const path = [
        `M${x1o.toFixed(2)},${y1o.toFixed(2)}`,
        `A${outerR},${outerR} 0 ${largeArc} 1 ${x2o.toFixed(2)},${y2o.toFixed(2)}`,
        `L${x1i.toFixed(2)},${y1i.toFixed(2)}`,
        `A${innerR},${innerR} 0 ${largeArc} 0 ${x2i.toFixed(2)},${y2i.toFixed(2)}`,
        'Z',
      ].join(' ');

      // midpoint for tooltip anchor
      const midAngle = startAngle + angle / 2;
      const midR = (outerR + innerR) / 2;
      const tipX = cx + midR * Math.cos(midAngle);
      const tipY = cy + midR * Math.sin(midAngle);

      return { path, tipX, tipY };
    });
  }, [data, total, cx, cy, outerR, innerR]);

  const handleArcHover = useCallback(
    (i: number | null, e?: React.MouseEvent<SVGPathElement>) => {
      setHoverIdx(i);
      if (i != null && e) {
        const rect = (e.currentTarget.closest('svg') as SVGSVGElement)
          .getBoundingClientRect();
        const pct = total > 0 ? ((data[i].value / total) * 100).toFixed(1) + '%' : '0%';
        setTipState({
          x: arcs[i].tipX,
          y: arcs[i].tipY,
          label: data[i].label,
          value: pct,
          color: data[i].color,
        });
      } else {
        setTipState(null);
      }
    },
    [data, total, arcs],
  );

  if (data.length === 0 || total === 0) {
    return (
      <div className="flex flex-col items-center justify-center" style={{ width, height }}>
        <svg width={svgSize} height={svgSize} viewBox={`0 0 ${svgSize} ${svgSize}`}>
          <circle
            cx={cx}
            cy={cy}
            r={outerR}
            fill="none"
            stroke="var(--color-outline-border)"
            strokeWidth={(outerR - innerR)}
            strokeDasharray="4 4"
            opacity={0.5}
          />
        </svg>
        <p className="text-[12px] text-on-surface-muted mt-2">Chưa có dữ liệu</p>
      </div>
    );
  }

  return (
    <div className="relative" style={{ width }}>
      <svg
        width={svgSize}
        height={svgSize}
        viewBox={`0 0 ${svgSize} ${svgSize}`}
        role="img"
        aria-label={ariaLabel ?? 'Biểu đồ tròn'}
        className="mx-auto"
      >
        {arcs.map((arc, i) => (
          <motion.path
            key={data[i].label}
            d={arc.path}
            fill={data[i].color}
            stroke="var(--color-surface-container-lowest)"
            strokeWidth={2}
            initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0.85 }}
            animate={{
              opacity: hoverIdx != null && hoverIdx !== i ? 0.45 : 1,
              scale: 1,
            }}
            transition={{ duration: 0.3, delay: shouldReduceMotion ? 0 : i * 0.08 }}
            style={{ transformOrigin: `${cx}px ${cy}px` }}
            onMouseEnter={(e) => handleArcHover(i, e)}
            onMouseLeave={() => handleArcHover(null)}
            className="cursor-default"
          />
        ))}

        {/* Center label */}
        {(centerLabel || centerValue) && (
          <g>
            {centerValue && (
              <text
                x={cx}
                y={centerLabel ? cy - 4 : cy + 2}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-on-surface font-heading font-bold tracking-[-0.01em]"
                style={{ fontSize: 18, fontWeight: 700 }}
              >
                {centerValue}
              </text>
            )}
            {centerLabel && (
              <text
                x={cx}
                y={centerValue ? cy + 14 : cy + 2}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-on-surface-muted"
                style={{ fontSize: 11, fontWeight: 500 }}
              >
                {centerLabel}
              </text>
            )}
          </g>
        )}
      </svg>

      {/* Tooltip positioned within SVG coordinate space */}
      <ChartTooltip tip={tipState} />

      {/* Legend — always shown for 2+ items */}
      {data.length >= 2 && (
        <ChartLegend
          items={data}
          total={total}
          onHover={setHoverIdx}
          activeIdx={hoverIdx}
        />
      )}
    </div>
  );
};

/* ─── Bar Chart (horizontal, with optional threshold line) ─── */

const BarChart: React.FC<BarChartProps & { id: string }> = ({
  data,
  width = 300,
  height = 200,
  thresholdValue,
  thresholdLabel,
  formatValue = (v) => v.toLocaleString('vi-VN'),
  ariaLabel,
  id,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [tipState, setTipState] = useState<TooltipState | null>(null);

  const maxVal = useMemo(() => {
    const vals = data.map((d) => d.value);
    if (thresholdValue != null) vals.push(thresholdValue);
    return Math.max(...vals, 1);
  }, [data, thresholdValue]);

  const padLeft = 8;
  const padRight = 8;
  const padTop = 8;
  const padBottom = 24;
  const barH = Math.min(28, (height - padTop - padBottom) / data.length - 6);
  const chartW = width - padLeft - padRight;

  const bars = useMemo(
    () =>
      data.map((d, i) => {
        const w = (d.value / maxVal) * chartW;
        const y = padTop + i * (barH + 6);
        return { w, y };
      }),
    [data, maxVal, chartW, barH],
  );

  const handleBarHover = useCallback(
    (i: number | null, e?: React.MouseEvent<SVGRectElement>) => {
      setHoverIdx(i);
      if (i != null && e) {
        setTipState({
          x: padLeft + bars[i].w / 2,
          y: bars[i].y,
          label: data[i].label,
          value: formatValue(data[i].value),
          color: data[i].color,
        });
      } else {
        setTipState(null);
      }
    },
    [data, bars, formatValue],
  );

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-[12px] text-on-surface-muted"
        style={{ width, height }}
      >
        Chưa có dữ liệu
      </div>
    );
  }

  const thresholdX =
    thresholdValue != null ? padLeft + (thresholdValue / maxVal) * chartW : null;

  return (
    <div className="relative" style={{ width }}>
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel ?? 'Biểu đồ cột'}
      >
        {/* Bars */}
        {bars.map((bar, i) => (
          <g key={data[i].label}>
            {/* Background track */}
            <rect
              x={padLeft}
              y={bar.y}
              width={chartW}
              height={barH}
              rx={4}
              fill="var(--color-surface-container)"
            />
            {/* Value bar */}
            <motion.rect
              x={padLeft}
              y={bar.y}
              height={barH}
              rx={4}
              fill={data[i].color}
              initial={shouldReduceMotion ? { width: bar.w } : { width: 0 }}
              animate={{
                width: bar.w,
                opacity: hoverIdx != null && hoverIdx !== i ? 0.45 : 1,
              }}
              transition={{ duration: 0.4, delay: i * 0.06 }}
              onMouseEnter={(e) => handleBarHover(i, e)}
              onMouseLeave={() => handleBarHover(null)}
              className="cursor-default"
            />
            {/* Label */}
            <text
              x={padLeft + 6}
              y={bar.y + barH / 2 + 1}
              dominantBaseline="middle"
              className="fill-surface-container-lowest"
              style={{ fontSize: 11, fontWeight: 600 }}
            >
              {data[i].label}
            </text>
          </g>
        ))}

        {/* Threshold line */}
        {thresholdX != null && (
          <g>
            <line
              x1={thresholdX}
              y1={padTop - 2}
              x2={thresholdX}
              y2={padTop + data.length * (barH + 6) - 6 + barH + 2}
              stroke="var(--color-error)"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            {thresholdLabel && (
              <text
                x={thresholdX}
                y={padTop + data.length * (barH + 6) - 6 + barH + 16}
                textAnchor="middle"
                className="fill-error"
                style={{ fontSize: 10, fontWeight: 600 }}
              >
                {thresholdLabel}
              </text>
            )}
          </g>
        )}
      </svg>

      <ChartTooltip tip={tipState} />
    </div>
  );
};

/* ─── Main Chart Router ─── */

export const Chart: React.FC<ChartProps> = (props) => {
  const uid = useId();

  switch (props.type) {
    case 'donut':
      return <DonutChart {...props} id={uid} />;
    case 'bar':
      return <BarChart {...props} id={uid} />;
    default:
      return null;
  }
};
