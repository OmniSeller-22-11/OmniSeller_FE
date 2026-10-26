import React, { useMemo, useId } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface SparklineProps {
  /** Array of numeric values to plot */
  data: number[];
  /** SVG width in px */
  width?: number;
  /** SVG height in px */
  height?: number;
  /** Stroke color — CSS custom property or hex */
  color?: string;
  /** Stroke width */
  strokeWidth?: number;
  /** Fill opacity beneath the line (0 = no fill) */
  fillOpacity?: number;
  /** Extra class on the root svg */
  className?: string;
  /** Accessible label */
  ariaLabel?: string;
}

/**
 * Tiny inline SVG sparkline.
 *
 * Pure SVG — no chart library. Uses motion for draw-on animation.
 * Graceful empty state: renders a faint midline when data is empty.
 */
export const Sparkline: React.FC<SparklineProps> = ({
  data,
  width = 80,
  height = 32,
  color = 'var(--color-primary)',
  strokeWidth = 1.5,
  fillOpacity = 0.1,
  className = '',
  ariaLabel,
}) => {
  const uid = useId();
  const gradientId = `spark-grad-${uid}`;
  const shouldReduceMotion = useReducedMotion();

  const { linePath, areaPath } = useMemo(() => {
    if (data.length < 2) return { linePath: '', areaPath: '' };

    const padX = strokeWidth;
    const padY = strokeWidth + 2;
    const drawW = width - padX * 2;
    const drawH = height - padY * 2;

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;

    const points = data.map((v, i) => ({
      x: padX + (i / (data.length - 1)) * drawW,
      y: padY + drawH - ((v - min) / range) * drawH,
    }));

    const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    const area = `${line} L${points[points.length - 1].x.toFixed(1)},${height - padY} L${points[0].x.toFixed(1)},${height - padY} Z`;

    return { linePath: line, areaPath: area };
  }, [data, width, height, strokeWidth]);

  // Empty state — faint midline
  if (data.length < 2) {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className={className}
        role="img"
        aria-label={ariaLabel ?? 'Chưa đủ dữ liệu'}
      >
        <line
          x1={strokeWidth}
          y1={height / 2}
          x2={width - strokeWidth}
          y2={height / 2}
          stroke="var(--color-outline-border)"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
      </svg>
    );
  }

  // Total path length for draw-on animation
  const pathLen = data.length * width; // generous estimate

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      role="img"
      aria-label={ariaLabel ?? `Sparkline: ${data.length} điểm dữ liệu`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={fillOpacity} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* Area fill */}
      {fillOpacity > 0 && (
        <motion.path
          d={areaPath}
          fill={`url(#${gradientId})`}
          initial={shouldReduceMotion ? undefined : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        />
      )}

      {/* Line stroke */}
      <motion.path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={
          shouldReduceMotion
            ? undefined
            : { strokeDasharray: pathLen, strokeDashoffset: pathLen }
        }
        animate={{ strokeDashoffset: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />

      {/* End dot */}
      <motion.circle
        cx={(() => {
          const padX = strokeWidth;
          const drawW = width - padX * 2;
          return padX + drawW;
        })()}
        cy={(() => {
          const padX = strokeWidth;
          const padY = strokeWidth + 2;
          const drawH = height - padY * 2;
          const min = Math.min(...data);
          const max = Math.max(...data);
          const range = max - min || 1;
          const last = data[data.length - 1];
          return padY + drawH - ((last - min) / range) * drawH;
        })()}
        r={2.5}
        fill={color}
        initial={shouldReduceMotion ? undefined : { opacity: 0, scale: 0 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2, delay: 0.5 }}
      />
    </svg>
  );
};
