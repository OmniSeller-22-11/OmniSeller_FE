import React, { useId, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { DailyBreakdownDto } from '../../api/reportApi';
import { formatCount, formatVnd, formatVndCompact } from '../../utils/format';

export interface RevenueChartMarker {
  date: string;
  tone: 'drop' | 'spike';
  label: string;
}

interface RevenueChartProps {
  data: DailyBreakdownDto[];
  height?: number;
  showProfit?: boolean;
  markers?: RevenueChartMarker[];
  onMarkerSelect?: (date: string) => void;
}

const WIDTH = 720;
const PAD_X = 8;
const PAD_TOP = 16;
const PAD_BOTTOM = 6;

function dayLabel(date: string): string {
  const [, month, day] = date.split('-');
  return `${Number(day)}/${Number(month)}`;
}

function weekdayLabel(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' });
}

function smoothPath(points: Array<[number, number]>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`;
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return d;
}

export const RevenueChart: React.FC<RevenueChartProps> = ({ data, height = 240, showProfit = true, markers = [], onMarkerSelect }) => {
  const uid = useId();
  const reduceMotion = useReducedMotion();
  const [hover, setHover] = useState<number | null>(null);

  const geometry = useMemo(() => {
    const max = Math.max(1, ...data.map((d) => Math.max(d.gmv, showProfit ? d.netProfit : 0)));
    const min = Math.min(0, ...data.map((d) => (showProfit ? d.netProfit : 0)));
    const innerH = height - PAD_TOP - PAD_BOTTOM;
    const step = data.length > 1 ? (WIDTH - PAD_X * 2) / (data.length - 1) : 0;
    const x = (i: number) => PAD_X + i * step;
    const y = (v: number) => PAD_TOP + innerH - ((v - min) / (max - min)) * innerH;
    const gmvPoints = data.map((d, i) => [x(i), y(d.gmv)] as [number, number]);
    const profitPoints = data.map((d, i) => [x(i), y(d.netProfit)] as [number, number]);
    const gmvLine = smoothPath(gmvPoints);
    const baseline = y(0);
    const gmvArea = gmvPoints.length > 1 ? `${gmvLine} L${gmvPoints[gmvPoints.length - 1][0]},${baseline} L${gmvPoints[0][0]},${baseline} Z` : '';
    const gridValues = [max, max / 2, 0].map((v) => ({ v, y: y(v) }));
    return { x, gmvPoints, gmvLine, gmvArea, profitLine: smoothPath(profitPoints), profitPoints, gridValues, step };
  }, [data, height, showProfit]);

  const onMove = (event: React.PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    const index = Math.round(ratio * (data.length - 1));
    setHover(Math.max(0, Math.min(data.length - 1, index)));
  };

  const active = hover !== null ? data[hover] : null;
  const activeX = hover !== null ? geometry.x(hover) : 0;
  const tooltipLeft = hover !== null ? Math.min(78, Math.max(22, (activeX / WIDTH) * 100)) : 0;
  const labelEvery = data.length > 10 ? 2 : 1;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        preserveAspectRatio="none"
        className="w-full block"
        style={{ height }}
        role="img"
        aria-label={`Doanh thu và lợi nhuận ${data.length} ngày gần nhất`}
      >
        <defs>
          <linearGradient id={`${uid}-gmv`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C9A27E" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#C9A27E" stopOpacity="0" />
          </linearGradient>
        </defs>
        {geometry.gridValues.map((grid) => (
          <line key={grid.v} x1={0} x2={WIDTH} y1={grid.y} y2={grid.y} stroke="rgba(248,243,235,0.10)" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />
        ))}
        <motion.path
          d={geometry.gmvArea}
          fill={`url(#${uid}-gmv)`}
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        />
        <motion.path
          d={geometry.gmvLine}
          fill="none"
          stroke="#C9A27E"
          strokeWidth={2.5}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={reduceMotion ? false : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        />
        {showProfit && (
        <motion.path
          d={geometry.profitLine}
          fill="none"
          stroke="#F8F3EB"
          strokeWidth={1.75}
          strokeDasharray="5 5"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 0.85 }}
          transition={{ duration: 0.6, delay: 0.7 }}
        />
        )}
        {hover !== null && (
          <line x1={activeX} x2={activeX} y1={PAD_TOP - 8} y2={height - PAD_BOTTOM} stroke="rgba(248,243,235,0.35)" vectorEffect="non-scaling-stroke" />
        )}
        <rect
          x={0}
          y={0}
          width={WIDTH}
          height={height}
          fill="transparent"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
        />
      </svg>
      {hover !== null && (
        <>
          <span
            className="pointer-events-none absolute w-3 h-3 -ml-1.5 -mt-1.5 rounded-full bg-brand-kraft ring-4 ring-brand-kraft/25"
            style={{ left: `${(activeX / WIDTH) * 100}%`, top: geometry.gmvPoints[hover][1] }}
          />
          <div
            className="pointer-events-none absolute top-0 -translate-x-1/2 -translate-y-[calc(100%+6px)] min-w-[188px] rounded-[14px] bg-brand-paper text-brand-ink px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]"
            style={{ left: `${tooltipLeft}%` }}
          >
            <p className="text-[12px] text-brand-muted first-letter:uppercase">{active ? weekdayLabel(active.date) : ''}</p>
            <p className="mt-1 flex justify-between gap-4 text-[13px]">
              <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-kraft" />Doanh thu</span>
              <span className="font-semibold tabular-nums">{active ? formatVnd(active.gmv) : ''}</span>
            </p>
            {showProfit && (
              <p className="flex justify-between gap-4 text-[13px]">
                <span className="flex items-center gap-1.5"><span className="w-2 h-0.5 bg-brand-ink" />Lợi nhuận</span>
                <span className={`font-semibold tabular-nums ${active && active.netProfit < 0 ? 'text-brand-accent' : ''}`}>{active ? formatVnd(active.netProfit) : ''}</span>
              </p>
            )}
            <p className="flex justify-between gap-4 text-[13px] text-brand-muted">
              <span>Đơn hàng</span>
              <span className="tabular-nums">{active ? formatCount(active.orders) : ''}</span>
            </p>
          </div>
        </>
      )}
      {markers.map((marker) => {
        const index = data.findIndex((d) => d.date === marker.date);
        if (index < 0) return null;
        const left = `${(geometry.x(index) / WIDTH) * 100}%`;
        const top = geometry.gmvPoints[index][1];
        const drop = marker.tone === 'drop';
        return (
          <button
            key={marker.date}
            type="button"
            onClick={() => onMarkerSelect?.(marker.date)}
            aria-label={marker.label}
            title={marker.label}
            className="absolute -ml-3 -mt-3 w-6 h-6 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-paper"
            style={{ left, top }}
          >
            <span className={`w-3.5 h-3.5 rounded-full border-2 ${drop ? 'border-[#FF8A80] bg-brand-ink' : 'border-brand-paper bg-brand-ink'}`} />
            <span className={`absolute w-6 h-6 rounded-full ${drop ? 'bg-[#FF8A80]/25' : 'bg-brand-paper/20'} motion-safe:animate-ping [animation-iteration-count:2]`} />
          </button>
        );
      })}
      <div className="relative h-6 mt-1.5" aria-hidden="true">
        {data.map((d, i) =>
          (i % labelEvery === 0 && data.length - 1 - i >= labelEvery) || i === data.length - 1 ? (
            <span
              key={d.date}
              className={`absolute top-0 text-[11px] tabular-nums whitespace-nowrap ${hover === i ? 'text-brand-paper' : 'text-brand-paper/45'} ${
                i % (labelEvery * 2) !== 0 && i !== data.length - 1 ? 'max-sm:hidden' : ''
              } ${
                i === 0 ? '' : i === data.length - 1 ? '-translate-x-full' : '-translate-x-1/2'
              }`}
              style={{ left: `${(geometry.x(i) / WIDTH) * 100}%` }}
            >
              {dayLabel(d.date)}
            </span>
          ) : null,
        )}
      </div>
      <table className="sr-only">
        <caption>Doanh thu theo ngày</caption>
        <thead>
          <tr>
            <th>Ngày</th>
            <th>Doanh thu</th>
            {showProfit && <th>Lợi nhuận</th>}
            <th>Đơn</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <td>{dayLabel(d.date)}</td>
              <td>{formatVndCompact(d.gmv)}</td>
              {showProfit && <td>{formatVndCompact(d.netProfit)}</td>}
              <td>{d.orders}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
