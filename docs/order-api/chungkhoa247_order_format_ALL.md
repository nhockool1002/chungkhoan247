# Order Format — Yêu Cầu Phát Triển API Mới (Chứng Khoán 247)

| Thông tin | Giá trị |
|---|---|
| Ứng dụng | Chứng Khoán 247 (`chungkhoa247`) |
| Base URL | `https://dev100-api-center.nhutnm.id.vn/api/v1/chungkhoa247` |
| Người yêu cầu | Nhut Nguyen |
| Ngày yêu cầu | 2026-12-09 |

> Tài liệu này thay thế 2 file order format gửi trước đó (`POST_VN30_HOURLY_SNAPSHOT`,
> `GET_VN30_LATEST_SNAPSHOT`) — phạm vi đã mở rộng từ "chỉ VN30" sang **toàn bộ thị
> trường VN + danh mục sở hữu + top pick + tin tức**. Gửi file này (bản đầy đủ) cho đội
> dev1002-api-center, bỏ qua 2 file cũ.
>
> Tất cả 8 API bên dưới dùng mức xác thực **App Sign only** (không cần User JWT) — vì
> đây là ứng dụng cá nhân 1 người dùng, không có hệ thống đăng nhập nhiều user. Phía ghi
> (POST) chỉ được gọi bởi tiến trình tự động (Claude Scheduled Task) chạy trên máy chủ
> sở hữu; phía đọc (GET) được Frontend gọi công khai.

---

## API 1 — `POST_MARKET_HOURLY_SNAPSHOT`

- **HTTP Method:** POST
- **Đường dẫn:** `/market/snapshot`
- **Xác thực:** App Sign only

**Mô tả nghiệp vụ**
```
Mỗi giờ trong phiên giao dịch, Claude Scheduled Task tổng hợp dữ liệu giá của TOÀN BỘ
mã chứng khoán đang niêm yết trên HOSE/HNX/UPCOM (không giới hạn VN30), rồi POST vào
đây để lưu một snapshot mới (không ghi đè, giữ lịch sử để sau này dùng cho biểu đồ).
Dùng để vẽ Heatmap trên Frontend.
```

**Request Body**

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `timestamp` | string (ISO 8601) | Có | Thời điểm snapshot |
| `stocks` | array of object | Có | Toàn bộ mã trong snapshot |
| `stocks[].symbol` | string | Có | Mã CP, 3 ký tự IN HOA |
| `stocks[].name` | string | Có | Tên công ty |
| `stocks[].sector` | string | Có | Ngành (VD: "Ngân hàng") — dùng để Frontend filter |
| `stocks[].price` | number | Có | Giá khớp lệnh gần nhất (VNĐ) |
| `stocks[].change_percent` | number | Có | % thay đổi so với tham chiếu, có thể âm |
| `stocks[].state` | string enum | Có | Một trong: `tang`, `giam`, `tran`, `san`, `dung` |
| `stocks[].volume` | number | Có | Khối lượng khớp lệnh |
| `stocks[].market_cap` | number | Có | Vốn hóa thị trường (VNĐ) — dùng để tính kích thước ô heatmap |

**Response thành công**
```json
{ "snapshot_id": "a1b2c3d4", "timestamp": "2026-12-09T14:00:00+07:00", "stock_count": 1620 }
```

**Lỗi riêng**

| Tình huống | HTTP Status | Thông báo |
|---|---|---|
| `stocks` rỗng | 422 | "Danh sách cổ phiếu trống." |
| Trùng `timestamp` đã tồn tại | 409 | "Snapshot cho thời điểm này đã tồn tại." |
| `state` không thuộc 5 giá trị hợp lệ | 422 | "Giá trị state không hợp lệ." |

---

## API 2 — `GET_MARKET_LATEST_SNAPSHOT`

- **HTTP Method:** GET
- **Đường dẫn:** `/market/latest`
- **Xác thực:** App Sign only

**Mô tả nghiệp vụ**
```
Frontend gọi để lấy snapshot thị trường mới nhất, hiển thị Heatmap. Có thể lọc theo
ngành qua query param, và polling bằng `after` để biết có bản mới hơn không (phục vụ
Web Push).
```

