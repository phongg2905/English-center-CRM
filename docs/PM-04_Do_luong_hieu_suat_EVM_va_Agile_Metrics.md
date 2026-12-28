# PM-04 — Đo lường hiệu suất giai đoạn báo cáo

## Phạm vi và nguồn số liệu

Tài liệu này trình bày **4 sprint và các mốc M1–M4 của báo cáo 28/09–28/10/2026**.

## Quy tắc tính EVM

BAC công việc là **420 giờ** (21 triệu đồng quy đổi). Quỹ 30 giờ dự phòng nằm ngoài BAC công việc. PV là giá trị công việc dự kiến; EV là giá trị công việc ước lượng đã hoàn thành; AC là giờ công ước lượng đã dùng tại mốc. Trello chỉ ghi trạng thái thẻ, **không có bảng chấm giờ chi tiết từng người**.

SPI = EV/PV; CPI = EV/AC. Đơn vị dùng trong bảng dưới là giờ công quy đổi trên cùng đường cơ sở.

| Mốc | PV | EV | AC | SPI | CPI |
| :--- | ---: | ---: | ---: | ---: | ---: |
| M1, ngày công 5 | 105 | 100 | 110 | 0,95 | 0,91 |
| M2, ngày công 13 | 210 | 200 | 215 | 0,95 | 0,93 |
| M3, ngày công 21 | 315 | 315 | 330 | 1,00 | 0,95 |
| M4, ngày công 28 | 420 | 420 | 438 | 1,00 | 0,96 |

Tại M4, EV bằng PV theo **ước lượng trong báo cáo**; AC cao hơn BAC công việc 18 giờ nhưng còn trong quỹ dự phòng 30 giờ. Kết luận này phụ thuộc vào cách nhóm ước lượng giờ công và mức hoàn thành, không phải phép đo tự động từ GitHub hoặc Trello.

## Chỉ số theo dõi công việc

Bảng Trello và lịch sử GitHub có thể đối chiếu ngày tạo, ngày cập nhật, trạng thái và sản phẩm của từng thẻ. Nếu trình bày burndown, velocity hoặc lead time, cần lưu dữ liệu lịch sử tại từng ngày đo. Nhãn sprint hiện tại không đủ để tự tái tạo biểu đồ lịch sử hoặc chứng minh đã họp review.
