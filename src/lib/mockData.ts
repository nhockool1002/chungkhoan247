import {
  NewsItem,
  PortfolioHolding,
  PricePoint,
  StockQuote,
  StockState,
  TopPick,
} from "@/types/stock";
import realSnapshot from "@/data/market-snapshot.json";

export const ALL_SECTOR = "Tất cả";

export const SECTOR_UNIVERSE: Record<string, string[][]> = {
  "Ngân hàng": [
    ["VCB", "Vietcombank"],
    ["BID", "BIDV"],
    ["CTG", "VietinBank"],
    ["TCB", "Techcombank"],
    ["MBB", "MB Bank"],
    ["ACB", "ACB"],
    ["SHB", "SHB"],
    ["EIB", "Eximbank"],
    ["VPB", "VPBank"],
    ["HDB", "HDBank"],
    ["STB", "Sacombank"],
    ["LPB", "LienVietPostBank"],
    ["OCB", "OCB"],
    ["MSB", "MSB"],
    ["NAB", "Nam A Bank"],
    ["ABB", "ABBank"],
    ["BAB", "Bac A Bank"],
    ["VIB", "VIB"],
  ],
  "Chứng khoán": [
    ["SSI", "SSI Securities"],
    ["VND", "VNDirect"],
    ["HCM", "HSC"],
    ["VCI", "Vietcap"],
    ["SHS", "Saigon-Hanoi Securities"],
    ["FTS", "FPT Securities"],
    ["AGR", "Agriseco"],
    ["BSI", "BIDV Securities"],
    ["CTS", "VietinBank Securities"],
    ["MBS", "MB Securities"],
    ["ORS", "Tien Phong Securities"],
    ["TVS", "Thien Viet Securities"],
    ["VIX", "VIX Securities"],
    ["APG", "An Phat Securities"],
  ],
  "Bất động sản": [
    ["VHM", "Vinhomes"],
    ["VIC", "Vingroup"],
    ["NVL", "Novaland"],
    ["KDH", "Khang Dien House"],
    ["DXG", "Dat Xanh Group"],
    ["PDR", "Phat Dat"],
    ["KBC", "Kinh Bac City"],
    ["HDC", "Hodeco"],
    ["HDG", "Ha Do Group"],
    ["NLG", "Nam Long Group"],
    ["DIG", "DIC Corp"],
    ["SCR", "Sacomreal"],
    ["LDG", "LDG Investment"],
    ["CEO", "CEO Group"],
    ["HQC", "Hoang Quan Land"],
    ["ITA", "Tan Tao Industrial"],
    ["SZL", "Sonadezi Long Thanh"],
    ["TIP", "Tin Nghia Industrial"],
    ["D2D", "Industrial Urban Dev No.2"],
    ["NTL", "Nha Tu Liem"],
    ["VPI", "Van Phu Invest"],
    ["VRE", "Vincom Retail"],
  ],
  "Dầu khí & Nhiên liệu": [
    ["GAS", "PV GAS"],
    ["PLX", "Petrolimex"],
    ["PVD", "PV Drilling"],
    ["PVS", "PTSC"],
    ["BSR", "Binh Son Refining"],
    ["OIL", "PV OIL"],
    ["PVC", "PTSC Chemical"],
    ["PVB", "PTSC Phu My"],
    ["PGS", "PV Gas South"],
    ["PVT", "PV Transportation"],
  ],
  "Bán lẻ": [
    ["MWG", "Mobile World"],
    ["PNJ", "Phu Nhuan Jewelry"],
    ["FRT", "FPT Retail"],
    ["DGW", "Digiworld"],
    ["PET", "Petrosetco"],
    ["HAX", "Hang Xanh Motors"],
    ["AST", "Taseco Air Services"],
    ["SVC", "Savico"],
  ],
  "Thực phẩm - Đồ uống": [
    ["VNM", "Vinamilk"],
    ["MSN", "Masan Group"],
    ["SAB", "Sabeco"],
    ["KDC", "KIDO"],
    ["QNS", "Duong Quang Ngai"],
    ["VCF", "Vinacafe Bien Hoa"],
    ["NAF", "Nafoods Group"],
    ["SBT", "TTC Sugar"],
    ["BHN", "Habeco"],
    ["DBC", "Dabaco"],
  ],
  "Thép": [
    ["HPG", "Hoa Phat Group"],
    ["HSG", "Hoa Sen Group"],
    ["NKG", "Nam Kim Steel"],
    ["SMC", "SMC Trading"],
    ["TLH", "Thep Tien Len"],
    ["VGS", "Viet Duc Steel"],
    ["POM", "Pomina Steel"],
    ["TVN", "VNSteel"],
  ],
  "Xây dựng & VLXD": [
    ["CTD", "Coteccons"],
    ["HBC", "Hoa Binh Construction"],
    ["VCG", "Vinaconex"],
    ["HTN", "Hung Thinh Incons"],
    ["FCN", "FECON"],
    ["LCG", "Licogi 16"],
    ["PC1", "PC1 Group"],
    ["C4G", "Cuong Thuan IDICO"],
    ["DPG", "Dat Phuong"],
    ["VGC", "Viglacera"],
  ],
  "Dệt may": [
    ["TNG", "TNG Investment"],
    ["TCM", "Thanh Cong Textile"],
    ["VGT", "Vinatex"],
    ["GIL", "Gilimex"],
    ["MSH", "Song Hong Garment"],
    ["STK", "Soi The Ky"],
    ["ADS", "Damsan"],
    ["EVE", "Everpia"],
  ],
  "Hàng không & Vận tải": [
    ["HVN", "Vietnam Airlines"],
    ["VJC", "Vietjet"],
    ["ACV", "Airports Corp Vietnam"],
    ["SCS", "Saigon Cargo Service"],
    ["VOS", "Vosco"],
    ["VTO", "Vitaco"],
    ["PVP", "PVTrans Pacific"],
    ["TCL", "Transimex"],
  ],
  "Bảo hiểm": [
    ["BVH", "Bao Viet Holdings"],
    ["PVI", "PVI Holdings"],
    ["BMI", "Bao Minh Insurance"],
    ["MIG", "MIC Insurance"],
    ["VNR", "Vinare"],
    ["PRE", "PVI Reinsurance"],
    ["PTI", "PTI Insurance"],
    ["ABI", "ABIC Insurance"],
  ],
  "Công nghệ": [
    ["FPT", "FPT Corporation"],
    ["CMG", "CMC Corporation"],
    ["ELC", "Elcom"],
    ["ITD", "Infrastructure Tech"],
    ["VTK", "Viettel Tech"],
    ["SAM", "SAM Holdings"],
    ["ICT", "Viettel CHT"],
    ["SGT", "Saigontel"],
  ],
  "Thủy sản": [
    ["VHC", "Vinh Hoan Corp"],
    ["MPC", "Minh Phu Seafood"],
    ["ANV", "Nam Viet Corp"],
    ["IDI", "I.D.I Corp"],
    ["FMC", "Sao Ta Foods"],
    ["ASM", "Sao Mai Group"],
    ["CMX", "Ca Mau Seafood"],
  ],
  "Cao su": [
    ["DPR", "Dong Phu Rubber"],
    ["PHR", "Phuoc Hoa Rubber"],
    ["TRC", "Tay Ninh Rubber"],
    ["HRC", "Hoa Binh Rubber"],
    ["DRI", "Dong Phu-Kratie Rubber"],
  ],
  "Điện - Nước - Khí đốt": [
    ["POW", "PV Power"],
    ["NT2", "Nhon Trach 2 Power"],
    ["REE", "REE Corporation"],
    ["GEG", "Gia Lai Electricity"],
    ["TV2", "Power Engineering Consulting 2"],
    ["VSH", "Vinh Son Song Hinh Hydro"],
    ["SBA", "Ba Thuoc Hydro"],
    ["PPC", "Pha Lai Thermal Power"],
    ["QTP", "Quang Ninh Thermal Power"],
    ["BWE", "Biwase"],
  ],
  "Dược phẩm & Y tế": [
    ["DHG", "Duoc Hau Giang"],
    ["IMP", "Imexpharm"],
    ["DBD", "Binh Dinh Pharma"],
    ["TRA", "Traphaco"],
    ["DMC", "Domesco"],
    ["AMV", "Amvi Pharma"],
    ["OPC", "OPC Pharma"],
    ["VMD", "Vimedimex"],
  ],
  "Hóa chất": [
    ["DGC", "Duc Giang Chemical"],
    ["DPM", "Phu My Fertilizer"],
    ["DCM", "Ca Mau Fertilizer"],
    ["CSV", "CSV Chemical"],
    ["LAS", "Lam Thao Fertilizer"],
    ["BFC", "Binh Dien Fertilizer"],
  ],
  "Nhựa & Bao bì": [
    ["AAA", "An Phat Bioplastics"],
    ["BMP", "Binh Minh Plastics"],
    ["NTP", "Tien Phong Plastics"],
    ["TPC", "Tan Dai Hung Plastics"],
    ["DAG", "Dong A Plastics"],
  ],
  "Logistics & Cảng biển": [
    ["GMD", "Gemadept"],
    ["VSC", "Vietnam Container Shipping"],
    ["HAH", "Hai An Transport"],
    ["PHP", "Hai Phong Port"],
    ["DVP", "Dinh Vu Port"],
    ["TCO", "Tien Giang Transport"],
    ["STG", "Sotrans"],
  ],
  "Khu công nghiệp": [
    ["SZC", "Sonadezi Chau Duc"],
    ["IDC", "IDICO"],
    ["BCM", "Becamex IDC"],
    ["SIP", "SIP Investment"],
    ["LHG", "Long Hau Corp"],
    ["NTC", "Nam Tan Uyen Corp"],
  ],
};

