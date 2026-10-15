# OmniSeller FE Test Checklist

## Chuẩn bị
- [ ] BE đang chạy (localhost:8080)
- [ ] FE đang chạy (localhost:5173)
- [ ] Ollama đang chạy (localhost:11434) với model qwen2.5:3b
- [ ] DB có seed data (V1 schema + V2/V3/V4 seed)

## Flow A — Auth + Nền tảng

### Đăng ký (RegisterScreen)
- [ ] Mở /register → hiện form đăng ký
- [ ] Nhập email sai format → hiện lỗi client-side realtime
- [ ] Nhập password < 8 ký tự → thanh độ mạnh đỏ "Yếu"
- [ ] Nhập password 8+ ký tự + số → thanh vàng "Trung bình"
- [ ] Nhập password 8+ + số + ký tự đặc biệt → thanh xanh "Mạnh"
- [ ] Bỏ trống tên → hiện lỗi khi submit
- [ ] Đăng ký thành công → redirect /onboarding/plan
- [ ] Đăng ký email đã tồn tại → hiện lỗi "Email đã được sử dụng"

### Đăng nhập (LoginScreen)
- [ ] Mở /login → hiện form
- [ ] Đăng nhập đúng → redirect /overview
- [ ] Đăng nhập sai password → hiện lỗi dưới form
- [ ] Đăng nhập email không tồn tại → hiện lỗi (cùng message với sai password)
- [ ] Sau đăng nhập: refresh trang (F5) → vẫn đăng nhập (refresh token tự lấy access token mới)
- [ ] Nút "Đăng xuất" → redirect /login, refresh trang không vào được /overview

### Chọn gói (PlanPage)
- [ ] Hiện 3 gói đúng giá: 299.000₫, 699.000₫, 1.499.000₫
- [ ] Bấm "Chọn gói Premium" → redirect /onboarding/connect

### Kết nối gian hàng (ConnectPage)
- [ ] Hiện danh sách kênh: Shopee, TikTok Shop, Website
- [ ] Nút "Vào Tổng quan" disabled khi chưa kết nối kênh nào
- [ ] Kết nối 1 kênh → nút bật → bấm → redirect /overview

### Gian hàng (StoresPage)
- [ ] Hiện 4 gian hàng với đúng trạng thái
- [ ] Bấm "Cập nhật ngay" → loading → cập nhật last_synced_at
- [ ] Banner cảnh báo hiện khi có kênh "Cần kết nối lại"

### Nhân viên (StaffPage)
- [ ] Hiện bảng 3 nhân viên đúng role
- [ ] Bấm vào tên nhân viên → panel phân quyền mở bên phải
- [ ] Modal "Mời nhân viên" → nhập email + role + shop → gửi thành công
- [ ] Mời khi đã đạt giới hạn gói → hiện lỗi 403

### Nhật ký (ActivityPage)
- [ ] Hiện log nhóm theo ngày
- [ ] Lọc theo loại thao tác → danh sách thay đổi
- [ ] Bấm "Chi tiết" → drawer mở bên phải, có bảng trước/sau

### Gói dịch vụ (PlansPage)
- [ ] Hiện gói hiện tại + 3 thanh mức dùng
- [ ] Bảng so sánh 3 gói, gói hiện tại tô Violet

## Flow B — Tác vụ vận hành

### Sản phẩm (ProductsPage)
- [ ] Hiện danh sách ≥ 3 sản phẩm (từ seed data)
- [ ] Tìm kiếm "máy xay" → lọc đúng
- [ ] Tab "Sắp hết hàng" → chỉ hiện sản phẩm stock_status=low
- [ ] Bấm sản phẩm → drawer mở: 3 tab Thông tin/Tồn kho/Đơn hàng
- [ ] Tab Đơn hàng trong drawer: hiện 5 đơn gần nhất

### Sửa sản phẩm (ProductEditPage)
- [ ] Mở /products/{id}/edit → form điền sẵn dữ liệu
- [ ] Sửa tên → bấm "Lưu thay đổi" → thành công
- [ ] Nút "Kiểm tra bằng Trợ lý AI" hiện trong header

