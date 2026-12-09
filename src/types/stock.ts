export type StockState = "tang" | "giam" | "tran" | "san" | "dung";

export interface StockQuote {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  changePercent: number;
  state: StockState;
  volume: number;
  marketCap: number;
  updatedAt: string;
  exchange?: "hose" | "hnx" | "upcom" | null;
  /** true nếu nguồn dữ liệu thật không có mã này — số liệu là ước lượng placeholder */
  isEstimated?: boolean;
}

export interface PricePoint {
  date: string;
  price: number;
}

export interface PortfolioHolding {
  symbol: string;
  name: string;
  sector: string;
  shares: number;
  costBasisTotal: number;
  avgCost: number;
  currentPrice: number;
  history: PricePoint[];
  forecast: PricePoint[];
}

export interface TopPick {
  rank: number;
  symbol: string;
  name: string;
  sector: string;
  score: number;
  reason: string;
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  summary: string;
}

export const STATE_META: Record<
  StockState,
  { label: string; bg: string; fg: string; ring: string }
> = {
  tang: { label: "Tăng", bg: "#16a34a", fg: "#ffffff", ring: "#15803d" },
  giam: { label: "Giảm", bg: "#dc2626", fg: "#ffffff", ring: "#b91c1c" },
  tran: { label: "Trần", bg: "#a21caf", fg: "#ffffff", ring: "#86198f" },
  san: { label: "Sàn", bg: "#2563eb", fg: "#ffffff", ring: "#1d4ed8" },
  dung: { label: "Đứng giá", bg: "#ca8a04", fg: "#1c1917", ring: "#a16207" },
};