**Query params (tùy chọn)**

| Tham số | Kiểu | Mô tả |
|---|---|---|
| `sector` | string | Chỉ trả các mã thuộc ngành này; bỏ qua = tất cả |
| `after` | string (ISO 8601) | Chỉ trả nếu có snapshot mới hơn thời điểm này, ngược lại `data: null` |

**Response thành công:** giống cấu trúc `stocks[]` của API 1, kèm `timestamp`.

**Lỗi riêng**

| Tình huống | HTTP Status | Thông báo |
|---|---|---|
| Chưa có snapshot nào | 200 (`data: null`) | "Chưa có dữ liệu." |
| `sector` không tồn tại trong hệ thống | 200 (mảng rỗng) | — (không coi là lỗi) |

---

## API 3 — `POST_PORTFOLIO_PRICE_UPDATE`

- **HTTP Method:** POST
- **Đường dẫn:** `/portfolio/price-update`
- **Xác thực:** App Sign only

**Mô tả nghiệp vụ**
```
Mỗi giờ, với riêng các mã đang có trong Danh mục sở hữu (danh sách holdings do backend
quản lý thủ công — xem API 4), Claude Scheduled Task gửi giá hiện tại, toàn bộ chuỗi
giá thực tế theo ngày (lịch sử ~45 ngày) và chuỗi giá dự đoán 14 ngày tiếp theo. Mỗi
lần gọi GHI ĐÈ toàn bộ history/forecast của mã đó (không append), để đơn giản hóa.
```

**Request Body**

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `symbol` | string | Có | Mã CP đang nắm giữ (phải đã tồn tại trong holdings) |
| `current_price` | number | Có | Giá hiện tại (VNĐ) |
| `history` | array of `{date, price}` | Có | Giá thực tế theo ngày (tăng dần theo thời gian) |
| `forecast` | array of `{date, price}` | Có | Giá dự đoán theo ngày, 14 phần tử, nối tiếp ngày cuối của `history` |

**Response thành công**
```json
{ "symbol": "KBC", "updated_at": "2026-12-09T14:00:03+07:00" }
```

**Lỗi riêng**

| Tình huống | HTTP Status | Thông báo |
|---|---|---|
| `symbol` chưa có trong danh mục sở hữu | 404 | "Mã này chưa có trong danh mục sở hữu." |
| `forecast` không đúng 14 phần tử hoặc không nối tiếp `history` | 422 | "Dữ liệu dự đoán không hợp lệ." |

---

## API 4 — `GET_PORTFOLIO_HOLDINGS`

- **HTTP Method:** GET
- **Đường dẫn:** `/portfolio/holdings`
- **Xác thực:** App Sign only

**Mô tả nghiệp vụ**
```
Frontend gọi để lấy toàn bộ danh mục sở hữu, đã join với giá/lịch sử/dự đoán mới nhất
(từ API 3). Danh sách holdings gốc (mã, số lượng, giá vốn) do đội dev thêm thủ công vào
DB khi người dùng báo mua thêm — API này KHÔNG dùng để thêm/sửa holdings.
```

**Response thành công**
```json
{
  "holdings": [
    {
      "symbol": "KBC",
      "name": "Kinh Bac City",
      "sector": "Bất động sản",
      "shares": 200,
      "cost_basis_total": 5655650,
      "current_price": 60898,
      "history": [{ "date": "2026-10-26", "price": 28900 }],
      "forecast": [{ "date": "2026-12-10", "price": 61200 }]
    }
  ]
}
```

---

## API 5 — `POST_TOP_PICKS_HOURLY`

- **HTTP Method:** POST
- **Đường dẫn:** `/picks/hourly`
- **Xác thực:** App Sign only

**Mô tả nghiệp vụ**
```
Mỗi giờ, Claude Scheduled Task tổng hợp và gửi 2 danh sách: Top 50 mã nên đầu tư ngắn
hạn và Top 50 mã nên đầu tư dài hạn, kèm điểm số và lý do ngắn. Ghi đè danh sách cũ
cùng horizon (không giữ lịch sử).
```