### Định giá (PricingPage)
- [ ] Chọn sản phẩm → hiện biểu đồ thác nước
- [ ] Đổi giá bán → lãi ròng tự tính lại
- [ ] Lãi < 10% → nhãn cảnh báo vàng

### Quảng cáo (AdsPage)
- [ ] Gói Premium → 403 "Có trong gói Highclass"
- [ ] (Nếu test với Highclass) Form tạo chiến dịch → bảng chiến dịch cập nhật

### Báo cáo (ReportPage)
- [ ] Dải KPI: GMV, Đơn hàng, Lãi, ROAS
- [ ] Biểu đồ 3 đường (Shopee, TikTok, Website)
- [ ] Bảng sản phẩm bán chạy

### Khuyến mãi (PromotionPage)
- [ ] Gói Premium → 403 (tương tự ads)

### Kiểm tra nội dung (ContentCheckPage)
- [ ] Chọn kênh + dán nội dung → bấm kiểm tra → hiện 5 tiêu chí

## Flow C — Trợ lý AI

### Bôi đen hỏi AI (trên ProductEditPage)
- [ ] Bôi đen ≥ 3 từ trong mô tả → nút "Hỏi AI" xuất hiện
- [ ] Bôi đen < 3 từ → nút KHÔNG xuất hiện
- [ ] Bấm ngoài hoặc Esc → nút ẩn
- [ ] Bấm "Hỏi AI" → panel AiCopilotDock mở bên phải (400px)
- [ ] Content trang thu hẹp lại, không bị che

### AI panel (AiCopilotDock)
- [ ] Chip ngữ cảnh: "Đang xem: {tên SP}"
- [ ] Đoạn trích dẫn hiện đúng text đã bôi
- [ ] 4 gợi ý câu hỏi hiện ra
- [ ] Bấm gợi ý → gửi ngay → loading → AI trả lời (Ollama)
- [ ] Gõ câu hỏi tự do → Enter → loading → AI trả lời
- [ ] Kết quả: nhãn verdict (Chuẩn xanh / Cần cải thiện vàng / Có rủi ro đỏ)
- [ ] Nút "Áp dụng" → thay text trong mô tả
- [ ] Nút "Sao chép" → copy vào clipboard
- [ ] Nút "Bỏ qua" → đóng kết quả
- [ ] Chân panel: "Còn {x}/{max} lượt tháng này"

### Quota AI
- [ ] Mỗi lần hỏi thành công → lượt giảm 1
- [ ] Đạt 80% (240/300) → banner vàng cảnh báo
- [ ] Hết lượt (300/300) → ô nhập khoá + thông báo + nút "Nâng gói"
- [ ] AI lỗi (tắt Ollama container) → "Chưa kiểm tra được" + lượt KHÔNG bị trừ

### Lịch sử (HistoryDrawer)
- [ ] Bấm icon đồng hồ → HistoryDrawer mở (thay AiCopilotDock)
- [ ] Hiện danh sách nhóm theo ngày
- [ ] Tìm kiếm "quy định" → lọc đúng
- [ ] Bấm mục → mở lại hội thoại cũ

### AI nhắc việc (OverviewPage)
- [ ] Section "AI nhắc việc" hiện dưới welcome banner
- [ ] Mỗi dòng có icon severity + title + subtitle + nút hành động
- [ ] Bấm "X" (dismiss) → dòng biến mất
- [ ] Bấm nút hành động → navigate tới trang liên quan
- [ ] Tất cả dismissed → hiện "Không có việc nào cần chú ý"

## Non-functional

### Performance
- [ ] Trang load < 2 giây (network tab)
- [ ] API response < 500ms (trừ AI call)
- [ ] AI call (Ollama) < 30 giây

### Security
- [ ] Truy cập /overview khi chưa đăng nhập → redirect /login
- [ ] Sửa localStorage xoá user → refresh → redirect /login
- [ ] API call với token hết hạn → tự refresh → request thành công (silent refresh)
- [ ] Mở DevTools → cookie omni_refresh có HttpOnly flag

### Error States
- [ ] Tắt BE → FE hiện "Không thể kết nối đến máy chủ"
- [ ] Tắt Ollama → hỏi AI → "Chưa kiểm tra được lúc này" + lượt không trừ
- [ ] API trả 500 → toast lỗi hiện lên