// Simple seeded RNG so a given session renders a stable-looking market.
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261209);

// Biên độ dao động mỗi sàn khác nhau (HOSE +-7%, HNX +-10%, UPCOM +-15%).
// Trừ 0.1 để bù sai số làm tròn của nguồn dữ liệu khi so khớp "đúng trần/sàn".
const EXCHANGE_CEILING: Record<string, number> = {
  hose: 7,
  hnx: 10,
  upcom: 15,
};

function classify(changePercent: number, ceilingLimit: number): StockState {
  if (changePercent >= ceilingLimit - 0.1) return "tran";
  if (changePercent <= -(ceilingLimit - 0.1)) return "san";
  if (changePercent > 0.05) return "tang";
  if (changePercent < -0.05) return "giam";
  return "dung";
}

export const MARKET_SNAPSHOT_META = {
  source: realSnapshot.source,
  fetchedAt: realSnapshot.fetchedAt,
  note: realSnapshot.note,
};

/**
 * Dữ liệu THẬT lấy 1 lần từ scripts/fetch-market-snapshot.py (nguồn chính: SSI
 * iBoard; dự phòng: Entrade/DNSE chart-api — xem README mục 3), ghi ra
 * src/data/market-snapshot.json, không random/refresh — tải lại trang vẫn ra
 * cùng số liệu cho tới khi script fetch chạy lại. Đây là giải pháp tạm thời
 * trong lúc chờ backend dev1002-api-center xong API POST/GET thật (xem
 * docs/order-api/chungkhoa247_order_format_ALL.md).
 */
