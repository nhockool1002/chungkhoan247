#!/usr/bin/env python3
"""
Fetch dữ liệu chứng khoán VN cho Chứng Khoán 247 — giải pháp TẠM THỜI trong lúc chờ
backend dev1002-api-center xong API (xem docs/order-api/). Không dùng key/đăng nhập.

Nguồn chính:  SSI iBoard public API — trả theo lô cả sàn (hose/hnx/upcom) trong 1 request.
Nguồn dự phòng: Entrade/DNSE public chart-api — chỉ lấy được từng mã 1 lần (không có
                endpoint theo lô), dùng khi:
                  (a) nguồn chính lỗi/timeout cho cả 1 sàn, hoặc
                  (b) nguồn chính chạy được nhưng thiếu riêng vài mã.
Nếu cả 2 nguồn đều không có dữ liệu cho 1 mã -> dùng giá trung bình ngành (thật, tính từ
các mã đã lấy được trong cùng ngành) làm placeholder, đánh dấu isEstimated=true.

Đã thử nhưng KHÔNG dùng được (để khỏi mất công thử lại):
  - VNDirect finfo-api (finfo-api.vndirect.com.vn): domain resolve ra IP private trong
    môi trường chạy script này, connect timeout -> có thể do mạng/sandbox chặn, không
    phải do API sai.
  - TCBS apipubaws.tcbs.com.vn: bị chặn bởi Cloudflare bot-challenge (JS challenge) -
    không cố bypass (chủ trương không vượt bot-detection).
  - CafeF (s.cafef.vn/Ajax/..., cafef.vn/du-lieu/Ajax/...): endpoint đoán theo tên cũ,
    trả 301/302 redirect sang trang lỗi — cần reverse-engineer thêm, ngoài phạm vi.
  - 24hmoney (api-finance-t19.24hmoney.vn): 404, endpoint đoán sai.
  - VietCap (trading.vietcap.com.vn): 400 bad request, cần tham số khác chưa rõ.
  - DNSE market-watch board (services.entrade.com.vn/dnse-market-watch/...): 404, route
    không đúng (route OHLC chart-api ở trên thì dùng được).

Output: src/data/market-snapshot.json (field "stocks" giữ nguyên format cũ — UI không
cần sửa gì nếu chạy lại script này).

Chạy: python3 scripts/fetch-market-snapshot.py
"""
import json
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MOCK_DATA_TS = ROOT / "src/lib/mockData.ts"
OUTPUT = ROOT / "src/data/market-snapshot.json"

SSI_EXCHANGES = ["hose", "hnx", "upcom"]
MARKET_CAP_FACTOR = 150  # ước lượng thô: giá * KLGD phiên * hệ số (không nguồn nào trả số CP lưu hành)
VN_TZ = timezone(timedelta(hours=7))
HEADERS = {"User-Agent": "Mozilla/5.0 (compatible; ChungKhoan247-fetch/1.0)"}


def parse_universe() -> dict[str, list[tuple[str, str]]]:
    """Đọc danh sách 186 mã/20 ngành trực tiếp từ SECTOR_UNIVERSE trong mockData.ts,
    để script này và code frontend luôn dùng đúng 1 danh sách, không lặp lại thủ công."""
    src = MOCK_DATA_TS.read_text(encoding="utf-8")
    start = src.index("export const SECTOR_UNIVERSE")
    end = src.index("\n};", start) + 3
    block = src[start:end]
    sector_re = re.compile(r'"([^"]+)":\s*\[(.*?)\n  \],', re.S)
    ticker_re = re.compile(r'\["([A-Z0-9]+)",\s*"([^"]+)"\]')
    sectors: dict[str, list[tuple[str, str]]] = {}
    for m in sector_re.finditer(block):
        sectors[m.group(1)] = ticker_re.findall(m.group(2))
    return sectors


def http_get_json(url: str, timeout: int = 12) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        if resp.status != 200:
            raise RuntimeError(f"HTTP {resp.status}")
        return json.loads(resp.read().decode("utf-8"))


