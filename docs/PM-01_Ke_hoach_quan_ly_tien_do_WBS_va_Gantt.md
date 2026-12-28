# PM-01 — Kế hoạch tiến độ, WBS và đường găng

## Phạm vi tài liệu

Tài liệu này mô tả **giai đoạn báo cáo 28/09–28/10/2026** của Nhóm 8: 4 sprint, 4 cột mốc M1–M4 và 28 ngày bố trí công việc.

## Phương pháp quản lý

Nhóm áp dụng mô hình Hybrid: lập đường cơ sở phạm vi, tiến độ và nguồn lực ở cấp dự án; triển khai theo các đợt công việc và theo dõi thẻ bằng bảng Kanban Trello. Bốn sprint trong báo cáo là cách nhóm phân chia giai đoạn công việc. Lịch sử GitHub và Trello được dùng để đối chiếu sản phẩm thực hiện; các cuộc họp chỉ được xem là đã diễn ra khi có biên bản hoặc bản ghi tương ứng.

## Mốc và giai đoạn

| Sprint | Thời gian | Nội dung chính | Mốc báo cáo |
| :--- | :--- | :--- | :--- |
| 1 | 28/09–04/10 | Khởi tạo, khảo sát, đặc tả yêu cầu | M1: tài liệu phân tích, 02/10 |
| 2 | 05/10–11/10 | Thiết kế dữ liệu và khung kỹ thuật | M2: khung kỹ thuật, 12/10 |
| 3 | 12/10–18/10 | Phát triển và tích hợp các luồng nghiệp vụ | M3: luồng lõi, 21/10 |
| 4 | 19/10–25/10; chốt 26–28/10 | Kiểm thử, sửa lỗi và hoàn thiện hồ sơ giai đoạn | M4: 28/10 |

Ngày ghi trong bảng là **mốc kế hoạch báo cáo**, không tự chứng minh ngày nghiệm thu thực tế. Các công việc kỹ thuật có thể được triển khai song song và không nhất thiết bắt đầu đúng ngày đầu sprint.

## WBS giai đoạn báo cáo

WBS gồm 5 nhánh cấp 2 và 21 gói công việc cấp 3:

| Nhánh | Gói công việc |
| :--- | :--- |
| 1.1 Khởi tạo và quản trị | CHARTER-01, PM-01, PM-02, PM-03, PM-04, PM-05 |
| 1.2 Phân tích | BA-01, BA-02, SRS-01, UML-01, UML-02 |
| 1.3 Thiết kế và khung nền | DES-01, DB-01, DB-02, BE-01, FE-01 |
| 1.4 Luồng nghiệp vụ lõi | BE/FE-02, BE/FE-03, BE/FE-04 |
| 1.5 Kiểm thử và hồ sơ | TEST-01, FINAL-01 |

Các mã chức năng chi tiết trong GitHub và Trello có thể chia nhỏ hơn gói WBS tổng hợp.

## Sơ đồ phụ thuộc và CPM

Quan hệ tiền nhiệm chính của kế hoạch: CHARTER-01 → BA-01 → BA-02/SRS-01 → UML-01 → UML-02 → DB-01 → DB-02 → BE-01 → BE/FE-02 → BE/FE-03 → BE/FE-04 → TEST-01 → FINAL-01. Nhánh giao diện DES-01 → FE-01 được thực hiện song song và có 3 ngày dự trữ toàn phần trong phép tính CPM của báo cáo.

Theo thời lượng cập nhật trong báo cáo, **đường găng kế hoạch dài 28 ngày công**. Đây là kết quả tính từ quan hệ phụ thuộc và thời lượng dự kiến; không đồng nghĩa mọi đầu việc đã diễn ra tuần tự đúng lịch. Biểu đồ Gantt và bảng ES/EF/LS/LF đầy đủ nằm trong báo cáo môn học.

## Theo dõi và đối chiếu thực hiện

Nguồn đối chiếu gồm mã thẻ Trello, commit/Pull Request, tài liệu và kết quả kiểm thử. Lịch sử GitHub ghi nhận tài liệu và khung kỹ thuật cuối tháng 9–đầu tháng 10, chức năng lõi trong tháng 10, TEST-01 ngày 27/10 và các bước triển khai sau đó. Không suy ra việc đã được nghiệm thu chỉ từ sự tồn tại của file hoặc từ nhãn Done hiện tại.