export function generateMarketSnapshot(): StockQuote[] {
  return realSnapshot.stocks.map((s): StockQuote => {
    const ceilingLimit = EXCHANGE_CEILING[s.exchange ?? "hose"] ?? 7;
    return {
      symbol: s.symbol,
      name: s.name,
      sector: s.sector,
      price: s.price,
      changePercent: s.changePercent,
      state: classify(s.changePercent, ceilingLimit),
      volume: s.volume,
      marketCap: s.marketCap,
      updatedAt: realSnapshot.fetchedAt,
      exchange: s.exchange as StockQuote["exchange"],
      isEstimated: s.isEstimated,
    };
  });
}

function buildWave(
  startPrice: number,
  days: number,
  volatility: number,
  startDate: Date,
  direction: 1 | -1 | 0 = 0
): PricePoint[] {
  const points: PricePoint[] = [];
  let price = startPrice;
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const drift = direction === 0 ? (rand() - 0.5) * 0.004 : direction * 0.003;
    const noise = (rand() - 0.5) * volatility;
    price = Math.max(1000, price * (1 + drift + noise));
    points.push({ date: d.toISOString().slice(0, 10), price: Math.round(price) });
  }
  return points;
}

const PORTFOLIO_SEED: {
  symbol: string;
  shares: number;
  costBasisTotal: number;
}[] = [
  { symbol: "KBC", shares: 200, costBasisTotal: 5_655_650 },
  { symbol: "SSI", shares: 84, costBasisTotal: 1_559_123 },
  { symbol: "HVN", shares: 60, costBasisTotal: 1_429_423 },
  { symbol: "SHB", shares: 3, costBasisTotal: 39_789 },
];

