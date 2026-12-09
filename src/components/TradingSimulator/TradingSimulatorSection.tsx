"use client";

import { useEffect, useMemo, useState } from "react";
import { TriangleAlert, ShoppingCart, Trash2 } from "lucide-react";
import { ALL_SECTOR, SECTOR_UNIVERSE } from "@/lib/mockData";
import { StockQuote } from "@/types/stock";

interface SimPosition {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  qty: number;
  buyPrice: number;
  buyAt: string;
}

interface SimClosedTrade extends SimPosition {
  sellPrice: number;
  sellAt: string;
  realizedPnl: number;
}

interface SimState {
  positions: SimPosition[];
  closed: SimClosedTrade[];
}

const STORAGE_KEY = "chungkhoa247_paper_trading_v1";
const EMPTY_STATE: SimState = { positions: [], closed: [] };

function formatVND(n: number) {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function PnlText({ value, percent }: { value: number; percent?: number }) {
  const positive = value >= 0;
  return (
    <span className={positive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"}>
      {positive ? "+" : ""}
      {formatVND(value)}
      {percent !== undefined && (
        <> ({positive ? "+" : ""}{percent.toFixed(1)}%)</>
      )}
    </span>
  );
}

export function TradingSimulatorSection({ market }: { market: StockQuote[] }) {
  const [state, setState] = useState<SimState>(EMPTY_STATE);
  const [loaded, setLoaded] = useState(false);
  const [symbol, setSymbol] = useState(market[0]?.symbol ?? "");
  const [qty, setQty] = useState(100);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setState(JSON.parse(raw) as SimState);
    } catch {
      // localStorage không khả dụng hoặc dữ liệu hỏng — bắt đầu từ trạng thái rỗng.
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, loaded]);

  const quoteBySymbol = useMemo(() => {
    const m = new Map<string, StockQuote>();
    for (const q of market) m.set(q.symbol, q);
    return m;
  }, [market]);

  const selectedQuote = quoteBySymbol.get(symbol);

  function handleBuy() {
    const quote = quoteBySymbol.get(symbol);
    if (!quote || !Number.isFinite(qty) || qty <= 0) return;
    const position: SimPosition = {
      id: `${quote.symbol}-${Date.now()}`,
      symbol: quote.symbol,
      name: quote.name,
      sector: quote.sector,
      qty: Math.round(qty),
      buyPrice: quote.price,
      buyAt: new Date().toISOString(),
    };
    setState((s) => ({ ...s, positions: [position, ...s.positions] }));
  }

  function handleSell(id: string) {
    setState((s) => {
      const pos = s.positions.find((p) => p.id === id);
      if (!pos) return s;
      const quote = quoteBySymbol.get(pos.symbol);
      const sellPrice = quote?.price ?? pos.buyPrice;
      const closedTrade: SimClosedTrade = {
        ...pos,
        sellPrice,
        sellAt: new Date().toISOString(),
        realizedPnl: (sellPrice - pos.buyPrice) * pos.qty,
      };
      return {
        positions: s.positions.filter((p) => p.id !== id),
        closed: [closedTrade, ...s.closed],
      };
    });
  }

  function handleReset() {
    if (!window.confirm("Xóa toàn bộ lịch sử mua/bán mô phỏng trên máy này?")) return;
    setState(EMPTY_STATE);
  }

  const unrealizedTotal = state.positions.reduce((sum, p) => {
    const quote = quoteBySymbol.get(p.symbol);
    const current = quote?.price ?? p.buyPrice;
    return sum + (current - p.buyPrice) * p.qty;
  }, 0);
  const realizedTotal = state.closed.reduce((sum, c) => sum + c.realizedPnl, 0);

  return (
    <section aria-labelledby="sim-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="sim-title" className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Giả lập mua / bán cổ phiếu
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Lưu trên trình duyệt của bạn, không dùng tiền thật</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">Mua cổ phiếu</h3>

          <label className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
            Mã cổ phiếu
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="cursor-pointer rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {Object.entries(SECTOR_UNIVERSE)
                .filter(([sector]) => sector !== ALL_SECTOR)
                .map(([sector, tickers]) => (
                  <optgroup key={sector} label={sector}>
                    {tickers
                      .filter(([sym]) => quoteBySymbol.has(sym))
                      .map(([sym, name]) => (
                        <option key={sym} value={sym}>
                          {sym} — {name}
                        </option>
                      ))}
                  </optgroup>
                ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-sm text-slate-600 dark:text-slate-300">
            Số lượng (cp)
            <input
              type="number"
              min={1}
              step={100}
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="rounded-md border border-slate-300 px-2 py-1.5 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </label>

          {selectedQuote && (
            <div className="rounded-md bg-slate-50 p-2 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Giá hiện tại: <strong>{formatVND(selectedQuote.price)}</strong>
              {selectedQuote.isEstimated && " (ước lượng)"}
              <br />
              Tổng tiền dự kiến:{" "}
              <strong>{formatVND(selectedQuote.price * (qty || 0))}</strong>
            </div>
          )}

          <button
            type="button"
            onClick={handleBuy}
            disabled={!selectedQuote || !qty || qty <= 0}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-md bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300 dark:disabled:bg-slate-700"
          >
            <ShoppingCart size={16} aria-hidden="true" />
            Mua theo giá hiện tại
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="text-xs text-slate-400 dark:text-slate-500">Lãi/lỗ tạm tính (đang nắm giữ)</div>
              <PnlText value={unrealizedTotal} />
            </div>
            <div>
              <div className="text-xs text-slate-400 dark:text-slate-500">Lãi/lỗ đã chốt (đã bán)</div>
              <PnlText value={realizedTotal} />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Đang nắm giữ ({state.positions.length})
            </h3>
            {state.positions.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500">Chưa mua mã nào.</p>
            ) : (
              <div className="max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th className="px-2 py-1.5">Mã</th>
                      <th className="px-2 py-1.5 text-right">SL</th>
                      <th className="px-2 py-1.5 text-right">Giá mua</th>
                      <th className="px-2 py-1.5 text-right">Giá hiện tại</th>
                      <th className="px-2 py-1.5 text-right">Lãi/lỗ</th>
                      <th className="px-2 py-1.5" />
                    </tr>
                  </thead>
                  <tbody>
                    {state.positions.map((p) => {
                      const quote = quoteBySymbol.get(p.symbol);
                      const current = quote?.price ?? p.buyPrice;
                      const pnl = (current - p.buyPrice) * p.qty;
                      const pnlPct = ((current - p.buyPrice) / p.buyPrice) * 100;
                      return (
                        <tr key={p.id} className="border-t border-slate-100 dark:border-slate-800">
                          <td className="px-2 py-1.5 font-semibold text-slate-900 dark:text-slate-100">
                            {p.symbol}
                          </td>
                          <td className="px-2 py-1.5 text-right">{p.qty}</td>
                          <td className="px-2 py-1.5 text-right font-mono">
                            {formatVND(p.buyPrice)}
                          </td>
                          <td className="px-2 py-1.5 text-right font-mono">
                            {formatVND(current)}
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <PnlText value={pnl} percent={pnlPct} />
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <button
                              type="button"
                              onClick={() => handleSell(p.id)}
                              className="cursor-pointer rounded-md border border-slate-300 px-2 py-1 text-xs font-medium text-slate-600 hover:border-red-300 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-red-500 dark:hover:text-red-400"
                            >
                              Bán
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Lịch sử đã bán ({state.closed.length})
              </h3>
              {state.closed.length > 0 && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="flex cursor-pointer items-center gap-1 text-xs text-slate-400 hover:text-red-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 dark:text-slate-500 dark:hover:text-red-400"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Xóa lịch sử
                </button>
              )}
            </div>
            {state.closed.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500">Chưa có giao dịch nào đã chốt.</p>
            ) : (
              <div className="max-h-56 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-900 dark:text-slate-400">
                    <tr>
                      <th className="px-2 py-1.5">Mã</th>
                      <th className="px-2 py-1.5 text-right">SL</th>
                      <th className="px-2 py-1.5 text-right">Giá mua</th>
                      <th className="px-2 py-1.5 text-right">Giá bán</th>
                      <th className="px-2 py-1.5 text-right">Lãi/lỗ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.closed.map((c) => (
                      <tr key={c.id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-2 py-1.5 font-semibold text-slate-900 dark:text-slate-100">
                          {c.symbol}
                        </td>
                        <td className="px-2 py-1.5 text-right">{c.qty}</td>
                        <td className="px-2 py-1.5 text-right font-mono">
                          {formatVND(c.buyPrice)}
                        </td>
                        <td className="px-2 py-1.5 text-right font-mono">
                          {formatVND(c.sellPrice)}
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <PnlText value={c.realizedPnl} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
        <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Đây là mô phỏng giao dịch, <strong>không dùng tiền thật</strong> và không đặt
          lệnh lên sàn giao dịch nào. Lệnh "mua"/"bán" khớp ngay theo giá hiện tại đang
          hiển thị, lưu cục bộ trên trình duyệt này (xóa dữ liệu trình duyệt sẽ mất lịch
          sử).
        </p>
      </div>
    </section>
  );
}
