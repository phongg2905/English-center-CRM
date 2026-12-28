# PM-03 — Kế hoạch và sổ đăng ký rủi ro

## Phạm vi tài liệu

Tài liệu này dùng đường cơ sở **4 sprint, 28/09–28/10/2026** của báo cáo môn học.

## Cách quản lý rủi ro

Nhóm nhận diện rủi ro từ WBS và kiến trúc hệ thống, đánh giá xác suất và tác động trên thang 1–5, lập biện pháp ứng phó và người phụ trách, sau đó rà lại khi có sự kiện. Điểm rủi ro **S = P × I** là đánh giá định tính theo kế hoạch. Điểm dư sau ứng phó là **ước lượng**, không phải tỷ lệ sự cố đã đo.

## Risk Register

| Mã | Rủi ro | Nhóm |
| :--- | :--- | :--- |
| RSK-01 | Xung đột khi hợp nhất nhánh Git | Kỹ thuật |
| RSK-02 | Chậm công việc trên đường găng | Quản trị |
| RSK-03 | Trùng lịch thi hoặc vượt sĩ số khi ghi đồng thời | Kỹ thuật |
| RSK-04 | Phạm vi tăng ngoài kế hoạch | Quản trị |
| RSK-05 | Mất mã nguồn hoặc hỏng môi trường | Môi trường |
| RSK-06 | Nghẽn API hoặc kết nối cơ sở dữ liệu | Kỹ thuật |
| RSK-07 | Sai phân quyền hoặc lộ số điện thoại | Kỹ thuật |
| RSK-08 | Ước lượng thấp khối lượng giao diện | Quản trị |
| RSK-09 | Trùng lịch học và lịch thi của thành viên | Nhân sự |
| RSK-10 | Phụ thuộc kiến thức vào một người | Nhân sự |
| RSK-11 | Gián đoạn dịch vụ cloud hoặc gửi thư | Môi trường |
| RSK-12 | Yêu cầu kiểm nghiệm khi phản biện | Môi trường |

## Rủi ro ưu tiên

RSK-03 có điểm gốc 16/25, được ưu tiên kiểm soát bằng ràng buộc cơ sở dữ liệu, giao dịch và khóa bản ghi khi ghi danh. RSK-01 được giảm bằng nhánh riêng, review và kiểm tra build khi tích hợp. RSK-02 được theo dõi qua mốc kế hoạch và công việc găng. Việc có biện pháp trong mã nguồn chứng minh đã triển khai kiểm soát, nhưng hiệu quả chống tranh chấp đồng thời cần log kiểm thử riêng.

## Dự phòng theo báo cáo

Báo cáo dùng kịch bản EMV cho 12 rủi ro với **tổng kỳ vọng 30 giờ**, quy đổi **1.500.000 VNĐ** ở mức 50.000 VNĐ/giờ. Đây là **tham số lập kế hoạch**, không phải 30 giờ đã phát sinh. Quỹ này nằm trong tổng 450 giờ và 22,5 triệu đồng của [PM-02](PM-02_Uoc_luong_no_luc_va_Du_toan_ngan_sach.md).

## Nhật ký thực hiện

Các trường hợp được báo cáo gồm nguy cơ xung đột lịch/sĩ số, khối lượng giao diện lớn và xung đột khi hợp nhất nhánh. Khi trình bày là sự kiện thực tế, phải gắn ngày, thẻ Trello, commit/Pull Request hoặc kết quả kiểm thử tương ứng. Không coi mọi rủi ro trong Risk Register là sự cố đã xảy ra.