export function generatePortfolio(market: StockQuote[]): PortfolioHolding[] {
  const today = new Date();
  const historyStart = new Date(today);
  historyStart.setDate(historyStart.getDate() - 44);

  return PORTFOLIO_SEED.map((seed) => {
    const quote = market.find((q) => q.symbol === seed.symbol);
    const avgCost = Math.round(seed.costBasisTotal / seed.shares);
    const rawHistory = buildWave(avgCost, 45, 0.025, historyStart, 0);
    const rawLast = rawHistory[rawHistory.length - 1].price;
    // Hình dạng sóng vẫn là mock, nhưng neo điểm cuối đúng bằng giá THẬT hiện
    // tại (quote.price) bằng cách co giãn tỉ lệ toàn bộ chuỗi theo hệ số này.
    const realCurrentPrice = quote?.price ?? rawLast;
    const scale = realCurrentPrice / rawLast;
    const history = rawHistory.map((p) => ({
      date: p.date,
      price: Math.round(p.price * scale),
    }));
    const lastActual = history[history.length - 1].price;
    const forecastStart = new Date(today);
    forecastStart.setDate(forecastStart.getDate() + 1);
    const trendDirection: 1 | -1 =
      quote && quote.changePercent >= 0 ? 1 : -1;
    const forecast = buildWave(lastActual, 14, 0.018, forecastStart, trendDirection);

    return {
      symbol: seed.symbol,
      name: quote?.name ?? seed.symbol,
      sector: quote?.sector ?? "",
      shares: seed.shares,
      costBasisTotal: seed.costBasisTotal,
      avgCost,
      currentPrice: realCurrentPrice,
      history,
      forecast,
    };
  });
}

interface SectorStat {
  avgChange: number;
  avgVolume: number;
  avgMarketCap: number;
  count: number;
}

function computeSectorStats(market: StockQuote[]): Map<string, SectorStat> {
  const sums = new Map<
    string,
    { change: number; volume: number; marketCap: number; count: number }
  >();
  for (const q of market) {
    if (q.isEstimated) continue; // không lấy mã placeholder vào trung bình ngành thật
    const s = sums.get(q.sector) ?? { change: 0, volume: 0, marketCap: 0, count: 0 };
    s.change += q.changePercent;
    s.volume += q.volume;
    s.marketCap += q.marketCap;
    s.count += 1;
    sums.set(q.sector, s);
  }
  const stats = new Map<string, SectorStat>();
  for (const [sector, s] of sums) {
    stats.set(sector, {
      avgChange: s.change / s.count,
      avgVolume: s.volume / s.count,
      avgMarketCap: s.marketCap / s.count,
      count: s.count,
    });
  }
  return stats;
}

function fmtPct(n: number): string {
  return `${n >= 0 ? "+" : ""}${n.toFixed(2)}%`;
}

function buildShortTermReason(q: StockQuote, stat: SectorStat | undefined): string {
  if (q.isEstimated) {
    return `Chưa lấy được dữ liệu thật cho mã này từ cả nguồn chính (SSI iBoard) lẫn nguồn dự phòng (Entrade/DNSE) — dùng giá trung bình ngành tạm thời, chưa đủ cơ sở để xếp hạng.`;
  }
  const volumeTxt = `khối lượng khớp phiên ${Math.round(q.volume).toLocaleString("vi-VN")} cp`;
  if (!stat || stat.count < 2) {
    return `Biến động phiên này ${fmtPct(q.changePercent)}, ${volumeTxt} (ngành ${q.sector} chỉ có 1 mã trong danh sách theo dõi nên chưa so được với trung bình ngành).`;
  }
  const diff = q.changePercent - stat.avgChange;
  const vsSectorTxt =
    Math.abs(diff) < 0.05
      ? `ngang trung bình ngành ${q.sector} (${fmtPct(stat.avgChange)})`
      : `${diff > 0 ? "cao hơn" : "thấp hơn"} trung bình ngành ${q.sector} (${fmtPct(stat.avgChange)}) khoảng ${Math.abs(diff).toFixed(2)} điểm %`;
  const volRatio = stat.avgVolume > 0 ? q.volume / stat.avgVolume : 1;
  const volVsSectorTxt =
    stat.avgVolume > 0
      ? `, ${volumeTxt} — ${volRatio >= 1 ? "gấp" : "bằng"} ${volRatio.toFixed(1)} lần trung bình ngành`
      : `, ${volumeTxt}`;
  return `Biến động phiên này ${fmtPct(q.changePercent)}, ${vsSectorTxt}${volVsSectorTxt}.`;
}

