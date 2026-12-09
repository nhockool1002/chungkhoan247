# Chứng Khoán 247 — Dashboard theo dõi thị trường VN

Dashboard cá nhân hiển thị dữ liệu chứng khoán Việt Nam, cập nhật theo giờ trong phiên
giao dịch. Trong lúc chờ backend thật (`dev1002-api-center`, app `chungkhoa247`) làm
xong API, bản này đang chạy tạm bằng **dữ liệu thật lấy 1 lần** từ nguồn công khai SSI
iBoard (xem mục 3) — không phải nối API backend thật, và không tự làm mới.

> ⚠️ Toàn bộ nội dung "nhận định", "top 50 nên đầu tư", đường dự đoán giá... đều **chỉ
> mang tính tham khảo**, không phải lời khuyên đầu tư tài chính. Ứng dụng phải luôn hiển
> thị disclaimer này cho người dùng cuối, kể cả khi dùng dữ liệu thật.

## 1. Tổng quan luồng dữ liệu

```
[Claude Scheduled Task — chạy mỗi giờ trong phiên, do máy người dùng chạy]
        │  tổng hợp + nhận định dữ liệu chứng khoán VN
        ▼
[Backend dev1002-api-center — app chungkhoa247]   (xem docs/order-api/)
        │  lưu snapshot, không ghi đè — giữ lịch sử
        ▼
[Frontend Next.js — repo này]  gọi API GET, hiển thị + tự bắn Web Push khi có data mới
```

Lịch chạy **không hoạt động ngoài giờ giao dịch** của chứng khoán Việt Nam (đóng cửa
cuối tuần, nghỉ lễ, giữa trưa ngoài khung khớp lệnh). Việc chạy đúng giờ phụ thuộc máy
chạy Claude Scheduled Task đang mở — đây là lựa chọn có chủ đích (dữ liệu cần Claude tổng
hợp/nhận định, không phải job thuần cơ học), không phải cron 24/7 trên backend.

## 2. Các section trên trang

### 2.1 Bản đồ nhiệt thị trường (Heatmap)
- Phủ **toàn bộ mã chứng khoán VN** (không chỉ VN30) — hiện có 186 mã đại diện trên 20
  ngành, giá/KL lấy thật từ cả 3 sàn HOSE/HNX/UPCOM (xem mục 3). Container cao cố định,
  cuộn được bên trong.
- Kích thước mỗi ô theo **vốn hóa thị trường**.
- Màu nền theo trạng thái giá, theo đúng quy ước màu bảng điện chứng khoán VN:
  - 🟩 Xanh lá — Tăng
  - 🟥 Đỏ — Giảm
  - 🟪 Tím — Trần (kịch trần biên độ)
  - 🟦 Xanh dương — Sàn (kịch sàn biên độ) — *bổ sung cho đủ 5 trạng thái chuẩn, ngoài
    4 trạng thái yêu cầu ban đầu (tăng/giảm/trần/đứng giá)*
  - 🟨 Vàng — Đứng giá (tham chiếu)
  - Mỗi ô có thêm icon mũi tên + số liệu % dạng chữ, không chỉ dựa vào màu (để không
    loại trừ người dùng khó phân biệt màu sắc).
- Hover (hoặc focus bằng bàn phím) vào 1 mã hiện thông tin chi tiết của mã đó trong
  khung giờ gần nhất: giá, % thay đổi, khối lượng, thời điểm cập nhật.
- Filter nhanh theo ngành (Ngân hàng, Dầu khí & Nhiên liệu, Chứng khoán, Bất động sản,
  Bán lẻ, ...) + nút "Tất cả".

### 2.2 Danh mục sở hữu
- Danh sách mã đang nắm giữ: số lượng, giá vốn, giá hiện tại, giá trị thị trường, lãi/lỗ
  tạm tính.
- Thêm mã mới vào danh mục là thao tác **thủ công qua backend** (dev team), không có
  form tự thêm trên frontend ở giai đoạn này.
