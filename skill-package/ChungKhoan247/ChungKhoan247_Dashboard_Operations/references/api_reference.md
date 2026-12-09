# API reference — dev1002-api-center / chungkhoa247 (tóm tắt)

Spec đầy đủ: `docs/order-api/chungkhoa247_order_format_ALL.md` trong repo
chungkhoa247-dashboard. File này chỉ tóm tắt + ghi lại gotcha thật đã gặp khi tích hợp.

Base URL: `https://dev100-api-center.nhutnm.id.vn/api/v1/chungkhoa247`
Auth: App Sign (HMAC-SHA256), KHÔNG có user login. 3 biến môi trường (tên, không giá trị):
`CHUNGKHOA247_API_BASE`, `CHUNGKHOA247_APP_ID`, `CHUNGKHOA247_APP_SECRET`.

## 8 endpoint

| Mã API | Method | Path | Dùng ở đâu |
|---|---|---|---|
| GET_MARKET_LATEST_SNAPSHOT | GET | /market/latest | `backendClient.fetchMarketLatest()` |
| GET_PORTFOLIO_HOLDINGS | GET | /portfolio/holdings | `backendClient.fetchPortfolioHoldings()` |
| GET_TOP_PICKS_LATEST | GET | /picks/latest?horizon= | `backendClient.fetchTopPicksLatest()` |
| GET_NEWS_LATEST | GET | /news/latest?limit= | `backendClient.fetchNewsLatest()` |
| POST_MARKET_HOURLY_SNAPSHOT | POST | /market/snapshot | `scripts/push_hourly_data.py` |
| POST_PORTFOLIO_PRICE_UPDATE | POST | /portfolio/price-update | `scripts/push_hourly_data.py` (chỉ mã đã có trong holdings) |
| POST_TOP_PICKS_HOURLY | POST | /picks/hourly | `scripts/push_hourly_data.py` (gọi 2 lần: short, long) |
| POST_NEWS_DIGEST | POST | /news/digest | CHƯA DÙNG (xem SKILL.md "Việc còn để mở") |

## Ký HMAC-SHA256 — canonical string

```
{METHOD}\n{REQUEST_PATH}\n{SORTED_QUERY_STRING}\n{X-Timestamp}\n{X-Nonce}\n{SHA256_HEX(raw_body)}
X-Signature = hex(HMAC_SHA256(key=app_secret, data=canonical))
```

**Gotcha thật đã gặp (401 SIG_VERIFICATION_FAILED lúc tích hợp đầu):**
`REQUEST_PATH` trong canonical string phải là **path đầy đủ của URL thật**, tức gồm cả
tiền tố `/api/v1/chungkhoa247` (ví dụ `/api/v1/chungkhoa247/market/latest`), KHÔNG phải
chỉ phần route sau base URL (`/market/latest`). `backendClient.ts` và
`push_hourly_data.py` đều đã sửa đúng (`urlparse(api_base).path + path` ở Python,
tương đương ở TS) — nếu viết thêm client ký HMAC ở nơi khác, nhớ làm giống vậy.

Headers bắt buộc: `Content-Type`, `X-App-ID`, `X-Timestamp` (unix seconds), `X-Nonce`
(uuid ngẫu nhiên, không tái dùng), `X-Signature`, `X-Platform`, `X-App-Version`.

## Field body quan trọng (snake_case, khác camelCase trong code TS/Python nội bộ)

- `market/snapshot` stocks[]: `symbol,name,sector,price,change_percent,state,volume,market_cap`.
  `state` dùng đúng 5 giá trị nội bộ: `tang|giam|dung|tran|san`.
- `portfolio/price-update`: `symbol,current_price,history[{date,price}],forecast[{date,price}]`
  — forecast phải đúng 14 phần tử, nối tiếp ngày cuối của history.
- `picks/hourly`: `horizon,generated_at,picks[{rank,symbol,score,reason}]` — đúng 50 phần tử.

## Rate limit

120 request/phút/thiết bị. Một lần chạy `push_hourly_data.py` dùng khoảng 1
(holdings GET) + N (price-update, N = số holdings backend đang có) + 2 (picks) + 1
(snapshot) request — luôn rất xa giới hạn.
