"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PricePoint } from "@/types/stock";
import { useIsDark } from "@/hooks/useIsDark";

interface Props {
  history: PricePoint[];
  forecast: PricePoint[];
}

export function PriceWaveChart({ history, forecast }: Props) {
  const isDark = useIsDark();
  const bridge = history[history.length - 1];
  const merged = [
    ...history.map((p) => ({ date: p.date, actual: p.price, forecast: undefined as number | undefined })),
    { date: bridge.date, actual: bridge.price, forecast: bridge.price },
    ...forecast.map((p) => ({ date: p.date, actual: undefined as number | undefined, forecast: p.price })),
  ];
  const gridStroke = isDark ? "#334155" : "#e2e8f0";
  const tickFill = isDark ? "#94a3b8" : "#64748b";

  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={merged} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: tickFill }}
            tickFormatter={(d: string) => d.slice(5)}
            minTickGap={24}
          />
          <YAxis
            tick={{ fontSize: 10, fill: tickFill }}
            width={56}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
            domain={["auto", "auto"]}
          />
          <Tooltip
            contentStyle={
              isDark
                ? { backgroundColor: "#1e293b", border: "1px solid #334155", color: "#e2e8f0" }
                : undefined
            }
            labelStyle={isDark ? { color: "#e2e8f0" } : undefined}
            formatter={(value, name) => [
              `${Number(value).toLocaleString("vi-VN")} đ`,
              name === "actual" ? "Thực tế" : "Dự đoán",
            ]}
            labelFormatter={(label) => `Ngày ${label}`}
          />
          <Legend
            formatter={(value: string) => (value === "actual" ? "Thực tế" : "Dự đoán (2 tuần)")}
            wrapperStyle={{ fontSize: 11, color: isDark ? "#cbd5e1" : undefined }}
          />
          <Line
            type="monotone"
            dataKey="actual"
            stroke="#16a34a"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
            connectNulls
          />
          <Line
            type="monotone"
            dataKey="forecast"
            stroke="#eab308"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
            isAnimationActive={false}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
