---
name: ChungKhoan247_Dashboard_Operations
description: Bảo trì/mở rộng dashboard cá nhân "Chứng Khoán 247" (chungkhoa247-dashboard) — Next.js 16 + backend dev1002-api-center + Claude Scheduled Task đẩy dữ liệu chứng khoán VN thật mỗi 20 phút trong giờ giao dịch. Nạp skill này khi làm bất cứ gì liên quan tới project chungkhoa247 (sửa UI, đổi nguồn dữ liệu, sửa script đẩy dữ liệu, deploy Vercel, debug scheduled task, thêm holdings/tính năng mới).
metadata:
  type: project-skill
  repo_path: "Personal Projects/ChungKhoan247/ChungKhoan247_Dashboard_Operations"
---

# Chứng Khoán 247 — Dashboard cá nhân theo dõi chứng khoán VN

Dự án cá nhân của Nhut (không phải client uTest). Mục tiêu: dashboard Next.js hiển thị
toàn bộ thị trường chứng khoán VN (HOSE/HNX/UPCOM), danh mục sở hữu thật, "nhận định"
Top 50 ngắn/dài hạn tự tổng hợp từ dữ liệu thật, tin tức, và một khu giả lập mua/bán. Dữ
liệu được một Claude Scheduled Task lấy thật + đẩy lên backend mỗi 20 phút trong giờ giao
dịch; frontend đọc lại từ backend mỗi lần tải trang.

**Vị trí project:** `/Users/mac/UTEST/AgentSolved/chungkhoa247-dashboard`
**Dev server:** `preview_start({name: "chungkhoa247-dev"})` → cổng 3020 (entry trong
`/Users/mac/UTEST/AgentSolved/.claude/launch.json`, file đó CHUNG cho nhiều project anh
em khác — chỉ sửa đúng entry `chungkhoa247-dev`, không đụng entry khác).

## Kiến trúc tổng quan

```
Claude Scheduled Task "chungkhoa247-push-data" (cron, mỗi 20' trong giờ giao dịch VN)
  -> scripts/push_hourly_data.py
       -> fetch dữ liệu THẬT (SSI iBoard chính, Entrade/DNSE dự phòng)
       -> POST ký HMAC-SHA256 lên backend dev1002-api-center (8 endpoint, xem references/api_reference.md)
            - market/snapshot, portfolio/price-update (nếu backend đã có holdings),
              picks/hourly x2 (short/long). news/digest CHƯA dùng (chưa có nguồn tin
              thật đáng tin cậy đã xác minh — xem "Việc còn để mở" dưới).

Next.js frontend (src/app/page.tsx, Server Component, Next 16 cacheComponents)
  -> GET backend thật qua src/lib/backendClient.ts (ký HMAC, server-only)
  -> nếu backend rỗng/lỗi -> fallback src/lib/mockData.ts (local, luôn hoạt động được,
     dùng đúng để user review UI khi backend chưa sẵn sàng)
  -> render: Heatmap, Portfolio, Nhận định Top50 (+ subsection giá thấp <40.000đ/cp),
     Trading Simulator (giả lập, client-side, localStorage — KHÔNG liên quan backend),
     News.
```

## Việc PHẢI đọc trước khi sửa gì

1. `README.md` (mục 3-4) — trạng thái nguồn dữ liệu, biến môi trường, cách chạy script.
2. `docs/order-api/chungkhoa247_order_format_ALL.md` — spec đầy đủ 8 endpoint (không có
   secret thật trong file này, chỉ có format).
3. `references/api_reference.md` (file này, trong skill) — tóm tắt endpoint + các gotcha
   đã gặp thật khi tích hợp (ký sai REQUEST_PATH, field snake_case, v.v.).
4. `references/architecture_notes.md` — các quyết định/lỗi đã sửa, để không lặp lại.

## Hard rules (đọc kỹ, đã có incident/quyết định thật phía sau mỗi rule)

- **Không bao giờ in/log/commit giá trị `X-App-Secret`.** Chỉ sống trong `.env.local`
  (gitignore) và biến môi trường Vercel (không tiền tố `NEXT_PUBLIC_`). Khi viết code ký
  HMAC, chỉ log `X-App-ID`, không log secret hay signature đã tính ra cũng nên tránh in
  tràn lan ra log công khai.
- **Không có endpoint tạo holdings mới.** Danh mục sở hữu chỉ được backend team thêm thủ
  công khi user yêu cầu — KHÔNG tự ý POST tạo mã mới vào danh mục qua endpoint nào, và
  `scripts/push_hourly_data.py` chỉ price-update những mã backend ĐÃ CÓ (gọi
  `GET /portfolio/holdings` trước để biết). Nếu rỗng, bỏ qua, không bịa dữ liệu.
