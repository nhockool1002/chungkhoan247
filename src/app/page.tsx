import { Suspense } from "react";
import { connection } from "next/server";
import { TriangleAlert } from "lucide-react";
import { HeatmapGrid } from "@/components/Heatmap/HeatmapGrid";
import { PortfolioSection } from "@/components/Portfolio/PortfolioSection";
import { TopPicksSection } from "@/components/TopPicks/TopPicksSection";
import { NewsSection } from "@/components/News/NewsSection";
import { TradingSimulatorSection } from "@/components/TradingSimulator/TradingSimulatorSection";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  MARKET_SNAPSHOT_META,
  filterLowPricePicksFrom,
  generateLowPricePicks,
  generateMarketSnapshot,
  generateNews,
  generatePortfolio,
  generateTopPicks,
} from "@/lib/mockData";
import {
  backendHoldingToPortfolioHolding,
  backendStockToStockQuote,
  enrichBackendPicks,
  fetchMarketLatest,
  fetchNewsLatest,
  fetchPortfolioHoldings,
  fetchTopPicksLatest,
} from "@/lib/backendClient";
import { NewsItem, PortfolioHolding, StockQuote, TopPick } from "@/types/stock";

// Luôn format theo giờ Việt Nam (GMT+7) bất kể server chạy ở múi giờ nào (Vercel chạy
// UTC) — không dùng toLocaleString() không truyền timeZone, vì nó lấy múi giờ của máy
// chủ, không phải giờ VN.
function formatVNTime(iso: string): string {
  return new Date(iso).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}

interface DashboardData {
  market: StockQuote[];
  portfolio: PortfolioHolding[];
  shortTerm: TopPick[];
  longTerm: TopPick[];
  shortTermLowPrice: TopPick[];
  longTermLowPrice: TopPick[];
  news: NewsItem[];
  sourceDetail: string;
  updatedAtLabel: string;
  isLive: boolean;
}

async function loadFromBackend(): Promise<DashboardData | null> {
  const marketRes = await fetchMarketLatest();
  if (!marketRes || marketRes.stocks.length === 0) return null;

  const market = marketRes.stocks.map((s) => backendStockToStockQuote(s, marketRes.timestamp));

  const [holdingsRes, shortRes, longRes, newsRes] = await Promise.all([
    fetchPortfolioHoldings(),
    fetchTopPicksLatest("short"),
    fetchTopPicksLatest("long"),
    fetchNewsLatest(20),
  ]);

  // Danh mục sở hữu giờ LUÔN tính từ dữ liệu backend thật (backend đã có holdings thật,
  // không còn fallback về mock cục bộ nữa — nếu backend rỗng/lỗi thì hiện rỗng, PortfolioSection
  // tự xử lý trạng thái rỗng, không bịa dữ liệu).
  const portfolio = holdingsRes ? holdingsRes.holdings.map(backendHoldingToPortfolioHolding) : [];

  const shortTerm = shortRes ? enrichBackendPicks(shortRes.picks, market) : generateTopPicks(market, "short");
  const longTerm = longRes ? enrichBackendPicks(longRes.picks, market) : generateTopPicks(market, "long");
  const shortTermLowPrice = filterLowPricePicksFrom(shortTerm, market);
  const longTermLowPrice = filterLowPricePicksFrom(longTerm, market);

  const news: NewsItem[] = newsRes
    ? newsRes.items.map((n, idx) => ({
        id: String(idx + 1),
        title: n.title,
        source: n.source,
        url: n.url,
        publishedAt: n.published_at,
        summary: n.summary ?? "",
      }))
    : generateNews();

  return {
    market,
    portfolio,
    shortTerm,
    longTerm,
    shortTermLowPrice,
    longTermLowPrice,
    news,
    sourceDetail: "API backend thật (dev1002-api-center)",
    updatedAtLabel: formatVNTime(marketRes.timestamp),
    isLive: true,
  };
}