function buildLongTermReason(q: StockQuote, stat: SectorStat | undefined): string {
  if (q.isEstimated) {
    return `Chưa lấy được dữ liệu thật cho mã này từ cả nguồn chính (SSI iBoard) lẫn nguồn dự phòng (Entrade/DNSE) — dùng giá trung bình ngành tạm thời, chưa đủ cơ sở để xếp hạng.`;
  }
  if (!stat || stat.count < 2 || stat.avgMarketCap <= 0) {
    return `Vốn hóa ước tính (giá × KLGD phiên, xem ghi chú nguồn) thuộc nhóm có thể so sánh hạn chế do ngành ${q.sector} ít mã theo dõi; biến động phiên hiện tại ${fmtPct(q.changePercent)}.`;
  }
  const capRatio = q.marketCap / stat.avgMarketCap;
  const capTxt =
    capRatio >= 1
      ? `cao hơn trung bình ngành ${q.sector} khoảng ${((capRatio - 1) * 100).toFixed(0)}%`
      : `thấp hơn trung bình ngành ${q.sector} khoảng ${((1 - capRatio) * 100).toFixed(0)}%`;
  return `Vốn hóa ước tính (giá × KLGD phiên, xem ghi chú nguồn) ${capTxt}; biến động phiên hiện tại ${fmtPct(q.changePercent)}.`;
}

function rankedPool(market: StockQuote[], horizon: "short" | "long"): StockQuote[] {
  // Nhiều mã có thể cùng kịch trần (+7%) nên cần tiêu chí phụ để tách hạng,
  // tránh Top 10 hiện toàn điểm số trùng nhau trên biểu đồ.
  return [...market].sort((a, b) => {
    if (horizon === "short") {
      return b.changePercent - a.changePercent || b.volume - a.volume;
    }
    return b.marketCap - a.marketCap || b.changePercent - a.changePercent;
  });
}

function toTopPick(
  q: StockQuote,
  idx: number,
  horizon: "short" | "long",
  sectorStats: Map<string, SectorStat>,
  priceNote?: string
): TopPick {
  const stat = sectorStats.get(q.sector);
  const baseReason =
    horizon === "short" ? buildShortTermReason(q, stat) : buildLongTermReason(q, stat);
  return {
    rank: idx + 1,
    symbol: q.symbol,
    name: q.name,
    sector: q.sector,
    // Điểm giảm dần theo hạng (có nhiễu nhỏ) để biểu đồ Top 10 trực quan,
    // không phụ thuộc trực tiếp vào % thay đổi (dễ trùng ở mức trần/sàn) —
    // nhưng thứ tự hạng (và do đó điểm) vẫn bắt nguồn từ sắp xếp theo số
    // liệu THẬT (changePercent/volume hoặc marketCap/changePercent) ở trên.
    score: Math.round((92 - idx * 0.55 - rand() * 2) * 10) / 10,
    reason: priceNote ? `${priceNote} ${baseReason}` : baseReason,
  };
}

export function generateTopPicks(
  market: StockQuote[],
  horizon: "short" | "long"
): TopPick[] {
  const sectorStats = computeSectorStats(market);
  const pool = rankedPool(market, horizon);
  return pool.slice(0, 50).map((q, idx) => toTopPick(q, idx, horizon, sectorStats));
}

const LOW_PRICE_THRESHOLD = 40_000;

/**
 * Trong các mã lọt Top (xếp hạng như generateTopPicks), lọc riêng những mã có
 * giá THẬT dưới `LOW_PRICE_THRESHOLD` VNĐ/cp — nhóm "giá thấp, đáng cân nhắc".
 * Dùng lại đúng tiêu chí xếp hạng/lý do thật như Top 50, chỉ thêm bộ lọc giá
 * và thêm 1 câu nêu rõ giá hiện tại ở đầu lý do.
 */
