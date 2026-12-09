import { createHash, createHmac, randomUUID } from "crypto";
import { PortfolioHolding, PricePoint, StockQuote, TopPick } from "@/types/stock";

/**
 * Client gọi API backend thật (dev1002-api-center, xem
 * docs/order-api/chungkhoa247_order_format_ALL.md). CHỈ dùng ở server (route/
 * Server Component/script Node) — KHÔNG import vào bất kỳ file "use client".
 * X-App-Secret đọc từ biến môi trường, không bao giờ in ra log.
 */

const API_BASE = process.env.CHUNGKHOA247_API_BASE;
const APP_ID = process.env.CHUNGKHOA247_APP_ID;
const APP_SECRET = process.env.CHUNGKHOA247_APP_SECRET;

interface SignedRequestInput {
  method: "GET" | "POST";
  path: string; // bắt đầu bằng "/", ví dụ "/market/latest"
  query?: Record<string, string | undefined>;
  body?: unknown;
}

function sortedQueryString(query?: Record<string, string | undefined>): string {
  if (!query) return "";
  const entries = Object.entries(query).filter(([, v]) => v !== undefined) as [
    string,
    string
  ][];
  entries.sort(([a], [b]) => a.localeCompare(b));
  return entries.map(([k, v]) => `${k}=${v}`).join("&");
}

function sign(canonical: string, secret: string): string {
  return createHmac("sha256", secret).update(canonical).digest("hex");
}

async function callApi<T>(input: SignedRequestInput): Promise<T | null> {
  if (!API_BASE || !APP_ID || !APP_SECRET) {
    console.error(
      "[backendClient] Thiếu biến môi trường CHUNGKHOA247_API_BASE/APP_ID/APP_SECRET"
    );
    return null;
  }
  try {
    const rawBody = input.body !== undefined ? JSON.stringify(input.body) : "";
    const bodyHash = createHash("sha256").update(rawBody).digest("hex");
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID();
    const qs = sortedQueryString(input.query);
    // REQUEST_PATH trong canonical string là path ĐẦY ĐỦ của URL (gồm cả
    // /api/v1/chungkhoa247/...), không phải chỉ phần sau API_BASE.
    const fullPath = new URL(API_BASE + input.path).pathname;
    const canonical = [
      input.method,
      fullPath,
      qs,
      timestamp,
      nonce,
      bodyHash,
    ].join("\n");
    const signature = sign(canonical, APP_SECRET);

    const url = new URL(API_BASE + input.path);
    if (input.query) {
      for (const [k, v] of Object.entries(input.query)) {
        if (v !== undefined) url.searchParams.set(k, v);
      }
    }

    const res = await fetch(url.toString(), {
      method: input.method,
      headers: {
        "Content-Type": "application/json",
        "X-App-ID": APP_ID,
        "X-Timestamp": timestamp,
        "X-Nonce": nonce,
        "X-Signature": signature,
        "X-Platform": "web",
        "X-App-Version": "1.0.0",
      },
      body: input.method === "POST" ? rawBody : undefined,
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`[backendClient] HTTP ${res.status} cho ${input.method} ${input.path}`);
      return null;
    }
    const json = await res.json();
    if (!json?.success || !json?.data) {
      console.error(
        `[backendClient] API trả success=false hoặc thiếu data cho ${input.path}: ${json?.code}`
      );
      return null;
    }
    return json.data as T;
  } catch (err) {
    console.error(`[backendClient] Lỗi gọi ${input.method} ${input.path}:`, err);
    return null;
  }
}

export interface BackendStockRecord {
  symbol: string;
  name: string;
  sector: string;
  price: number;
  change_percent: number;
  state: string;
  volume: number;
  market_cap: number;
}

export async function fetchMarketLatest(
  sector?: string
): Promise<{ stocks: BackendStockRecord[]; timestamp: string } | null> {
  return callApi({ method: "GET", path: "/market/latest", query: { sector } });
}

export interface BackendHolding {
  symbol: string;
  name: string;
  sector: string;
  shares: number;
  cost_basis_total: number;
  current_price: number | null;
  history: PricePoint[];
  forecast: PricePoint[];
}

export async function fetchPortfolioHoldings(): Promise<{
  holdings: BackendHolding[];
} | null> {
  return callApi({ method: "GET", path: "/portfolio/holdings" });
}

export interface BackendTopPick {
  rank: number;
  symbol: string;
  score: number;
  reason: string;
}

export async function fetchTopPicksLatest(
  horizon: "short" | "long"
): Promise<{ generated_at: string; horizon: string; picks: BackendTopPick[] } | null> {
  return callApi({ method: "GET", path: "/picks/latest", query: { horizon } });
}

export interface BackendNewsItem {
  title: string;
  source: string;
  url: string;
  summary?: string;
  published_at: string;
}

export async function fetchNewsLatest(
  limit?: number
): Promise<{ items: BackendNewsItem[] } | null> {
  return callApi({
    method: "GET",
    path: "/news/latest",
    query: limit ? { limit: String(limit) } : undefined,
  });
}

export function backendStockToStockQuote(
  r: BackendStockRecord,
  updatedAt: string
): StockQuote {
  return {
    symbol: r.symbol,
    name: r.name,
    sector: r.sector,
    price: r.price,
    changePercent: r.change_percent,
    state: r.state as StockQuote["state"],
    volume: r.volume,
    marketCap: r.market_cap,
    updatedAt,
  };
}

/** GET_TOP_PICKS_LATEST chỉ trả {rank,symbol,score,reason} — join lại name/sector
 * từ market (theo symbol) để dùng chung UI với luồng mock/local. */
export function enrichBackendPicks(
  picks: BackendTopPick[],
  market: StockQuote[]
): TopPick[] {
  const bySymbol = new Map(market.map((q) => [q.symbol, q]));
  return picks.map((p) => {
    const q = bySymbol.get(p.symbol);
    return {
      rank: p.rank,
      symbol: p.symbol,
      name: q?.name ?? p.symbol,
      sector: q?.sector ?? "",
      score: p.score,
      reason: p.reason,
    };
  });
}

export function backendHoldingToPortfolioHolding(h: BackendHolding): PortfolioHolding {
  const avgCost = Math.round(h.cost_basis_total / h.shares);
  return {
    symbol: h.symbol,
    name: h.name,
    sector: h.sector,
    shares: h.shares,
    costBasisTotal: h.cost_basis_total,
    avgCost,
    // current_price/history/forecast có thể chưa có ngay sau khi backend vừa thêm 1
    // holding mới (trước lần push_hourly_data.py kế tiếp) — fallback về giá vốn, PnL = 0,
    // thay vì NaN/crash.
    currentPrice: h.current_price ?? avgCost,
    history: h.history,
    forecast: h.forecast,
  };
}