def fetch_ssi() -> tuple[dict, list[str], list[str]]:
    combined: dict = {}
    ok, failed = [], []
    for exch in SSI_EXCHANGES:
        url = f"https://iboard-query.ssi.com.vn/stock/exchange/{exch}"
        try:
            d = http_get_json(url)
            if d.get("code") != "SUCCESS":
                raise RuntimeError(f"code={d.get('code')}")
            for rec in d["data"]:
                combined[rec["stockSymbol"]] = {**rec, "_exchange": exch}
            ok.append(exch)
        except Exception as e:  # noqa: BLE001 - muốn bắt mọi lỗi mạng/parse để fallback
            print(f"[SSI] {exch} FAILED: {e}", file=sys.stderr)
            failed.append(exch)
    return combined, ok, failed


def fetch_entrade_one(symbol: str) -> dict:
    """Giá đóng cửa gần nhất + phiên trước (để tính %) từ Entrade/DNSE daily OHLC."""
    now = int(time.time())
    frm = now - 10 * 86400
    url = (
        "https://services.entrade.com.vn/chart-api/v2/ohlcs/stock"
        f"?symbol={symbol}&resolution=1D&from={frm}&to={now}"
    )
    d = http_get_json(url, timeout=8)
    closes = d.get("c") or []
    vols = d.get("v") or []
    if len(closes) < 1:
        raise RuntimeError("no data")
    last_close = closes[-1] * 1000  # Entrade trả đơn vị nghìn đồng, quy đổi ra VNĐ
    prev_close = (closes[-2] * 1000) if len(closes) >= 2 else last_close
    change_pct = 0.0 if prev_close == 0 else (last_close - prev_close) / prev_close * 100
    volume = vols[-1] if vols else 0
    return {
        "price": round(last_close),
        "changePercent": round(change_pct, 2),
        "volume": int(volume),
    }


def fetch_entrade_backup(symbols: list[str], max_workers: int = 8) -> dict:
    results: dict = {}
    if not symbols:
        return results
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = {pool.submit(fetch_entrade_one, sym): sym for sym in symbols}
        for fut in as_completed(futures):
            sym = futures[fut]
            try:
                results[sym] = fut.result()
            except Exception as e:  # noqa: BLE001
                print(f"[Entrade] {sym} FAILED: {e}", file=sys.stderr)
    return results


