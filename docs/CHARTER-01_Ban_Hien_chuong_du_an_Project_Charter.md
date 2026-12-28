# CHARTER-01 — Hiến chương giai đoạn báo cáo EduFlow CRM

## Phạm vi và phiên bản

Hiến chương này phản ánh **đường cơ sở trong báo cáo môn học**, từ 28/09 đến 28/10/2026.

## Lý do và mục tiêu

EduFlow CRM nhằm tập trung quản lý khách hàng tiềm năng, tư vấn, kiểm tra đầu vào, khóa học, lớp học, ghi danh, thu học phí và báo cáo tại trung tâm Anh ngữ. Vấn đề xuất phát từ dữ liệu phân tán, thao tác thủ công, chậm phản hồi và nguy cơ trùng lịch hoặc vượt sĩ số. Kết quả cần bàn giao là ứng dụng web, cơ sở dữ liệu, tài liệu nghiệp vụ và kỹ thuật, bộ kiểm thử cùng hồ sơ quản lý dự án.

## Phạm vi giai đoạn báo cáo

Các nhóm chức năng cốt lõi gồm xác thực và phân quyền, danh mục đào tạo, tuyển sinh và Lead Kanban, Placement Test, quản lý lớp và ghi danh, dashboard và báo cáo. Cổng thanh toán trực tuyến, LMS, ứng dụng di động native và tổng đài VoIP nằm ngoài phạm vi.

## Tổ chức và trách nhiệm

| Thành viên | Trách nhiệm chính |
| :--- | :--- |
| Phong Phạm | Quản lý dự án, điều phối, kiến trúc và backend |
| Long Phạm | Phân tích nghiệp vụ và kiểm thử |
| Minh Tâm | Kiến trúc kỹ thuật và frontend |

Tỷ lệ đóng góp thực tế và đánh giá nội bộ cần được xác nhận bởi từng thành viên. Vai trò quản lý dự án không thay thế quyền nghiệm thu của giảng viên hoặc việc xác nhận kết quả bằng bằng chứng.

## Đường cơ sở

Giai đoạn báo cáo có **4 sprint**, 4 mốc M1–M4, kết thúc theo kế hoạch ngày 28/10/2026. Kế hoạch gồm **420 giờ công** và **30 giờ dự phòng** dùng chung, tổng **450 giờ**. Chi phí công sức quy đổi theo giả định 50.000 VNĐ/giờ là **22.500.000 VNĐ**; chi tài chính thực tế được quản lý riêng. Chi tiết tiến độ xem [PM-01](PM-01_Ke_hoach_quan_ly_tien_do_WBS_va_Gantt.md), chi phí xem [PM-02](PM-02_Uoc_luong_no_luc_va_Du_toan_ngan_sach.md).

## Mốc kiểm soát

| Mốc | Ngày kế hoạch | Sản phẩm cần đối chiếu |
| :--- | :--- | :--- |
| M1 | 02/10 | Tài liệu phân tích |
| M2 | 12/10 | Cơ sở dữ liệu và khung frontend/backend |
| M3 | 21/10 | Luồng nghiệp vụ lõi |
| M4 | 28/10 | Kiểm thử và hồ sơ giai đoạn báo cáo |

Ngày kế hoạch không tự xác nhận ngày hoàn thành. Mỗi mốc cần đối chiếu với phiên bản tài liệu, Pull Request/commit, trạng thái Trello và kết quả chạy thử tương ứng.

## Rủi ro, chất lượng và thay đổi

Rủi ro chính gồm xung đột khi tích hợp mã, chậm đường găng, trùng lịch thi/vượt sĩ số, thay đổi phạm vi và phụ thuộc cá nhân. Sổ đăng ký rủi ro, quỹ dự phòng và biện pháp ứng phó nằm trong [PM-03](PM-03_Ke_hoach_quan_ly_rui_ro_Risk_Register.md). Chất lượng được kiểm soát qua review, build, kiểm thử nghiệp vụ và phân quyền trong [PM-05](PM-05_Ke_hoach_QA_QC_va_Kiem_soat_thay_doi.md). Mọi thay đổi phạm vi phải được ghi nhận cùng tác động đến kế hoạch.

## Tiêu chí nghiệm thu

Sản phẩm phải cho thấy các luồng nghiệp vụ cốt lõi hoạt động, dữ liệu được lưu đúng, phân quyền phù hợp và các ca kiểm thử trọng yếu đạt. Kết quả kiểm thử, thời điểm chạy và mã nguồn được kiểm tra phải được nêu rõ.
