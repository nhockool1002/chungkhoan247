"use client";

import { useMemo, useState } from "react";
import { TriangleAlert } from "lucide-react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { TopPick } from "@/types/stock";
import { useIsDark } from "@/hooks/useIsDark";

const CHART_COLORS = [
  "#4f46e5",
  "#0891b2",
  "#16a34a",
  "#ca8a04",
  "#dc2626",
  "#a21caf",
  "#2563eb",
  "#ea580c",
  "#059669",
  "#9333ea",
  "#0d9488",
  "#be123c",
  "#65a30d",
  "#7c3aed",
  "#c2410c",
  "#0284c7",
  "#b45309",
  "#4d7c0f",
  "#db2777",
  "#475569",
];

// Danh sách ngành cố định (khớp thứ tự khai báo trong SECTOR_UNIVERSE, src/lib/mockData.ts)
// — dùng vị trí trong mảng CỐ ĐỊNH này để tra màu, thay vì gán theo thứ tự render.
// Gán theo thứ tự render (Map, lần gặp đầu tiên) từng gây hydration mismatch: server và
// client có thể render theo thứ tự khác nhau (module state không đồng bộ giữa 2 môi
// trường), khiến cùng 1 ngành ra 2 màu khác nhau giữa SSR và client, React báo lỗi
// hydration. Tra theo danh sách cố định thì luôn ra cùng 1 màu, mọi môi trường.
const SECTOR_ORDER = [
  "Ngân hàng",
  "Chứng khoán",
  "Bất động sản",
  "Dầu khí & Nhiên liệu",
  "Bán lẻ",
  "Thực phẩm - Đồ uống",
  "Thép",
  "Xây dựng & VLXD",
  "Dệt may",
  "Hàng không & Vận tải",
  "Bảo hiểm",
  "Công nghệ",
  "Thủy sản",
  "Cao su",
  "Điện - Nước - Khí đốt",
  "Dược phẩm & Y tế",
  "Hóa chất",
  "Nhựa & Bao bì",
  "Logistics & Cảng biển",
  "Khu công nghiệp",
];

function colorForSector(sector: string): string {
  const idx = SECTOR_ORDER.indexOf(sector);
  return CHART_COLORS[(idx === -1 ? 0 : idx) % CHART_COLORS.length];
}

function TopScoreBarChart({ picks }: { picks: TopPick[] }) {
  const isDark = useIsDark();
  const tickFill = isDark ? "#94a3b8" : "#64748b";
  const data = [...picks]
    .slice(0, 10)
    .reverse()
    .map((p) => ({ symbol: p.symbol, score: p.score }));

  return (
    <div className="h-64 w-full rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
        Top 10 theo điểm số
      </p>
      <ResponsiveContainer width="100%" height="88%">
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
          <XAxis type="number" domain={[0, "auto"]} tick={{ fontSize: 10, fill: tickFill }} />
          <YAxis
            type="category"
            dataKey="symbol"
            width={48}
            tick={{ fontSize: 11, fill: isDark ? "#cbd5e1" : "#334155", fontWeight: 600 }}
          />
          <Tooltip
            formatter={(v) => [Number(v), "Điểm"]}
            contentStyle={
              isDark ? { backgroundColor: "#1e293b", border: "1px solid #334155", color: "#e2e8f0" } : undefined
            }
            labelStyle={isDark ? { color: "#e2e8f0" } : undefined}
          />
          <Bar dataKey="score" radius={[0, 4, 4, 0]}>
            {data.map((_, i) => (
              <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function SectorDistributionChart({ picks }: { picks: TopPick[] }) {
  const isDark = useIsDark();
  const data = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of picks) counts.set(p.sector, (counts.get(p.sector) ?? 0) + 1);
    return Array.from(counts.entries())
      .map(([sector, count]) => ({ sector, count }))
      .sort((a, b) => b.count - a.count);
  }, [picks]);

  return (
    <div className="w-full rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
      <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400 dark:text-slate-500">
        Phân bố ngành trong Top 50
      </p>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="count"
              nameKey="sector"
              innerRadius="45%"
              outerRadius="80%"
              paddingAngle={1}
            >
              {data.map((d) => (
                <Cell key={d.sector} fill={colorForSector(d.sector)} />
              ))}
            </Pie>
            <Tooltip
              formatter={(v, n) => [`${v} mã`, n]}
              contentStyle={
                isDark ? { backgroundColor: "#1e293b", border: "1px solid #334155", color: "#e2e8f0" } : undefined
              }
              labelStyle={isDark ? { color: "#e2e8f0" } : undefined}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Chú giải tự dựng, xuống dòng tự do — tránh bị cắt như Legend mặc định của
          recharts khi có nhiều ngành hơn chỗ hiển thị. */}
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
        {data.map((d) => (
          <span key={d.sector} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: colorForSector(d.sector) }}
              aria-hidden="true"
            />
            {d.sector} ({d.count})
          </span>
        ))}
      </div>
    </div>
  );
}