def main() -> None:
    universe = parse_universe()
    all_entries = [
        (sector, sym, name) for sector, tickers in universe.items() for sym, name in tickers
    ]
    print(f"Universe: {len(all_entries)} mã / {len(universe)} ngành")

    ssi_map, ssi_ok, ssi_failed = fetch_ssi()
    print(f"SSI iBoard: OK={ssi_ok} FAILED={ssi_failed} (tổng {len(ssi_map)} mã nhận được)")

    missing_from_ssi = [sym for _, sym, _ in all_entries if sym not in ssi_map]
    if missing_from_ssi:
        print(f"Thiếu từ SSI: {len(missing_from_ssi)} mã -> thử bù bằng Entrade/DNSE: {missing_from_ssi}")
    entrade_map = fetch_entrade_backup(missing_from_ssi)
    print(f"Entrade/DNSE bù được: {len(entrade_map)}/{len(missing_from_ssi)} mã")

    # Trung bình ngành THẬT (từ các mã đã lấy được, nguồn nào cũng được) để làm giá
    # placeholder cho mã không nguồn nào trả dữ liệu.
    sector_prices: dict[str, float] = {}
    for sector, tickers in universe.items():
        prices = []
        for sym, _ in tickers:
            if sym in ssi_map:
                rec = ssi_map[sym]
                p = rec.get("matchedPrice") or rec.get("priorClosePrice") or 0
                if p:
                    prices.append(p)
            elif sym in entrade_map and entrade_map[sym]["price"]:
                prices.append(entrade_map[sym]["price"])
        sector_prices[sector] = (sum(prices) / len(prices)) if prices else 10000

    stocks = []
    source_counts = {"ssi_iboard": 0, "entrade_dnse": 0, "estimated": 0}
    for sector, symbol, name in all_entries:
        if symbol in ssi_map:
            rec = ssi_map[symbol]
            price = rec.get("matchedPrice") or rec.get("priorClosePrice") or 0
            change_pct = rec.get("priceChangePercent", 0)
            volume = rec.get("stockVol", 0)
            market_cap = round(price * max(volume, 1) * MARKET_CAP_FACTOR)
            stocks.append(
                {
                    "symbol": symbol,
                    "name": name,
                    "sector": sector,
                    "price": price,
                    "changePercent": round(change_pct, 2),
                    "volume": volume,
                    "marketCap": market_cap,
                    "exchange": rec["_exchange"],
                    "source": "ssi_iboard",
                    "isEstimated": False,
                }
            )
            source_counts["ssi_iboard"] += 1
        elif symbol in entrade_map:
            e = entrade_map[symbol]
            market_cap = round(e["price"] * max(e["volume"], 1) * MARKET_CAP_FACTOR)
            stocks.append(
                {
                    "symbol": symbol,
                    "name": name,
                    "sector": sector,
                    "price": e["price"],
                    "changePercent": e["changePercent"],
                    "volume": e["volume"],
                    "marketCap": market_cap,
                    "exchange": None,
                    "source": "entrade_dnse",
                    "isEstimated": False,
                }
            )
            source_counts["entrade_dnse"] += 1
        else:
            fallback_price = round(sector_prices[sector])
            stocks.append(
                {
                    "symbol": symbol,
                    "name": name,
                    "sector": sector,
                    "price": fallback_price,
                    "changePercent": 0,
                    "volume": 0,
                    "marketCap": 0,
                    "exchange": None,
                    "source": "estimated",
                    "isEstimated": True,
                }
            )
            source_counts["estimated"] += 1

    if source_counts["entrade_dnse"] == 0 and source_counts["estimated"] == 0:
        source_summary = "SSI iBoard public API (không cần dùng nguồn dự phòng lần fetch này)"
    else:
        parts = [f"SSI iBoard (chính, {source_counts['ssi_iboard']} mã)"]
        if source_counts["entrade_dnse"]:
            parts.append(f"Entrade/DNSE (dự phòng, {source_counts['entrade_dnse']} mã)")
        if source_counts["estimated"]:
            parts.append(f"ước lượng theo trung bình ngành ({source_counts['estimated']} mã)")
        source_summary = " + ".join(parts)

    now_iso = datetime.now(VN_TZ).isoformat(timespec="seconds")
    out = {
        "source": source_summary,
        "primarySource": "SSI iBoard public API (iboard-query.ssi.com.vn/stock/exchange/{hose,hnx,upcom})",
        "backupSource": (
            "Entrade/DNSE public chart-api "
            "(services.entrade.com.vn/chart-api/v2/ohlcs/stock) — chỉ lấy được từng mã "
            "1 lần, dùng khi SSI lỗi/timeout hoặc thiếu riêng vài mã"
        ),
        "sourcesTriedNotUsed": [
            "VNDirect finfo-api: domain resolve ra IP private trong môi trường chạy script, connect timeout",
            "TCBS apipubaws: chặn bởi Cloudflare bot-challenge, không cố bypass",
            "CafeF (s.cafef.vn, cafef.vn Ajax): endpoint đoán sai, redirect sang trang lỗi",
            "24hmoney api-finance-t19: 404, endpoint đoán sai",
            "VietCap trading.vietcap.com.vn: 400 bad request, cần tham số khác",
            "DNSE market-watch board endpoint: 404, route không đúng",
        ],
        "sourceCounts": source_counts,
        "ssiExchangesOk": ssi_ok,
        "ssiExchangesFailed": ssi_failed,
        "fetchedAt": now_iso,
        "note": (
            "marketCap là ước lượng thô = giá * khối lượng khớp phiên * hệ số 150 "
            "(không nguồn nào trả số CP lưu hành). Mã có source=estimated không lấy "
            "được từ SSI lẫn Entrade/DNSE, dùng giá trung bình ngành (thật, tính từ các "
            "mã đã lấy được) làm placeholder, changePercent=0, volume=0, "
            "isEstimated=true."
        ),
        "stocks": stocks,
    }

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nWritten {len(stocks)} stocks -> {OUTPUT}")
    print(f"Source counts: {source_counts}")


if __name__ == "__main__":
    main()