**Request Body**

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `horizon` | string enum | Có | `short` hoặc `long` |
| `generated_at` | string (ISO 8601) | Có | Thời điểm tổng hợp |
| `picks` | array of object, đúng 50 phần tử | Có | Danh sách xếp hạng |
| `picks[].rank` | number | Có | 1–50 |
| `picks[].symbol` | string | Có | Mã CP |
| `picks[].score` | number | Có | Điểm số (thang điểm tự chọn, nhất quán) |
| `picks[].reason` | string | Có | Lý do ngắn gọn, tối đa 300 ký tự |

**Response thành công**
```json
{ "horizon": "short", "generated_at": "2026-12-09T14:00:00+07:00", "pick_count": 50 }
```

**Lỗi riêng**

| Tình huống | HTTP Status | Thông báo |
|---|---|---|
| `picks` không đúng 50 phần tử | 422 | "Danh sách phải có đúng 50 mã." |
| `horizon` không hợp lệ | 422 | "horizon phải là short hoặc long." |

---

## API 6 — `GET_TOP_PICKS_LATEST`

- **HTTP Method:** GET
- **Đường dẫn:** `/picks/latest`
- **Xác thực:** App Sign only

**Query params**

| Tham số | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `horizon` | string enum | Có | `short` hoặc `long` |

**Response thành công:** giống cấu trúc `picks[]` của API 5, kèm `generated_at`.

---

## API 7 — `POST_NEWS_DIGEST`

- **HTTP Method:** POST
- **Đường dẫn:** `/news/digest`
- **Xác thực:** App Sign only

**Mô tả nghiệp vụ**
```
Claude Scheduled Task gửi danh sách tin tức chứng khoán mới tổng hợp được (tiêu đề,
nguồn, tóm tắt, link gốc). Mỗi lần gọi THÊM MỚI các tin (không ghi đè), backend tự giữ
lại N tin gần nhất.
```

**Request Body**

| Trường | Kiểu | Bắt buộc | Mô tả |
|---|---|---|---|
| `items` | array of object | Có | Danh sách tin tức mới |
| `items[].title` | string | Có | Tiêu đề |
| `items[].source` | string | Có | Tên nguồn (VD: "cafef.vn") |
| `items[].url` | string (URL) | Có | Link bài gốc |
| `items[].summary` | string | Không | Tóm tắt ngắn |
| `items[].published_at` | string (ISO 8601) | Có | Thời điểm đăng |

**Response thành công**
```json
{ "inserted": 5 }
```

**Lỗi riêng**

| Tình huống | HTTP Status | Thông báo |
|---|---|---|
| `url` trùng với tin đã có | 200 (bỏ qua, không lỗi) | — |
| `url` không đúng định dạng | 422 | "url không hợp lệ." |

---

## API 8 — `GET_NEWS_LATEST`

- **HTTP Method:** GET
- **Đường dẫn:** `/news/latest`
- **Xác thực:** App Sign only

**Query params (tùy chọn)**

| Tham số | Kiểu | Mô tả |
|---|---|---|
| `limit` | number | Số tin tối đa trả về, mặc định 20 |

**Response thành công:** giống cấu trúc `items[]` của API 7.

---

## Ghi chú chung

```
- Toàn bộ API POST chỉ nên nhận request từ IP/App Sign của tiến trình Claude Scheduled
  Task, không public cho client khác ghi dữ liệu.
- Backend không cần tự động hóa lịch chạy (cron) cho các snapshot này — chỉ cần nhận và
  lưu đúng khi có request tới. Lịch "mỗi giờ, trừ ngoài giờ giao dịch" do phía Claude
  Scheduled Task tự quyết định khi gọi.
- Danh mục sở hữu (holdings gốc: mã/số lượng/giá vốn) hiện chưa có API thêm/sửa — đội
  dev thêm thủ công vào DB khi được yêu cầu. Sẽ bổ sung API riêng sau nếu cần tự thêm từ
  Frontend.
```