export function generateLowPricePicks(
  market: StockQuote[],
  horizon: "short" | "long",
  limit = 10
): TopPick[] {
  const sectorStats = computeSectorStats(market);
  const pool = rankedPool(market, horizon).filter(
    (q) => !q.isEstimated && q.price < LOW_PRICE_THRESHOLD
  );
  return pool.slice(0, limit).map((q, idx) => {
    const priceNote = `Giá hiện tại ${q.price.toLocaleString("vi-VN")}đ/cp (dưới ngưỡng ${LOW_PRICE_THRESHOLD.toLocaleString("vi-VN")}đ).`;
    return toTopPick(q, idx, horizon, sectorStats, priceNote);
  });
}

/**
 * Biến thể của generateLowPricePicks dùng khi Top 50 đã được TÍNH SẴN ở nơi khác
 * (ví dụ: lấy thẳng từ backend qua GET_TOP_PICKS_LATEST, vốn chỉ trả
 * {rank,symbol,score,reason} — không có price). Lọc lại trong chính 50 mã đó
 * theo giá thật tra từ `market` (theo symbol), không tính lại thứ hạng/lý do.
 */
export function filterLowPricePicksFrom(
  picks: TopPick[],
  market: StockQuote[],
  limit = 10
): TopPick[] {
  const bySymbol = new Map(market.map((q) => [q.symbol, q]));
  const filtered = picks.filter((p) => {
    const q = bySymbol.get(p.symbol);
    return q && !q.isEstimated && q.price < LOW_PRICE_THRESHOLD;
  });
  return filtered.slice(0, limit).map((p, idx) => {
    const q = bySymbol.get(p.symbol)!;
    const priceNote = `Giá hiện tại ${q.price.toLocaleString("vi-VN")}đ/cp (dưới ngưỡng ${LOW_PRICE_THRESHOLD.toLocaleString("vi-VN")}đ).`;
    return { ...p, rank: idx + 1, reason: `${priceNote} ${p.reason}` };
  });
}

const NEWS_SEED: Omit<NewsItem, "id">[] = [
  {
    title: "VN-Index giữ sắc xanh phiên sáng, nhóm ngân hàng dẫn dắt (dữ liệu mẫu)",
    source: "cafef.vn",
    url: "https://cafef.vn/mock-news-1",
    publishedAt: new Date().toISOString(),
    summary: "Tóm tắt mẫu: dòng tiền tập trung ở nhóm vốn hóa lớn, thanh khoản thấp hơn trung bình 10 phiên.",
  },
  {
    title: "Khối ngoại mua ròng trở lại sau 5 phiên bán ròng liên tiếp (dữ liệu mẫu)",
    source: "vietstock.vn",
    url: "https://vietstock.vn/mock-news-2",
    publishedAt: new Date().toISOString(),
    summary: "Tóm tắt mẫu: giá trị mua ròng tập trung ở nhóm bất động sản và chứng khoán.",
  },
  {
    title: "Giá dầu thế giới biến động, cổ phiếu nhóm dầu khí phân hóa (dữ liệu mẫu)",
    source: "vndirect.com.vn",
    url: "https://vndirect.com.vn/mock-news-3",
    publishedAt: new Date().toISOString(),
    summary: "Tóm tắt mẫu: PVD, PVS giao dịch tích cực trong khi GAS điều chỉnh nhẹ.",
  },
  {
    title: "Ngân hàng Nhà nước giữ nguyên lãi suất điều hành (dữ liệu mẫu)",
    source: "cafef.vn",
    url: "https://cafef.vn/mock-news-4",
    publishedAt: new Date().toISOString(),
    summary: "Tóm tắt mẫu: nhóm cổ phiếu ngân hàng phản ứng tích cực sau thông tin.",
  },
  {
    title: "Thanh khoản thị trường cải thiện tuần qua (dữ liệu mẫu)",
    source: "tinnhanhchungkhoan.vn",
    url: "https://tinnhanhchungkhoan.vn/mock-news-5",
    publishedAt: new Date().toISOString(),
    summary: "Tóm tắt mẫu: giá trị giao dịch bình quân tăng so với tuần trước đó.",
  },
];

export function generateNews(): NewsItem[] {
  return NEWS_SEED.map((n, idx) => ({ id: String(idx + 1), ...n }));
}
