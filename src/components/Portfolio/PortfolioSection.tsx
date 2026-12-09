import { TriangleAlert } from "lucide-react";
import { PortfolioHolding } from "@/types/stock";
import { PriceWaveChart } from "./PriceWaveChart";

function formatVND(n: number) {
  return `${Math.round(n).toLocaleString("vi-VN")} đ`;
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
        <PriceWaveChart history={holding.history} forecast={holding.forecast} />
      </div>
    </article>
  );
}

export function PortfolioSection({
  holdings,
  isLive,
}: {
  holdings: PortfolioHolding[];
  isLive: boolean;
}) {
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

      {!isLive && (
        <div className="flex gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">
          <TriangleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          <p>
            Backend chưa có danh mục sở hữu nào (chưa được thêm thủ công phía backend) —
            đang hiển thị <strong>dữ liệu dự phòng cục bộ</strong> cho 4 mã KBC/SSI/HVN/SHB,
            giá cập nhật theo giá thị trường thật nhưng sóng giá history/forecast vẫn là
            tự tổng hợp cho tới khi backend có dữ liệu thật.
          </p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {holdings.map((h) => (
          <HoldingCard key={h.symbol} holding={h} />
        ))}
      </div>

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
