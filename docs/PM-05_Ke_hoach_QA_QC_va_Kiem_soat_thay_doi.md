# PM-05 — Chất lượng và kiểm soát thay đổi

## Phạm vi tài liệu

Đường cơ sở của tài liệu là **báo cáo 4 sprint, 28/09–28/10/2026**.

## Đảm bảo và kiểm soát chất lượng

QA tập trung vào quy trình: phát triển trên nhánh riêng, review Pull Request, biên dịch TypeScript, chuẩn hóa tài liệu và kiểm soát thay đổi. QC tập trung vào sản phẩm: kiểm thử API, luồng nghiệp vụ, phân quyền và ràng buộc dữ liệu. Điều kiện hoàn thành gồm đáp ứng tiêu chí nghiệm thu của gói WBS, không còn lỗi mức Critical hoặc Blocker và có kết quả kiểm thử phù hợp.

## Kết quả được báo cáo

Báo cáo môn học dẫn [TEST-01](TEST-01_Kich_ban_kiem_thu_tich_hop_va_Bao_cao_loi.md) với **52/52 test case đạt**, sáu lỗi được ghi nhận và khắc phục. Tám script kiểm thử được liệt kê với tổng **88 assertion**. Hai chỉ số đếm hai đối tượng khác nhau: test case được mô tả trong báo cáo và assertion trong script. Khi sử dụng làm bằng chứng nghiệm thu phiên bản cuối, cần ghi ngày chạy và mã commit của lần chạy mới nhất.

## Kiểm soát thay đổi phạm vi

Trong giai đoạn báo cáo, tài liệu đối chiếu ba sai lệch với baseline ban đầu: thay đổi cách xây dựng Design System; bổ sung vai trò giảng viên; bổ sung nhật ký hoạt động, cài đặt và thông báo. Báo cáo ghi nhận rằng việc lập Change Request bằng văn bản **chưa được thực hiện đầy đủ khi mã nguồn đi trước tài liệu**. Không mô tả các thay đổi này là đã qua quy trình phê duyệt đầy đủ nếu thiếu phiếu hoặc quyết định gốc.

Quy trình áp dụng cho thay đổi tiếp theo: ghi yêu cầu → đánh giá tác động đến phạm vi, tiến độ, công sức và rủi ro → người có thẩm quyền quyết định → cập nhật WBS, yêu cầu và bằng chứng kiểm thử.

## Bài học và giới hạn

Nhóm cần đồng bộ tài liệu với mã nguồn khi tích hợp, lưu bằng chứng review và kiểm thử tại mỗi mốc, ghi nhận giờ công nếu muốn dùng AC như số đo thực tế. Các kết quả coverage, hiệu năng và chống ghi đồng thời cần ghi rõ phạm vi, môi trường, thời điểm kiểm tra; không suy ra từ sự tồn tại của script.