- **Không bypass bot-detection/CAPTCHA khi tìm nguồn dữ liệu.** Đã gặp TCBS (Cloudflare
  challenge) — bỏ qua, không cố vượt. Tìm nguồn khác thay thế (xem danh sách nguồn đã
  thử trong `references/architecture_notes.md` để khỏi thử lại nguồn đã biết không dùng
  được).
- **Mọi nội dung "nhận định"/Top 50/dự đoán giá phải có disclaimer rõ** ("không phải lời
  khuyên đầu tư tài chính"). Giữ nguyên câu chữ này khi sửa UI các section liên quan.
- **Trading Simulator (giả lập mua/bán) là mô phỏng thuần client-side (localStorage), KHÔNG
  phải giao dịch thật, không liên quan gì tới backend hay tiền thật.** Đừng nhầm lẫn nó
  với "Danh mục sở hữu" (holdings thật, quản lý qua backend).
- **Next.js 16 `cacheComponents: true`** — bất kỳ component/server-fetch nào không
  deterministic (fetch thật, `new Date()`, `Math.random()`) phải nằm trong một async
  Server Component có `await connection()` ở đầu, và được bọc `<Suspense>` ở cấp cha
  (xem `src/app/page.tsx`). Quên bước này → lỗi prerender ngay khi chạy `next dev`.
- **Màu theo category (sector) trong chart KHÔNG được gán theo thứ tự render/Map động** —
  gây hydration mismatch giữa server/client (đã gặp thật trong `TopPicksSection.tsx`). Luôn
  tra theo một danh sách CỐ ĐỊNH (index trong mảng hằng số), không theo thứ tự "lần đầu gặp".
- **Giờ giao dịch VN**: Thứ 2–Thứ 6, 09:00–11:30 và 13:00–15:00, giờ VN (ICT = UTC+7, không
  DST). Mọi job tự động đẩy dữ liệu phải tự kiểm tra lại giờ này TRONG CHÍNH SCRIPT (không
  chỉ tin vào lịch cron bên ngoài), vì cron có thể lệch giờ/chạy nhoè qua giờ nghỉ trưa.

## Thao tác thường gặp

**Chạy dev server + xem thử:** `preview_start({name:"chungkhoa247-dev"})` rồi mở
`http://localhost:3020`. Dùng `read_console_messages`/`preview_logs` để bắt lỗi
hydration/prerender trước khi báo xong việc.

**Test script đẩy dữ liệu (an toàn, không gửi thật):**
```bash
cd /Users/mac/UTEST/AgentSolved/chungkhoa247-dashboard
python3 scripts/push_hourly_data.py --dry-run
```
Bỏ `--dry-run` để gửi thật. Thêm `--force` để bỏ qua check giờ giao dịch khi debug ngoài
giờ (409 `CK_DUPLICATE_SNAPSHOT` nếu chạy lại nhiều lần trong giờ là vô hại).

**Thêm field mới vào snapshot/holdings/picks:** sửa đồng thời cả 3 nơi —
`src/types/stock.ts` (type), `src/lib/backendClient.ts` (converter backend→UI), và
`scripts/push_hourly_data.py` (payload gửi lên) — lệch 1 trong 3 là vỡ build hoặc vỡ dữ
liệu hiển thị.

**Scheduled Task hiện có:** `chungkhoa247-push-data` (xem/sửa trong app, mục "Scheduled").
Cron `0,20,40 9-11,13-14 * * 1-5` (giờ local máy, máy này = ICT nên khớp đúng giờ VN).
Chỉ gửi push notification khi script in dòng `Đã đẩy xong:` (có dữ liệu mới thật); im
lặng khi ngoài giờ hoặc khi lỗi (tránh làm phiền lặp lại).

## Việc còn để mở (chưa làm, không phải quên — ghi lại để không lặp lại công tìm hiểu)

- `POST_NEWS_DIGEST` chưa được dùng: chưa tìm được nguồn tin tức chứng khoán VN công khai
  đủ tin cậy (không cần bypass bot-detection) trong thời gian hợp lý. Tin tức frontend vẫn
  là mock. Nếu sau này tìm được nguồn tốt, thêm bước gửi tin vào
  `scripts/push_hourly_data.py` theo đúng spec `POST_NEWS_DIGEST`.
- Vốn hóa thị trường (`market_cap`) không có nguồn thật (SSI iBoard không cung cấp) — vẫn
  là ước tính (giá × KLGD phiên × hệ số), gắn nhãn "(ước tính)" trong UI. Đừng vô tình bỏ
  nhãn này nếu sau này tìm được nguồn market cap thật.
- Vercel: 3 biến môi trường cần set thủ công trên dashboard/CLI (không trong code, không
  trong skill này) — xem `README.md` mục Deploy để biết đúng TÊN 3 biến (giá trị lấy từ
  file workspace gốc của user, không lưu ở đây).
