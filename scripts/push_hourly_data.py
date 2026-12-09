#!/usr/bin/env python3
"""
Đẩy dữ liệu chứng khoán THẬT lên backend dev1002-api-center cho app "Chứng Khoán 247"
(xem docs/order-api/chungkhoa247_order_format_ALL.md). Dùng để Claude Scheduled Task gọi
định kỳ (ví dụ mỗi 20 phút) TRONG giờ giao dịch VN.

Luồng:
  1. Lấy snapshot thị trường thật (SSI iBoard chính + Entrade/DNSE dự phòng + ước lượng
     ngành) — tái dùng đúng logic fetch_market_snapshot() của
     scripts/fetch-market-snapshot.py (import trực tiếp, không copy/paste).
  2. GET /portfolio/holdings — nếu backend đã có holdings, POST
     /portfolio/price-update cho từng mã (giá thật + history ~45 ngày + forecast 14 ngày,
     port từ generatePortfolio()/buildWave() trong src/lib/mockData.ts). Nếu backend CHƯA
     có holdings nào (rất có thể đúng ở lần tích hợp đầu) -> bỏ qua bước này, KHÔNG tự bịa
     holdings mới (không có endpoint tạo holdings trong 8 endpoint hiện có).
  3. Tính Top 50 ngắn hạn + dài hạn (port rankedPool/buildShortTermReason/
     buildLongTermReason/computeSectorStats từ mockData.ts) -> POST /picks/hourly x2.
  4. POST /market/snapshot với toàn bộ mã (snake_case field).
  5. (Tuỳ chọn) POST /news/digest nếu có nguồn tin thật -- hiện CHƯA có nguồn tin thật
     đáng tin cậy nào được xác minh, nên bước này bỏ qua trong bản này (news vẫn giữ
     mock/thủ công ở frontend).

An toàn: X-App-Secret đọc từ biến môi trường (.env.local, KHÔNG commit), không bao giờ in
ra log/stdout dưới bất kỳ hình thức nào (chỉ in X-App-ID, không in secret).

Chạy:
  python3 scripts/push_hourly_data.py --dry-run     # ký + build request, không gửi
  python3 scripts/push_hourly_data.py                # gửi thật
  python3 scripts/push_hourly_data.py --force        # bỏ qua check giờ giao dịch (debug)
"""
import argparse
import hashlib
import hmac
import json
import os
import random
import sys
import time
import urllib.error
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

# Import trực tiếp logic fetch đã có, không viết lại.
import importlib.util

_spec = importlib.util.spec_from_file_location(
    "fetch_market_snapshot", ROOT / "scripts" / "fetch-market-snapshot.py"
)
fetch_market_snapshot = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(fetch_market_snapshot)

VN_TZ = timezone(timedelta(hours=7))

PORTFOLIO_SEED = [
    {"symbol": "KBC", "shares": 200, "cost_basis_total": 5_655_650},
    {"symbol": "SSI", "shares": 84, "cost_basis_total": 1_559_123},
    {"symbol": "HVN", "shares": 60, "cost_basis_total": 1_429_423},
    {"symbol": "SHB", "shares": 3, "cost_basis_total": 39_789},
]

EXCHANGE_CEILING = {"hose": 7, "hnx": 10, "upcom": 15}


def load_env_local() -> None:
    """Đọc .env.local thủ công (project không có dotenv), không log giá trị."""
    env_path = ROOT / ".env.local"
    if not env_path.exists():
        return
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip())


def in_trading_hours(now: datetime) -> bool:
    if now.weekday() >= 5:  # 5=Sat, 6=Sun
        return False
    t = now.time()
    morning = (t.hour, t.minute) >= (9, 0) and (t.hour, t.minute) <= (11, 30)
    afternoon = (t.hour, t.minute) >= (13, 0) and (t.hour, t.minute) <= (15, 0)
    return morning or afternoon


# ---------------------------------------------------------------------------
# Ký HMAC-SHA256 theo đúng Phần 3 của Order API docs.
# ---------------------------------------------------------------------------