function PickTable({ picks }: { picks: TopPick[] }) {
  return (
    <div className="max-h-80 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
          <tr>
            <th className="px-3 py-2">#</th>
            <th className="px-3 py-2">Mã</th>
            <th className="px-3 py-2">Ngành</th>
            <th className="px-3 py-2 text-right">Điểm</th>
            <th className="px-3 py-2">Lý do</th>
          </tr>
        </thead>
        <tbody>
          {picks.map((p) => (
            <tr
              key={p.symbol}
              className="border-t border-slate-100 odd:bg-white even:bg-slate-50/60 dark:border-slate-800 dark:odd:bg-slate-900 dark:even:bg-slate-900/60"
            >
              <td className="px-3 py-1.5 text-slate-400 dark:text-slate-500">{p.rank}</td>
              <td className="px-3 py-1.5 font-semibold text-slate-900 dark:text-slate-100">{p.symbol}</td>
              <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{p.sector}</td>
              <td className="px-3 py-1.5 text-right font-mono text-slate-700 dark:text-slate-300">{p.score}</td>
              <td className="px-3 py-1.5 text-slate-500 dark:text-slate-400">{p.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TopPicksSection({
  shortTerm,
  longTerm,
  shortTermLowPrice,
  longTermLowPrice,
}: {
  shortTerm: TopPick[];
  longTerm: TopPick[];
  shortTermLowPrice: TopPick[];
  longTermLowPrice: TopPick[];
}) {
  const [tab, setTab] = useState<"short" | "long">("short");
  const picks = tab === "short" ? shortTerm : longTerm;
  const lowPricePicks = tab === "short" ? shortTermLowPrice : longTermLowPrice;

  return (
    <section aria-labelledby="picks-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="picks-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Nhận định — Top 50 cổ phiếu
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Tổng hợp lại mỗi giờ</p>
      </div>

      <div role="tablist" aria-label="Khung thời gian đầu tư" className="flex gap-2">
        {(
          [
            ["short", "Ngắn hạn"],
            ["long", "Dài hạn"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 ${
              tab === key
                ? "bg-indigo-600 text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <TopScoreBarChart picks={picks} />
        <SectorDistributionChart picks={picks} />
      </div>

      <PickTable picks={picks} />

      <div>
        <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
          Cổ phiếu giá thấp đáng cân nhắc (dưới 40.000đ/cp)
        </h3>
        {lowPricePicks.length > 0 ? (
          <PickTable picks={lowPricePicks} />
        ) : (
          <p className="rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500">
            Hiện không có mã nào dưới 40.000đ/cp lọt vào danh sách xếp hạng{" "}
            {tab === "short" ? "ngắn hạn" : "dài hạn"}.
          </p>
        )}
      </div>

      <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
        <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Danh sách và lý do do hệ thống tự động tổng hợp dựa trên số liệu thị trường,
          chỉ mang tính tham khảo, <strong>không phải lời khuyên đầu tư tài chính</strong>.
          Tự chịu trách nhiệm với quyết định giao dịch của bạn.
        </p>
      </div>
    </section>
  );
}