- Mỗi mã có biểu đồ sóng giá liên tục theo ngày:
  - Đường **xanh lá liền nét** — giá thực tế (lịch sử).
  - Đường **vàng đứt nét** — giá dự đoán 2 tuần tiếp theo.
  - Luôn kèm disclaimer: dự đoán chỉ tham khảo, không đảm bảo chính xác.

### 2.3 Nhận định — Top 50 cổ phiếu
- 2 danh sách: Top 50 nên đầu tư **ngắn hạn** và Top 50 **dài hạn**.
- Mỗi dòng: hạng, mã, ngành, điểm số, lý do ngắn gọn.
- Tổng hợp lại và có thể thay đổi **mỗi giờ** cùng nhịp với job Scheduled Task.
- Luôn kèm disclaimer không phải lời khuyên đầu tư.

### 2.4 Tin tức chứng khoán
- Trích dẫn nhanh các tin tức liên quan (tiêu đề, nguồn, tóm tắt, thời gian), kèm link
  gốc mở tab mới.

## 3. Nguồn dữ liệu thật đang dùng tạm (trong lúc chờ backend)

Script fetch: [`scripts/fetch-market-snapshot.py`](scripts/fetch-market-snapshot.py) —
chạy `python3 scripts/fetch-market-snapshot.py` để lấy lại dữ liệu mới nhất (ghi đè
`src/data/market-snapshot.json`). Có cơ chế **nguồn chính + dự phòng**:

- **Nguồn chính:** SSI iBoard public API —
  `iboard-query.ssi.com.vn/stock/exchange/{hose,hnx,upcom}`, không cần API key/đăng
  nhập, trả về toàn bộ mã mỗi sàn trong 1 request (lấy theo lô, nhanh).
- **Nguồn dự phòng:** Entrade/DNSE public chart-api —
  `services.entrade.com.vn/chart-api/v2/ohlcs/stock` (giá đóng cửa + khối lượng theo
  ngày). Không hỗ trợ lấy theo lô (chỉ từng mã 1 lần), nên script chỉ dùng nguồn này khi:
  (a) SSI lỗi/timeout cho cả 1 sàn, hoặc (b) SSI chạy được nhưng thiếu riêng vài mã.
- **Đã thử nhưng KHÔNG dùng được** (script có ghi chú lại, khỏi mất công thử lại):
  VNDirect finfo-api (domain resolve ra IP private trong môi trường chạy, timeout),
  TCBS apipubaws (chặn bởi Cloudflare bot-challenge — không cố bypass), CafeF
  (`s.cafef.vn`/`cafef.vn` Ajax — endpoint đoán sai, redirect lỗi), 24hmoney
  (`api-finance-t19` — 404), VietCap (`trading.vietcap.com.vn` — 400 bad request), DNSE
  market-watch board endpoint (404, route không đúng).
- **Lần fetch gần nhất:** 185/186 mã từ SSI iBoard (chính); mã **DAG** (Nhựa & Bao bì)
  không có ở cả 2 nguồn → dùng giá trung bình ngành làm placeholder, đánh dấu
  `isEstimated: true`, `source: "estimated"` trong `market-snapshot.json` (mỗi mã trong
  file đều có field `source`: `ssi_iboard` / `entrade_dnse` / `estimated`, để biết chính
  xác nguồn nào đã trả dữ liệu cho lần fetch đó — xem metadata `sourceCounts` ở đầu file).
- **Vốn hóa thị trường là ước lượng thô** = giá × khối lượng khớp phiên × hệ số 150
  (không nguồn nào trả số cổ phiếu lưu hành) — chỉ dùng để tính kích thước ô Heatmap và
  xếp hạng Top 50 dài hạn, không phải vốn hóa chính xác.
- **Dữ liệu lấy 1 lần, không tự làm mới** — tải lại trang vẫn ra cùng số liệu cho tới khi
  chạy lại script fetch (xem `src/lib/mockData.ts`, hàm `generateMarketSnapshot()` đọc từ
  `src/data/market-snapshot.json`).
