# Ghi chú kiến trúc & quyết định đã chốt — đọc để không làm lại/sai lại

## Vì sao Claude Scheduled Task, không phải cron thuần ở backend

Quyết định sớm, đã chốt: dữ liệu cần Claude tự tổng hợp (nhận định Top 50, lý do dựa trên
so sánh với trung bình ngành) — một cron job thuần ở backend không làm được việc "suy
luận" này. Vì vậy pipeline lấy dữ liệu + tính nhận định + đẩy lên backend chạy như một
Claude Scheduled Task (`chungkhoa247-push-data`), không phải cron job độc lập trên server
backend. Đừng đề xuất lại "chuyển qua cron backend thuần" trừ khi yêu cầu nhận định cũng
đổi.

## Nguồn dữ liệu thị trường — đã thử gì, dùng gì

- **SSI iBoard** (`iboard-query.ssi.com.vn/stock/exchange/{hose,hnx,upcom}`) — nguồn
  CHÍNH. Không cần auth, lấy theo cả sàn một lần (nhanh).
- **Entrade/DNSE** (`services.entrade.com.vn/chart-api/v2/ohlcs/stock`) — nguồn DỰ PHÒNG.
  Giá khớp sát SSI (đã đối chiếu VCB). Hạn chế: chỉ lấy được từng mã 1 lần, không có
  endpoint lấy hàng loạt — chỉ dùng để bù mã SSI thiếu, không thay SSI làm nguồn chính.
- **Đã thử, KHÔNG dùng được** (đừng thử lại trừ khi có thông tin mới):
  - VNDirect finfo-api: bị chặn mạng/DNS → private IP, timeout.
  - TCBS public API: Cloudflare bot-challenge — THEO ĐÚNG NGUYÊN TẮC, không cố bypass.
  - CafeF (`s.cafef.vn`, `cafef.vn` Ajax): lỗi redirect.
  - 24hmoney: 404. VietCap: 400. DNSE market-watch board endpoint (khác chart-api): 404.
- Mã nào cả 2 nguồn đều không có (hiện tại: DAG, Nhựa & Bao bì — có thể do tạm ngưng giao
  dịch) → dùng giá trung bình ngành, đánh dấu `isEstimated: true`, KHÔNG đưa vào xếp hạng
  Top 50 (loại khỏi `computeSectorStats`/`rankedPool`), và nêu rõ trong lý do hiển thị.

## Next.js 16 `cacheComponents` — pattern bắt buộc

Project này dùng Next 16.5.1 với `cacheComponents: true` + `partialPrefetching: true`
(mặc định của template). Bất kỳ giá trị không-deterministic (fetch thật tới backend,
`new Date()`, `Math.random()`) đọc trong Server Component mà KHÔNG nằm sau `await
connection()` (từ `next/server`) và KHÔNG nằm trong `<Suspense>` ở component cha → lỗi
ngay: "Next.js encountered the unstable value ... while prerendering" hoặc "uncached data
during prerendering". Xem `src/app/page.tsx`: `DashboardContent()` là async, gọi
`connection()` đầu tiên, được bọc `<Suspense fallback={<DashboardSkeleton />}>` trong
`Home()`.

## Hydration mismatch do gán màu theo thứ tự render (đã sửa)

`TopPicksSection.tsx`'s `SectorDistributionChart` từng gán màu ngành bằng một `Map` lưu
"lần đầu gặp ngành này → màu tiếp theo trong palette". Vì module-level state này không
đồng bộ giữa môi trường SSR (server, module có thể đã được dùng bởi request trước) và
client (bundle JS mới, Map rỗng), cùng 1 ngành có thể ra 2 màu khác nhau giữa HTML server
render và lần hydrate đầu trên client → React báo "hydrated but some attributes ...
didn't match". **Sửa đúng:** tra màu theo VỊ TRÍ trong một danh sách ngành CỐ ĐỊNH
(hằng số `SECTOR_ORDER`, khớp thứ tự khai báo trong `SECTOR_UNIVERSE`), không theo thứ tự
gặp lúc render. Áp dụng pattern này cho MỌI chỗ gán màu theo category trong tương lai.

## Ký HMAC — path phải là full path

Xem `references/api_reference.md` — lỗi 401 SIG_VERIFICATION_FAILED ban đầu do dùng path
route (`/market/latest`) thay vì full path URL (`/api/v1/chungkhoa247/market/latest`)
trong canonical string.

## Danh mục sở hữu — chỉ backend team thêm thủ công

Không có endpoint tạo holdings trong 8 endpoint hiện có. User nói rõ: khi mua thêm cổ
phiếu, sẽ tự yêu cầu backend team thêm vào (ngoài luồng app này). Vì vậy:
`scripts/push_hourly_data.py` LUÔN gọi `GET /portfolio/holdings` trước để biết backend
hiện có mã nào, chỉ `POST /portfolio/price-update` cho đúng những mã đó. Nếu rỗng (ví dụ
ngay sau lần tích hợp đầu), bỏ qua, in log, KHÔNG tự bịa dữ liệu danh mục.

## Danh mục seed cục bộ (không phải nguồn sự thật, chỉ để tính lại wave nếu backend có mã đó)

`PORTFOLIO_SEED` (cả trong `src/lib/mockData.ts` và `scripts/push_hourly_data.py`):
KBC (200cp, giá vốn 5.655.650đ), SSI (84cp, 1.559.123đ), HVN (60cp, 1.429.423đ),
SHB (3cp, 39.789đ). Nếu backend sau này có thêm mã khác mà seed cục bộ chưa có, script sẽ
log cảnh báo và bỏ qua mã đó — cần thêm mã mới vào `PORTFOLIO_SEED` ở CẢ 2 nơi khi đó.
