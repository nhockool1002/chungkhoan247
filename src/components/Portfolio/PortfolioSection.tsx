import { TriangleAlert, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { PortfolioHolding } from "@/types/stock";
import { PriceWaveChart } from "./PriceWaveChart";

function formatVND(n: number) {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
}

function PortfolioSummaryCard({ holdings }: { holdings: PortfolioHolding[] }) {
  if (holdings.length === 0) return null;

  const rows = holdings.map((h) => {
    const marketValue = h.currentPrice * h.shares;
    const pnl = marketValue - h.costBasisTotal;
    const pnlPct = h.costBasisTotal > 0 ? (pnl / h.costBasisTotal) * 100 : 0;
    return { symbol: h.symbol, costBasisTotal: h.costBasisTotal, marketValue, pnl, pnlPct };
  });
  const totalCost = rows.reduce((sum, r) => sum + r.costBasisTotal, 0);
  const totalMarketValue = rows.reduce((sum, r) => sum + r.marketValue, 0);
  const totalPnl = totalMarketValue - totalCost;
  const totalPnlPct = totalCost > 0 ? (totalPnl / totalCost) * 100 : 0;
  const totalPositive = totalPnl >= 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex items-start gap-3">
          <span className="rounded-lg bg-slate-100 p-2 text-slate-500">
            <Wallet size={18} aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs text-slate-400">Tổng vốn</div>
            <div className="text-lg font-semibold text-slate-900">{formatVND(totalCost)}</div>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <span className="rounded-lg bg-slate-100 p-2 text-slate-500">
            <Wallet size={18} aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs text-slate-400">Giá trị thị trường hiện tại</div>
            <div className="text-lg font-semibold text-slate-900">
              {formatVND(totalMarketValue)}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <span
            className={`rounded-lg p-2 ${
              totalPositive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
            }`}
          >
            {totalPositive ? (
              <TrendingUp size={18} aria-hidden="true" />
            ) : (
              <TrendingDown size={18} aria-hidden="true" />
            )}
          </span>
          <div>
            <div className="text-xs text-slate-400">Tổng lãi/lỗ</div>
            <div
              className={`text-lg font-semibold ${
                totalPositive ? "text-emerald-600" : "text-red-600"
              }`}
            >
              {totalPositive ? "+" : ""}
              {formatVND(totalPnl)} ({totalPositive ? "+" : ""}
              {totalPnlPct.toFixed(1)}%)
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-sm">
        {rows.map((r) => {
          const positive = r.pnl >= 0;
          return (
            <div key={r.symbol} className="flex items-center gap-1.5">
              <span className="font-semibold text-slate-700">{r.symbol}</span>
              <span className={positive ? "text-emerald-600" : "text-red-600"}>
                {positive ? "+" : ""}
                {formatVND(r.pnl)} ({positive ? "+" : ""}
                {r.pnlPct.toFixed(1)}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function HoldingCard({ holding }: { holding: PortfolioHolding }) {
  const marketValue = holding.currentPrice * holding.shares;
  const pnl = marketValue - holding.costBasisTotal;
  const pnlPct = (pnl / holding.costBasisTotal) * 100;
  const positive = pnl >= 0;

  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            {holding.symbol}{" "}
            <span className="font-normal text-slate-500">— {holding.name}</span>
          </h3>
          <p className="text-xs text-slate-400">{holding.sector}</p>
        </div>
        <div className="text-right">
          <div
            className={`text-sm font-semibold ${
              positive ? "text-emerald-600" : "text-red-600"
            }`}
          >
            {positive ? "+" : ""}
            {formatVND(pnl)} ({positive ? "+" : ""}
            {pnlPct.toFixed(1)}%)
          </div>
          <div className="text-xs text-slate-400">Lãi/lỗ tạm tính</div>
        </div>
      </header>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs text-slate-400">Số lượng</dt>
          <dd className="font-medium text-slate-800">{holding.shares} cp</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Giá vốn/cp</dt>
          <dd className="font-medium text-slate-800">{formatVND(holding.avgCost)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Giá hiện tại</dt>
          <dd className="font-medium text-slate-800">{formatVND(holding.currentPrice)}</dd>
        </div>
        <div>
          <dt className="text-xs text-slate-400">Giá trị thị trường</dt>
          <dd className="font-medium text-slate-800">{formatVND(marketValue)}</dd>
        </div>
      </dl>

      <div className="mt-3">
        {holding.history.length > 0 ? (
          <PriceWaveChart history={holding.history} forecast={holding.forecast} />
        ) : (
          <p className="rounded-md bg-slate-50 p-3 text-xs text-slate-400">
            Chưa có dữ liệu sóng giá (đang chờ lần đẩy dữ liệu tiếp theo từ backend).
          </p>
        )}
      </div>
    </article>
  );
}

export function PortfolioSection({ holdings }: { holdings: PortfolioHolding[] }) {
  return (
    <section aria-labelledby="portfolio-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="portfolio-title" className="text-lg font-semibold text-slate-900">
          Danh mục sở hữu
        </h2>
        <p className="text-sm text-slate-500">
          Mua thêm mã mới sẽ được thêm qua Backend, không chỉnh trực tiếp ở đây
        </p>
      </div>

      {holdings.length === 0 ? (
        <div className="flex gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>Backend chưa có danh mục sở hữu nào.</p>
        </div>
      ) : (
        <>
          <PortfolioSummaryCard holdings={holdings} />

          <div className="grid gap-4 sm:grid-cols-2">
            {holdings.map((h) => (
              <HoldingCard key={h.symbol} holding={h} />
            ))}
          </div>
        </>
      )}

      <div className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
        <p>
          Đường dự đoán (vàng) là ước tính tự động dựa trên xu hướng giá gần nhất, mang
          tính tham khảo, <strong>không phải lời khuyên đầu tư</strong> và không đảm bảo
          chính xác. Tự chịu trách nhiệm với quyết định giao dịch của bạn.
        </p>
      </div>
    </section>
  );
}