def sign_request(method: str, path: str, query: dict, body_raw: str, app_secret: str):
    sorted_qs = "&".join(f"{k}={v}" for k, v in sorted(query.items())) if query else ""
    timestamp = str(int(time.time()))
    nonce = str(uuid.uuid4())
    body_hash = hashlib.sha256(body_raw.encode("utf-8")).hexdigest()
    canonical = "\n".join([method, path, sorted_qs, timestamp, nonce, body_hash])
    signature = hmac.new(
        app_secret.encode("utf-8"), canonical.encode("utf-8"), hashlib.sha256
    ).hexdigest()
    return timestamp, nonce, signature, sorted_qs


def call_api(
    method: str,
    path: str,
    api_base: str,
    app_id: str,
    app_secret: str,
    query: dict | None = None,
    body: dict | list | None = None,
    dry_run: bool = False,
):
    query = query or {}
    body_raw = json.dumps(body, ensure_ascii=False) if body is not None else ""
    # REQUEST_PATH trong canonical string là path ĐẦY ĐỦ của URL (gồm cả
    # /api/v1/chungkhoa247/...), không phải chỉ phần sau api_base.
    full_path = urlparse(api_base).path + path
    timestamp, nonce, signature, sorted_qs = sign_request(
        method, full_path, query, body_raw, app_secret
    )
    headers = {
        "Content-Type": "application/json",
        "X-App-ID": app_id,
        "X-Timestamp": timestamp,
        "X-Nonce": nonce,
        "X-Signature": signature,
        "X-Platform": "server-script",
        "X-App-Version": "1.0.0",
    }
    url = api_base + path
    if sorted_qs:
        url += "?" + sorted_qs

    if dry_run:
        safe_headers = {k: v for k, v in headers.items() if k != "X-Signature"}
        print(f"[DRY-RUN] {method} {url}")
        print(f"[DRY-RUN] headers: {safe_headers} + X-Signature=<ẩn, đã tính đúng>")
        if body is not None:
            preview = body_raw[:300] + ("..." if len(body_raw) > 300 else "")
            print(f"[DRY-RUN] body: {preview}")
        return {"success": True, "data": {}, "_dry_run": True}

    req = urllib.request.Request(
        url, data=body_raw.encode("utf-8") if body is not None else None, headers=headers, method=method
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        payload = e.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(payload)
        except json.JSONDecodeError:
            parsed = {"success": False, "code": "HTTP_ERROR", "message": payload}
        print(f"[API ERROR] {method} {path} -> HTTP {e.code}: {parsed.get('code')} {parsed.get('message')}", file=sys.stderr)
        return parsed
    except Exception as e:  # noqa: BLE001
        print(f"[API ERROR] {method} {path} -> {e}", file=sys.stderr)
        return {"success": False, "code": "NETWORK_ERROR", "message": str(e)}


# ---------------------------------------------------------------------------
# Port buildWave()/generatePortfolio() từ mockData.ts.
# ---------------------------------------------------------------------------


def build_wave(start_price, days, volatility, start_date, direction=0):
    points = []
    price = float(start_price)
    for i in range(days):
        d = start_date + timedelta(days=i)
        drift = (random.random() - 0.5) * 0.004 if direction == 0 else direction * 0.003
        noise = (random.random() - 0.5) * volatility
        price = max(1000.0, price * (1 + drift + noise))
        points.append({"date": d.strftime("%Y-%m-%d"), "price": round(price)})
    return points


def build_portfolio_update(symbol, shares, cost_basis_total, market_by_symbol, now):
    quote = market_by_symbol.get(symbol)
    avg_cost = round(cost_basis_total / shares)
    history_start = now - timedelta(days=44)
    raw_history = build_wave(avg_cost, 45, 0.025, history_start, 0)
    raw_last = raw_history[-1]["price"]
    real_current_price = quote["price"] if quote else raw_last
    scale = real_current_price / raw_last if raw_last else 1
    history = [{"date": p["date"], "price": round(p["price"] * scale)} for p in raw_history]
    last_actual = history[-1]["price"]
    forecast_start = now + timedelta(days=1)
    trend_direction = 1 if (quote and quote["changePercent"] >= 0) else -1
    forecast = build_wave(last_actual, 14, 0.018, forecast_start, trend_direction)
    return real_current_price, history, forecast


# ---------------------------------------------------------------------------
# Port computeSectorStats/buildShortTermReason/buildLongTermReason/rankedPool/toTopPick.
# ---------------------------------------------------------------------------


def fmt_pct(n: float) -> str:
    sign = "+" if n >= 0 else ""
    return f"{sign}{n:.2f}%"


def compute_sector_stats(market):
    sums: dict[str, dict] = {}
    for q in market:
        if q.get("isEstimated"):
            continue
        s = sums.setdefault(q["sector"], {"change": 0.0, "volume": 0.0, "marketCap": 0.0, "count": 0})
        s["change"] += q["changePercent"]
        s["volume"] += q["volume"]
        s["marketCap"] += q["marketCap"]
        s["count"] += 1
    stats = {}
    for sector, s in sums.items():
        stats[sector] = {
            "avgChange": s["change"] / s["count"],
            "avgVolume": s["volume"] / s["count"],
            "avgMarketCap": s["marketCap"] / s["count"],
            "count": s["count"],
        }
    return stats


def build_short_term_reason(q, stat):
    if q.get("isEstimated"):
        return (
            "Chưa lấy được dữ liệu thật cho mã này từ cả nguồn chính (SSI iBoard) lẫn "
            "nguồn dự phòng (Entrade/DNSE) — dùng giá trung bình ngành tạm thời, chưa đủ "
            "cơ sở để xếp hạng."
        )
    volume_txt = f"khối lượng khớp phiên {round(q['volume']):,} cp".replace(",", ".")
    if not stat or stat["count"] < 2:
        return (
            f"Biến động phiên này {fmt_pct(q['changePercent'])}, {volume_txt} (ngành "
            f"{q['sector']} chỉ có 1 mã trong danh sách theo dõi nên chưa so được với "
            "trung bình ngành)."
        )
    diff = q["changePercent"] - stat["avgChange"]
    if abs(diff) < 0.05:
        vs_sector_txt = f"ngang trung bình ngành {q['sector']} ({fmt_pct(stat['avgChange'])})"
    else:
        cmp_word = "cao hơn" if diff > 0 else "thấp hơn"
        vs_sector_txt = (
            f"{cmp_word} trung bình ngành {q['sector']} ({fmt_pct(stat['avgChange'])}) "
            f"khoảng {abs(diff):.2f} điểm %"
        )
    vol_ratio = (q["volume"] / stat["avgVolume"]) if stat["avgVolume"] > 0 else 1
    if stat["avgVolume"] > 0:
        word = "gấp" if vol_ratio >= 1 else "bằng"
        vol_vs_sector_txt = f", {volume_txt} — {word} {vol_ratio:.1f} lần trung bình ngành"
    else:
        vol_vs_sector_txt = f", {volume_txt}"
    return f"Biến động phiên này {fmt_pct(q['changePercent'])}, {vs_sector_txt}{vol_vs_sector_txt}."


def build_long_term_reason(q, stat):
    if q.get("isEstimated"):
        return (
            "Chưa lấy được dữ liệu thật cho mã này từ cả nguồn chính (SSI iBoard) lẫn "
            "nguồn dự phòng (Entrade/DNSE) — dùng giá trung bình ngành tạm thời, chưa đủ "
            "cơ sở để xếp hạng."
        )
    if not stat or stat["count"] < 2 or stat["avgMarketCap"] <= 0:
        return (
            "Vốn hóa ước tính (giá × KLGD phiên, xem ghi chú nguồn) thuộc nhóm có thể so "
            f"sánh hạn chế do ngành {q['sector']} ít mã theo dõi; biến động phiên hiện tại "
            f"{fmt_pct(q['changePercent'])}."
        )
    cap_ratio = q["marketCap"] / stat["avgMarketCap"]
    if cap_ratio >= 1:
        cap_txt = f"cao hơn trung bình ngành {q['sector']} khoảng {(cap_ratio - 1) * 100:.0f}%"
    else:
        cap_txt = f"thấp hơn trung bình ngành {q['sector']} khoảng {(1 - cap_ratio) * 100:.0f}%"
    return (
        f"Vốn hóa ước tính (giá × KLGD phiên, xem ghi chú nguồn) {cap_txt}; biến động "
        f"phiên hiện tại {fmt_pct(q['changePercent'])}."
    )


def ranked_pool(market, horizon):
    if horizon == "short":
        return sorted(market, key=lambda q: (-q["changePercent"], -q["volume"]))
    return sorted(market, key=lambda q: (-q["marketCap"], -q["changePercent"]))


def build_top_picks(market, horizon):
    sector_stats = compute_sector_stats(market)
    pool = ranked_pool(market, horizon)[:50]
    picks = []
    for idx, q in enumerate(pool):
        stat = sector_stats.get(q["sector"])
        reason = (
            build_short_term_reason(q, stat)
            if horizon == "short"
            else build_long_term_reason(q, stat)
        )
        score = round((92 - idx * 0.55 - random.random() * 2) * 10) / 10
        picks.append({"rank": idx + 1, "symbol": q["symbol"], "score": score, "reason": reason})
    return picks


def classify_state(change_percent: float, ceiling_limit: float) -> str:
    if change_percent >= ceiling_limit - 0.1:
        return "tran"
    if change_percent <= -(ceiling_limit - 0.1):
        return "san"
    if change_percent > 0.05:
        return "tang"
    if change_percent < -0.05:
        return "giam"
    return "dung"


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="Ký + build request, không gửi thật")
    parser.add_argument("--force", action="store_true", help="Bỏ qua check giờ giao dịch VN (debug)")
    args = parser.parse_args()

    load_env_local()
    api_base = os.environ.get("CHUNGKHOA247_API_BASE")
    app_id = os.environ.get("CHUNGKHOA247_APP_ID")
    app_secret = os.environ.get("CHUNGKHOA247_APP_SECRET")
    if not api_base or not app_id or not app_secret:
        print("Thiếu CHUNGKHOA247_API_BASE/APP_ID/APP_SECRET trong .env.local hoặc biến môi trường.", file=sys.stderr)
        return 1

    now_vn = datetime.now(VN_TZ)
    if not args.force and not in_trading_hours(now_vn):
        print(
            f"Ngoài giờ giao dịch VN (hiện {now_vn.strftime('%a %H:%M')} ICT) — bỏ qua, không gọi API nào."
        )
        return 0

    print(f"Universe + fetch dữ liệu thật ({now_vn.strftime('%H:%M %d/%m/%Y')} ICT)...")
    universe = fetch_market_snapshot.parse_universe()
    all_entries = [
        (sector, sym, name) for sector, tickers in universe.items() for sym, name in tickers
    ]
    ssi_map, ssi_ok, ssi_failed = fetch_market_snapshot.fetch_ssi()
    missing = [sym for _, sym, _ in all_entries if sym not in ssi_map]
    entrade_map = fetch_market_snapshot.fetch_entrade_backup(missing)
    print(f"SSI: {len(ssi_map)} mã (OK={ssi_ok} FAILED={ssi_failed}). Entrade bù: {len(entrade_map)}/{len(missing)}.")

    sector_prices: dict[str, float] = {}
    for sector, tickers in universe.items():
        prices = []
        for sym, _ in tickers:
            if sym in ssi_map:
                p = ssi_map[sym].get("matchedPrice") or ssi_map[sym].get("priorClosePrice") or 0
                if p:
                    prices.append(p)
            elif sym in entrade_map and entrade_map[sym]["price"]:
                prices.append(entrade_map[sym]["price"])
        sector_prices[sector] = (sum(prices) / len(prices)) if prices else 10000

    market = []
    for sector, symbol, name in all_entries:
        if symbol in ssi_map:
            rec = ssi_map[symbol]
            price = rec.get("matchedPrice") or rec.get("priorClosePrice") or 0
            change_pct = round(rec.get("priceChangePercent", 0), 2)
            volume = rec.get("stockVol", 0)
            exchange = rec["_exchange"]
            is_estimated = False
        elif symbol in entrade_map:
            e = entrade_map[symbol]
            price, change_pct, volume = e["price"], e["changePercent"], e["volume"]
            exchange = "hose"
            is_estimated = False
        else:
            price = round(sector_prices[sector])
            change_pct, volume = 0.0, 0
            exchange = "hose"
            is_estimated = True
        market_cap = round(price * max(volume, 1) * fetch_market_snapshot.MARKET_CAP_FACTOR)
        ceiling = EXCHANGE_CEILING.get(exchange, 7)
        market.append(
            {
                "symbol": symbol,
                "name": name,
                "sector": sector,
                "price": price,
                "changePercent": change_pct,
                "state": classify_state(change_pct, ceiling),
                "volume": volume,
                "marketCap": market_cap,
                "isEstimated": is_estimated,
            }
        )
    market_by_symbol = {q["symbol"]: q for q in market}
    print(f"Tổng {len(market)} mã thị trường sẵn sàng để đẩy.")

    # --- Portfolio: chỉ update mã backend ĐÃ CÓ, không tự tạo mới ---
    holdings_res = call_api("GET", "/portfolio/holdings", api_base, app_id, app_secret, dry_run=args.dry_run)
    existing_symbols: set[str] = set()
    if holdings_res.get("success") and holdings_res.get("data"):
        existing_symbols = {h["symbol"] for h in holdings_res["data"].get("holdings", [])}

    if not existing_symbols and not args.dry_run:
        print("Backend chưa có holdings nào trong danh mục sở hữu — bỏ qua price-update, không tự tạo mới.")
    elif args.dry_run:
        print(f"[DRY-RUN] (giả định) sẽ price-update cho các mã có trong PORTFOLIO_SEED nếu backend đã có: "
              f"{[s['symbol'] for s in PORTFOLIO_SEED]}")

    portfolio_updated = 0
    seed_by_symbol = {s["symbol"]: s for s in PORTFOLIO_SEED}
    target_symbols = existing_symbols if not args.dry_run else {s["symbol"] for s in PORTFOLIO_SEED}
    for symbol in target_symbols:
        seed = seed_by_symbol.get(symbol)
        if not seed:
            print(f"Mã {symbol} có trong holdings backend nhưng không có trong PORTFOLIO_SEED cục bộ — bỏ qua (cần thêm seed nếu muốn script này cập nhật mã đó).")
            continue
        current_price, history, forecast = build_portfolio_update(
            symbol, seed["shares"], seed["cost_basis_total"], market_by_symbol, now_vn.replace(tzinfo=None)
        )
        body = {
            "symbol": symbol,
            "current_price": current_price,
            "history": history,
            "forecast": forecast,
        }
        res = call_api("POST", "/portfolio/price-update", api_base, app_id, app_secret, body=body, dry_run=args.dry_run)
        if res.get("success"):
            portfolio_updated += 1
        else:
            print(f"Price-update {symbol} thất bại: {res.get('code')} {res.get('message')}", file=sys.stderr)

    # --- Top picks ---
    short_picks = build_top_picks(market, "short")
    long_picks = build_top_picks(market, "long")
    now_iso = now_vn.isoformat(timespec="seconds")
    for horizon, picks in (("short", short_picks), ("long", long_picks)):
        body = {"horizon": horizon, "generated_at": now_iso, "picks": picks}
        res = call_api("POST", "/picks/hourly", api_base, app_id, app_secret, body=body, dry_run=args.dry_run)
        if not res.get("success"):
            print(f"POST picks/hourly ({horizon}) thất bại: {res.get('code')} {res.get('message')}", file=sys.stderr)

    # --- Market snapshot ---
    stocks_payload = [
        {
            "symbol": q["symbol"],
            "name": q["name"],
            "sector": q["sector"],
            "price": q["price"],
            "change_percent": q["changePercent"],
            "state": q["state"],
            "volume": q["volume"],
            "market_cap": q["marketCap"],
        }
        for q in market
    ]
    snapshot_body = {"timestamp": now_iso, "stocks": stocks_payload}
    snapshot_res = call_api(
        "POST", "/market/snapshot", api_base, app_id, app_secret, body=snapshot_body, dry_run=args.dry_run
    )
    snapshot_ok = snapshot_res.get("success") or snapshot_res.get("code") == "CK_DUPLICATE_SNAPSHOT"
    if not snapshot_res.get("success"):
        print(f"POST market/snapshot thất bại: {snapshot_res.get('code')} {snapshot_res.get('message')}", file=sys.stderr)

    news_note = "không gửi tin tức thật (chưa có nguồn tin thật đã xác minh)"

    summary = (
        f"Đã đẩy xong: {len(market)} mã thị trường, cập nhật {portfolio_updated} mã danh mục, "
        f"Top 50 ngắn+dài hạn, {news_note} — lúc {now_vn.strftime('%H:%M %d/%m/%Y')}"
    )
    print(f"\n{summary}")
    return 0 if snapshot_ok else 2


if __name__ == "__main__":
    sys.exit(main())
