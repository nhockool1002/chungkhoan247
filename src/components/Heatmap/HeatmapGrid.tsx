"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowUp, ArrowDown, ChevronsUp, ChevronsDown, Minus } from "lucide-react";
import { ALL_SECTOR } from "@/lib/mockData";
import { STATE_META, StockQuote } from "@/types/stock";

const STATE_ICON = {
  tang: ArrowUp,
  giam: ArrowDown,
  tran: ChevronsUp,
  san: ChevronsDown,
  dung: Minus,
} as const;

function tierSpan(rank: number, total: number): { col: string; row: string } {
  const pct = rank / total;
  if (pct < 0.04) return { col: "col-span-2 sm:col-span-3", row: "row-span-2" };
  if (pct < 0.15) return { col: "col-span-2", row: "row-span-1" };
  return { col: "col-span-1", row: "row-span-1" };
}

interface TooltipState {
  quote: StockQuote;
  x: number;
  y: number;
  flip: boolean;
}

export function HeatmapGrid({ quotes }: { quotes: StockQuote[] }) {
  const sectors = useMemo(
    () => [ALL_SECTOR, ...Array.from(new Set(quotes.map((q) => q.sector)))],
    [quotes]
  );
  const [sector, setSector] = useState<string>(ALL_SECTOR);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const list =
      sector === ALL_SECTOR ? quotes : quotes.filter((q) => q.sector === sector);
    return [...list].sort((a, b) => b.marketCap - a.marketCap);
  }, [quotes, sector]);

  function showTooltip(q: StockQuote, target: HTMLElement) {
    // Dùng toạ độ viewport (position: fixed) thay vì toạ độ trong container,
    // để tooltip không bị overflow-y-auto của lưới heatmap cắt mất khi ô nằm
    // sát mép trên/dưới vùng cuộn.
    const box = target.getBoundingClientRect();
    const flip = box.top < 150; // gần mép trên: hiện tooltip phía dưới ô thay vì phía trên
    setTooltip({
      quote: q,
      x: box.left + box.width / 2,
      y: flip ? box.bottom : box.top,
      flip,
    });
  }

  return (
    <section aria-labelledby="heatmap-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="heatmap-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Bản đồ nhiệt thị trường VN
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {filtered.length} mã · kích thước ô theo vốn hóa thị trường (ước tính) · di chuột để
          xem chi tiết
        </p>
      </div>

      <div
        role="group"
        aria-label="Lọc theo ngành"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {sectors.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSector(s)}
            aria-pressed={sector === s}
            className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              sector === s
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-400 dark:hover:text-indigo-300"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <div
        ref={containerRef}
        className="relative h-[600px] overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-5 gap-1 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-[repeat(14,minmax(0,1fr))] auto-rows-[40px] grid-flow-dense">
          {filtered.map((q, idx) => {
            const meta = STATE_META[q.state];
            const Icon = STATE_ICON[q.state];
            const { col, row } = tierSpan(idx, filtered.length);
            return (
              <button
                key={q.symbol}
                type="button"
                onMouseEnter={(e) => showTooltip(q, e.currentTarget)}
                onFocus={(e) => showTooltip(q, e.currentTarget)}
                onMouseLeave={() =>
                  setTooltip((t) => (t?.quote.symbol === q.symbol ? null : t))
                }
                onBlur={() =>
                  setTooltip((t) => (t?.quote.symbol === q.symbol ? null : t))
                }
                className={`${col} ${row} cursor-pointer overflow-hidden rounded p-1 text-left transition-transform hover:z-10 hover:scale-[1.03] focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white`}
                style={{ backgroundColor: meta.bg, color: meta.fg }}
                aria-label={`${q.symbol} ${meta.label} ${q.changePercent.toFixed(2)}%`}
              >
                <span className="flex items-center justify-between gap-1 text-[11px] font-bold leading-none sm:text-xs">
                  {q.symbol}
                  <Icon size={12} aria-hidden="true" />
                </span>
                <span className="block text-[10px] leading-none opacity-90 sm:text-[11px]">
                  {q.changePercent > 0 ? "+" : ""}
                  {q.changePercent.toFixed(2)}%
                </span>
              </button>
            );
          })}
        </div>

        {tooltip && (
          <div
            role="tooltip"
            className={`pointer-events-none fixed z-50 w-56 -translate-x-1/2 rounded-lg border border-slate-200 bg-white p-3 text-sm shadow-lg dark:border-slate-700 dark:bg-slate-800 ${
              tooltip.flip ? "" : "-translate-y-full"
            }`}
            style={{ left: tooltip.x, top: tooltip.y + (tooltip.flip ? 8 : -8) }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900 dark:text-slate-100">{tooltip.quote.symbol}</span>
              <span
                className="rounded-full px-2 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: STATE_META[tooltip.quote.state].bg,
                  color: STATE_META[tooltip.quote.state].fg,
                }}
              >
                {STATE_META[tooltip.quote.state].label}
              </span>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">{tooltip.quote.name}</div>
            <div className="text-xs text-slate-400 dark:text-slate-500">{tooltip.quote.sector}</div>
            <div className="mt-1.5 font-mono text-base font-semibold text-slate-900 dark:text-slate-100">
              {tooltip.quote.price.toLocaleString("vi-VN")} đ
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              KL {tooltip.quote.volume.toLocaleString("vi-VN")}
            </div>
            <div className="text-xs text-slate-400 dark:text-slate-500">
              Cập nhật {new Date(tooltip.quote.updatedAt).toLocaleTimeString("vi-VN")}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-3 text-xs text-slate-500 dark:text-slate-400">
        {Object.entries(STATE_META).map(([key, meta]) => (
          <span key={key} className="flex items-center gap-1.5">
            <span
              className="h-3 w-3 rounded-sm"
              style={{ backgroundColor: meta.bg }}
              aria-hidden="true"
            />
            {meta.label}
          </span>
        ))}
      </div>
    </section>
  );
}