- **Danh mục sở hữu:** `currentPrice` của 4 mã KBC/SSI/HVN/SHB lấy giá thật ở trên; đường
  sóng giá lịch sử 45 ngày + dự đoán 14 ngày **vẫn là mock** (neo đúng điểm cuối = giá
  thật, hình dạng đường vẽ là giả lập).
- **Top 50 ngắn hạn/dài hạn:** xếp hạng theo % thay đổi / vốn hóa ước lượng **thật**, và
  lý do (`reason`) mỗi mã nay được viết dựa trên số liệu thật của chính mã đó so với
  trung bình ngành (cũng tính từ snapshot thật) — không còn câu mẫu random.
- **Tin tức chứng khoán:** vẫn là mock (`src/lib/mockData.ts`, `NEWS_SEED`) — chưa fetch
  tin thật.

## 4. Nối API backend thật (dev1002-api-center)

Backend 8 endpoint (xem `docs/order-api/chungkhoa247_order_format_ALL.md`) đã ACTIVE.
Frontend thử gọi backend thật trước; nếu backend lỗi/trống (ví dụ trước khi
`scripts/push_hourly_data.py` chạy lần đầu) thì tự rơi về luồng dự phòng cục bộ ở mục 3,
không bao giờ trắng trang.

### 4.1 Biến môi trường

3 biến, đọc ở server (không tiền tố `NEXT_PUBLIC_` — đây là secret, không được lộ ra
client):

| Biến | Dùng cho |
|---|---|
| `CHUNGKHOA247_API_BASE` | Base URL backend, ví dụ `https://.../api/v1/chungkhoa247` |
| `CHUNGKHOA247_APP_ID` | `X-App-ID` khi ký request |
| `CHUNGKHOA247_APP_SECRET` | Khoá ký HMAC-SHA256 (`X-Signature`) — **tuyệt đối không commit** |

Dev local: copy `.env.local.example` → `.env.local`, điền giá trị thật (file này đã nằm
trong `.gitignore`). Deploy (Vercel): set cả 3 biến trong project settings, áp dụng cho cả
3 environment Production/Preview/Development — không set `NEXT_PUBLIC_*`.

### 4.2 Code

- [`src/lib/backendClient.ts`](src/lib/backendClient.ts) — ký HMAC-SHA256 đúng theo Phần 3
  của Order API docs (canonical string 6 dòng: method, **full path** gồm cả
  `/api/v1/chungkhoa247/...`, sorted query, timestamp, nonce, SHA256-hex của raw body),
  4 hàm GET (market/latest, portfolio/holdings, picks/latest, news/latest). Lỗi mạng/HTTP
  khác 2xx/`success:false` → trả `null` để trang fallback êm, không throw.
- [`src/app/page.tsx`](src/app/page.tsx) — `loadFromBackend()` thử GET cả 4 endpoint song
  song; nếu `market.stocks` trống/lỗi → `loadFromLocalFallback()` (nguyên luồng mục 3).
  Banner đầu trang đổi màu/chữ theo đúng nguồn đang dùng (`DỮ LIỆU THẬT · API backend` vs
  `DỮ LIỆU DỰ PHÒNG (CỤC BỘ)`).
- `GET_TOP_PICKS_LATEST` chỉ trả `{rank,symbol,score,reason}` (không có name/sector) —
  `enrichBackendPicks()` trong `backendClient.ts` join lại 2 field đó từ `market` (theo
  symbol) trước khi đưa vào UI. Mục "Cổ phiếu giá thấp đáng cân nhắc" dùng
  `filterLowPricePicksFrom()` (lọc lại trong chính 50 mã đã có, theo giá tra từ `market`)
  khi nguồn là backend, thay vì tính lại từ đầu như `generateLowPricePicks()` (chỉ dùng
  cho luồng mock/local).

### 4.3 Script đẩy dữ liệu (chạy định kỳ)

[`scripts/push_hourly_data.py`](scripts/push_hourly_data.py) — gọi 4 request lên backend
thật mỗi lần chạy:

1. Lấy snapshot thị trường thật (tái dùng `fetch-market-snapshot.py`, SSI iBoard + Entrade/
   DNSE + ước lượng ngành — xem mục 3).
2. `GET /portfolio/holdings` — nếu backend **đã có** mã nào, POST
   `/portfolio/price-update` cho đúng mã đó (giá thật + history 45 ngày/forecast 14 ngày,
   port từ `generatePortfolio()`); nếu backend **chưa có holdings** (đúng ở lần tích hợp
   đầu — không có endpoint tạo holdings trong 8 endpoint này) → bỏ qua, không tự bịa.
3. `POST /picks/hourly` x2 (ngắn hạn + dài hạn, đúng 50 mã/lần, port từ
   `generateTopPicks()`).
4. `POST /market/snapshot` — toàn bộ mã, field `state` dùng đúng 5 giá trị
   `tang|giam|dung|tran|san`.
5. `POST /news/digest` — **chưa làm**: chưa tìm được nguồn tin chứng khoán VN thật, công
   khai, không cần bypass bot-detection trong thời gian hợp lý; tin tức vẫn mock ở frontend
   cho tới khi có nguồn đáng tin cậy.

Script tự chặn ngoài giờ giao dịch VN (ICT, Thứ 2–6, 09:00–11:30 & 13:00–15:00) — ngoài
giờ thì log 1 dòng rồi exit, không gọi API nào.

```bash
python3 scripts/push_hourly_data.py --dry-run   # ký + build request, in ra (ẩn secret), không gửi
python3 scripts/push_hourly_data.py             # gửi thật (chỉ chạy trong giờ giao dịch)
python3 scripts/push_hourly_data.py --force     # bỏ qua check giờ (debug ngoài giờ)
```

Khi chạy thật thành công, script in 1 dòng tổng kết (ví dụ: `Đã đẩy xong: 186 mã thị
trường, cập nhật 4 mã danh mục, Top 50 ngắn+dài hạn, ... — lúc HH:MM`) — dòng này dùng làm
nội dung đẩy thông báo (push notification) cho Claude Scheduled Task.

## 5. Trạng thái hiện tại

- [x] Heatmap + Danh mục sở hữu (giá hiện tại) + Top 50 (xếp hạng & lý do): dữ liệu thật
      lấy 1 lần từ SSI iBoard, giờ có thể lấy qua API backend thật nếu đã có dữ liệu
- [x] Frontend Next.js (App Router, TypeScript, Tailwind, Recharts, lucide-react icons)
- [x] Kiểm tra responsive/accessibility cơ bản: contrast đủ, `cursor-pointer`, focus
      state rõ, không dùng emoji làm icon chức năng (dùng SVG từ `lucide-react`), màu
      không phải tín hiệu duy nhất.
- [x] Nối API backend thật (mục 4) — có fallback cục bộ khi backend trống/lỗi
- [x] "Cổ phiếu giá thấp đáng cân nhắc (dưới 40.000đ/cp)" trong cả Top 50 ngắn/dài hạn
- [x] "Giả lập mua / bán cổ phiếu" — mô phỏng client-side (localStorage), không dùng tiền
      thật, không đặt lệnh lên sàn nào
- [ ] Portfolio history/forecast, tin tức: vẫn mock (xem mục 3) — `POST_NEWS_DIGEST` chưa
      có nguồn tin thật khả dụng
- [ ] Claude Scheduled Task chạy định kỳ thật (script đã sẵn ở mục 4.3, cần tạo lịch)
- [ ] Web Push (Service Worker) báo khi có snapshot mới

## 6. Chạy thử

```bash
npm install
npm run dev
```

Mở `http://localhost:3000` (hoặc cổng khác nếu đã dùng port 3000, xem `.claude/launch.json`
ở thư mục cha). Nếu đã set đủ 3 biến môi trường (mục 4.1) và backend có dữ liệu, trang đọc
từ API backend thật; nếu không, tự fallback về dữ liệu cục bộ (mục 3) — phần nhận
định/dự đoán/tin tức có thể vẫn là mock tuỳ theo backend đã có gì.