function loadFromLocalFallback(): DashboardData {
  const market = generateMarketSnapshot();
  const portfolio = generatePortfolio(market);
  const shortTerm = generateTopPicks(market, "short");
  const longTerm = generateTopPicks(market, "long");
  const shortTermLowPrice = generateLowPricePicks(market, "short");
  const longTermLowPrice = generateLowPricePicks(market, "long");
  const news = generateNews();
  return {
    market,
    portfolio,
    shortTerm,
    longTerm,
    shortTermLowPrice,
    longTermLowPrice,
    news,
    sourceDetail: `${MARKET_SNAPSHOT_META.source} (dự phòng cục bộ, chưa có dữ liệu từ backend)`,
    updatedAtLabel: formatVNTime(MARKET_SNAPSHOT_META.fetchedAt),
    isLive: false,
  };
}

async function DashboardContent() {
  // Dữ liệu mock dùng Math.random()/new Date() mỗi lần tải — cần render theo
  // request (không prerender tĩnh) vì cacheComponents mặc định bật ở Next 16.
  await connection();
  const data = (await loadFromBackend()) ?? loadFromLocalFallback();
  const {
    market,
    portfolio,
    shortTerm,
    longTerm,
    shortTermLowPrice,
    longTermLowPrice,
    news,
    sourceDetail,
    updatedAtLabel,
    isLive,
  } = data;

  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Chứng Khoán 247</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Dashboard theo dõi thị trường VN · cập nhật mỗi giờ trong phiên giao dịch
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isLive
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
              }`}
              title={sourceDetail}
            >
              {isLive ? "DỮ LIỆU THẬT" : "DỮ LIỆU DỰ PHÒNG (CỤC BỘ)"} · cập nhật {updatedAtLabel}
            </span>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl items-start gap-2 px-4 pt-4 text-sm text-slate-600 dark:text-slate-300 sm:px-8">
        <TriangleAlert size={16} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        {isLive ? (
          <p>
            Giá/khối lượng/vốn hóa/nhận định/tin tức lấy từ <strong>API backend thật</strong>{" "}
            (dev1002-api-center). Nếu danh mục sở hữu hoặc tin tức chưa có dữ liệu trên
            backend, phần đó tạm hiển thị theo luồng tự tổng hợp cục bộ cho tới khi có dữ
            liệu thật — nội dung "nhận định" chỉ mang tính tham khảo, không phải lời khuyên
            đầu tư tài chính.
          </p>
        ) : (
          <p>
            Chưa lấy được dữ liệu từ API backend (backend trống hoặc chưa phản hồi) — đang
            hiển thị <strong>dữ liệu dự phòng cục bộ</strong> (xem chi tiết khi di chuột vào
            nhãn phía trên). Nội dung "nhận định", "top 50 nên đầu tư" và đường dự đoán giá
            vẫn là <strong>tự tổng hợp/mock</strong>, chỉ mang tính tham khảo, không phải lời
            khuyên đầu tư tài chính.
          </p>
        )}
      </div>

      <main className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-6 sm:px-8">
        <HeatmapGrid quotes={market} />
        <PortfolioSection holdings={portfolio} />
        <TopPicksSection
          shortTerm={shortTerm}
          longTerm={longTerm}
          shortTermLowPrice={shortTermLowPrice}
          longTermLowPrice={longTermLowPrice}
        />
        <TradingSimulatorSection market={market} />
        <NewsSection items={news} />
      </main>

      <footer className="border-t border-slate-200 px-4 py-6 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500 sm:px-8">
        Chứng Khoán 247 · Dashboard cá nhân · Dữ liệu cập nhật theo giờ giao dịch HOSE/HNX
      </footer>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="min-h-full bg-slate-50 dark:bg-slate-950">
      <div className="border-b border-slate-200 bg-white px-4 py-4 dark:border-slate-800 dark:bg-slate-900 sm:px-8">
        <div className="mx-auto h-10 max-w-7xl animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
      </div>
      <main className="mx-auto flex max-w-7xl flex-col gap-10 px-4 py-6 sm:px-8">
        <div className="h-96 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-64 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
      </main>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}
