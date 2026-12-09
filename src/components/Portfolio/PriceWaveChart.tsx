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

interface Props {
  history: PricePoint[];
  forecast: PricePoint[];
}

export function PriceWaveChart({ history, forecast }: Props) {
  const bridge = history[history.length - 1];
  const merged = [
    ...history.map((p) => ({ date: p.date, actual: p.price, forecast: undefined as number | undefined })),
    { date: bridge.date, actual: bridge.price, forecast: bridge.price },
    ...forecast.map((p) => ({ date: p.date, actual: undefined as number | undefined, forecast: p.price })),
  ];

  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={merged} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: "#64748b" }}
            tickFormatter={(d: string) => d.slice(5)}
            minTickGap={24}
          />
          <YAxis
            tick={{ fontSize: 10, fill: "#64748b" }}
            width={56}
            tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
            domain={["auto", "auto"]}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              `${value.toLocaleString("vi-VN")} đ`,
              name === "actual" ? "Thực tế" : "Dự đoán",
            ]}
            labelFormatter={(label: string) => `Ngày ${label}`}
          />
          <Legend
            formatter={(value: string) => (value === "actual" ? "Thực tế" : "Dự đoán (2 tuần)")}
            wrapperStyle={{ fontSize: 11 }}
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
