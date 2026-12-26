# KẾ HOẠCH ƯỚC LƯỢNG NỖ LỰC (FPA, PERT) & DỰ TOÁN NGÂN SÁCH DỰ ÁN (COST BASELINE)
## HỆ THỐNG CRM QUẢN LÝ TUYỂN SINH VÀ ĐÀO TẠO TRUNG TÂM ANH NGỮ (EDUFLOW CRM)

---

### THÔNG TIN TỔNG QUAN TÀI LIỆU (DOCUMENT METADATA)

| Thuộc tính | Chi tiết định danh |
| :--- | :--- |
| **Mã tài liệu** | **PM-02** |
| **Tên tài liệu** | Kế hoạch Ước lượng Nỗ lực (FPA, PERT), Ma trận Story Points & Dự toán Ngân sách (Cost Baseline) |
| **Tên dự án** | Hệ thống CRM Quản lý Tuyển sinh và Đào tạo Trung tâm Anh ngữ (EduFlow CRM) |
| **Học phần** | Quản lý Dự án Phần mềm (Software Project Management) |
| **Đơn vị đào tạo** | Học viện Công nghệ Bưu chính Viễn thông (PTIT) - Khoa Công nghệ Thông tin |
| **Nhóm thực hiện** | Nhóm 8 |
| **Project Sponsor** | Giảng viên hướng dẫn học phần & Ban đánh giá chuyên môn |
| **Người thực hiện chính** | **Long Phạm** (`@longphm11`) - System Analyst (SA) & QA Lead |
| **Phối hợp & Phê duyệt** | **phong phạm** (`@phongphm2` / `phongg2905`) - Project Manager (Leader) |
| **Đồng kiểm thử** | **Minh Tâm** (`@tamminh6`) - Technical Architect & Frontend Lead |
| **Tiêu chuẩn đối sánh** | **PMBOK® Guide – 7th Edition (Planning & Measurement Domains)**, IFPUG CPM 4.3.1, Scrum Guide 2020, COCOMO II |
| **Phiên bản tài liệu** | **v2.0 (Ban hành v1.0 ngày 13/10/2026; bổ sung Re-baseline 5 Sprint ngày 27/12/2026)** |
| **Chu kỳ dự án** | Đường cơ sở v1.0: 8 tuần (`28/09 – 20/11/2026`) \| Re-baseline v2.0: 5 Sprint (`28/09 – 29/12/2026`) |

---

## 1. MỤC ĐÍCH & PHƯƠNG PHÁP LUẬN ƯỚC LƯỢNG (PURPOSE & METHODOLOGY)

### 1.1. Bối cảnh và Mục tiêu Định lượng
Trong quản trị dự án phần mềm theo tiêu chuẩn quốc tế **PMBOK 7th Edition**, việc ước lượng nỗ lực và dự toán ngân sách là tiền đề sống còn nhằm thiết lập **Đường cơ sở Chi phí (Cost Baseline)** và **Đường cơ sở Tiến độ (Schedule Baseline)**. Đối với dự án EduFlow CRM, việc định lượng nhằm giải quyết 3 mục tiêu cốt lõi:
1. **Khách quan hóa quy mô phần mềm (Software Sizing):** Không dựa trên cảm tính chủ quan mà sử dụng phương pháp chuẩn hóa quốc tế Function Point Analysis (FPA - IFPUG standard) để đo lường độ lớn nghiệp vụ từ góc nhìn người dùng cuối.
2. **Kiểm soát rủi ro các thuật toán phức tạp:** Áp dụng phương pháp ước lượng xác suất 3 điểm PERT (Program Evaluation and Review Technique) cho các tác vụ tiềm ẩn bẫy kỹ thuật (xung đột dữ liệu đa luồng, khóa chống trùng ca thi, thuật toán phân bổ sĩ số theo thời gian thực).
3. **Quy đổi nhịp nhàng giữa Quản trị Dự đoán và Thực thi Linh hoạt (Hybrid Mapping):** Ánh xạ điểm chức năng FPA sang Agile Story Points, tính toán vận tốc nhóm (Team Velocity) và phân bổ ngân sách theo từng Sprint.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│  MÔ HÌNH ƯỚC LƯỢNG ĐA TẦNG DỰ ÁN EDUFLOW CRM (MULTI-TIER ESTIMATION MODEL)             │
├───────────────────────┬────────────────────────┬───────────────────────────────────────┤
│ PHƯƠNG PHÁP FPA IFPUG │ THỐNG KÊ 3 ĐIỂM PERT   │ AGILE PLANNING POKER                  │
│ (Top-Down Functional) │ (Statistical Risky)    │ (Bottom-Up Sprint Execution)          │
├───────────────────────┼────────────────────────┼───────────────────────────────────────┤
│ Đo lường 5 thành phần:│ Ước lượng 4 thuật toán:│ Đánh giá 25 User Stories Baseline:    │
│ ILF, EIF, EI, EO, EQ  │ Optimistic (O)         │ Fibonacci Scale (1, 2, 3, 5, 8, 13)   │
│ Hệ số phức tạp VAF    │ Most Likely (M)        │ Quy đổi Story Point ➔ Giờ công        │
│ Quy đổi SLOC & MM     │ Pessimistic (P)        │ Đo lường Sprint Velocity              │
└───────────────────────┴────────────────────────┴───────────────────────────────────────┘
                                   │
                                   ▼
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   DỰ TOÁN NGÂN SÁCH CƠ SỞ (COST BASELINE & S-CURVE)                    │
│   Direct Labor Cost + Infrastructure & Tools + Contingency Reserve + Management Reserve│
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. PHÂN TÍCH ĐIỂM CHỨC NĂNG (FUNCTION POINT ANALYSIS - FPA IFPUG)

Phương pháp FPA đo lường kích thước phần mềm bằng cách định lượng các chức năng mà hệ thống cung cấp cho người dùng, độc lập hoàn toàn với công nghệ lập trình. Quy chuẩn tính toán tuân thủ hướng dẫn thực hành **IFPUG Counting Practices Manual 4.3.1**.

### 2.1. Nhận diện và Phân loại 5 Thành phần Chức năng (5 Function Types)

#### A. Nhóm Tệp Dữ liệu Nội bộ (Internal Logical Files - ILF)
ILF là các nhóm dữ liệu logic được duy trì và lưu trữ trực tiếp bên trong ranh giới ứng dụng EduFlow CRM:

| Mã ILF | Tên Tệp Logic Nội bộ | Bảng CSDL Tương ứng | Số loại phần tử dữ liệu (DET) | Số loại phần tử bản ghi (RET) | Mức độ phức tạp | Trọng số FP (IFPUG) |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| **ILF-01** | Quản lý Tài khoản & Phân quyền | `users`, `roles` | 12 | 2 | **Thấp (Low)** | 7 |
| **ILF-02** | Khách hàng Tiềm năng & Phễu Lead | `leads`, `lead_sources` | 18 | 2 | **Trung bình (Avg)** | 10 |
| **ILF-03** | Nhật ký Tương tác Chăm sóc Lead | `consultation_logs` | 9 | 1 | **Thấp (Low)** | 7 |
| **ILF-04** | Đợt thi & Ca thi Kiểm tra Đầu vào | `placement_tests` | 14 | 2 | **Trung bình (Avg)** | 10 |
| **ILF-05** | Kết quả Điểm thi 4 Kỹ năng & Nhận xét | `test_scores` | 22 | 3 | **Cao (High)** | 15 |
| **ILF-06** | Danh mục Khóa học & Lộ trình Đầu ra | `courses`, `target_bands` | 11 | 2 | **Thấp (Low)** | 7 |
| **ILF-07** | Lớp học, Thời khóa biểu & Giáo viên | `classes`, `rooms`, `schedules` | 24 | 3 | **Cao (High)** | 15 |
| **ILF-08** | Hồ sơ Ghi danh Học viên & Biên lai Học phí | `enrollments`, `payment_receipts` | 26 | 3 | **Cao (High)** | 15 |
| **ILF-09** | Bảng Dữ liệu Tổng hợp Báo cáo & Thống kê | `analytics_aggregates`, `kpi_cache` | 16 | 2 | **Trung bình (Avg)** | 10 |
| **TỔNG** | **9 Nhóm Tệp Dữ liệu Logic Nội bộ** | | | | | **96 FP** |

#### B. Nhóm Tệp Giao diện Ngoài (External Interface Files - EIF)
EIF là các nhóm dữ liệu logic được tham chiếu hoặc tích hợp từ hệ thống bên ngoài ranh giới ứng dụng:

| Mã EIF | Tên Tệp Giao diện Ngoài | Nguồn Gốc Dữ liệu | DET | RET | Mức độ phức tạp | Trọng số FP |
| :---: | :--- | :--- | :---: | :---: | :---: | :---: |
| **EIF-01** | Supabase Cloud Database & Auth Metadata | Dịch vụ Supabase Cloud Platform | 8 | 1 | **Thấp (Low)** | 5 |
| **EIF-02** | Dịch vụ Cổng Mail Gateway (SMTP OTP) | Máy chủ Mail SendGrid / Google SMTP | 6 | 1 | **Thấp (Low)** | 5 |
| **EIF-03** | Lưu trữ Tệp Trực tuyến (Cloud File Store) | Supabase Storage Bucket | 7 | 1 | **Thấp (Low)** | 5 |
| **TỔNG** | **3 Tệp Giao diện Ngoài** | | | | | **15 FP** |

#### C. Nhóm Giao dịch Nhập Dữ liệu Ngoài (External Inputs - EI)
EI là quá trình xử lý tiếp nhận dữ liệu từ bên ngoài ranh giới hệ thống để cập nhật vào các tệp ILF:

| Mã EI | Tên Luồng Giao dịch Nhập | Thuộc Use Case | FTR | DET | Độ phức tạp | Trọng số FP |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **EI-01** | Đăng ký & Tạo mới tài khoản nhân sự (RBAC) | UC-05 | 2 | 8 | **Trung bình (Avg)** | 4 |
| **EI-02** | Đổi mật khẩu cá nhân & Xác thực mã OTP | UC-05 | 1 | 5 | **Thấp (Low)** | 3 |
| **EI-03** | Tiếp nhận Lead mới & Kích hoạt quét trùng SĐT | UC-01 | 3 | 12 | **Cao (High)** | 6 |
| **EI-04** | Kéo thả đổi chặng phễu Pipeline Kanban | UC-01 | 2 | 7 | **Trung bình (Avg)** | 4 |
| **EI-05** | Ghi nhật ký tư vấn cuộc gọi & popup lý do trượt | UC-01 | 2 | 6 | **Thấp (Low)** | 3 |
| **EI-06** | Đặt lịch hẹn ca thi Placement Test | UC-02 | 3 | 11 | **Cao (High)** | 6 |
| **EI-07** | Điểm danh trạng thái thí sinh có mặt ca thi | UC-02 | 2 | 4 | **Thấp (Low)** | 3 |
| **EI-08** | Nhập bảng điểm 4 kỹ năng & Nhận xét năng lực | UC-02 | 3 | 16 | **Cao (High)** | 6 |
| **EI-09** | Tạo mới khóa học & Cấu hình dải điểm đầu vào | UC-03 | 2 | 9 | **Thấp (Low)** | 3 |
| **EI-10** | Mở lớp học mới, gán giáo viên & phân phòng | UC-03 | 3 | 14 | **Cao (High)** | 6 |
| **EI-11** | Wizard ghi danh học viên & xác nhận thu học phí | UC-03 | 3 | 15 | **Cao (High)** | 6 |
| **EI-12** | Chuyển đổi lớp học & xử lý bảo lưu/hoàn phí | UC-03 | 3 | 13 | **Cao (High)** | 6 |
| **TỔNG** | **12 Giao dịch Nhập Ngoài (EI)** | | | | | **56 FP** |

#### D. Nhóm Giao dịch Xuất Dữ liệu Ngoài (External Outputs - EO)
EO là quá trình gửi dữ liệu ra bên ngoài hệ thống với các bước xử lý logic toán học hoặc thuật toán dẫn xuất:

| Mã EO | Tên Luồng Giao dịch Xuất | Thuộc Use Case | FTR | DET | Độ phức tạp | Trọng số FP |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **EO-01** | Xuất Phiếu điểm Đánh giá Năng lực PDF Cambridge | UC-02 | 3 | 18 | **Cao (High)** | 7 |
| **EO-02** | Xuất Biên lai Thu tiền Học phí Điện tử | UC-03 | 2 | 12 | **Trung bình (Avg)** | 5 |
| **EO-03** | Xuất Báo cáo Doanh thu & Tuyển sinh Excel UTF-8 BOM | UC-04 | 3 | 22 | **Cao (High)** | 7 |
| **EO-04** | Bảng xếp hạng Thi đua Tư vấn viên (Sales Leaderboard) | UC-04 | 2 | 10 | **Trung bình (Avg)** | 5 |
| **EO-05** | Biểu đồ Phễu Chuyển đổi Tuyển sinh & Tỷ lệ Rơi rụng | UC-04 | 3 | 14 | **Cao (High)** | 7 |
| **EO-06** | Cảnh báo Quá tải Sức chứa Phòng học & Phòng thi | UC-02/03 | 2 | 8 | **Trung bình (Avg)** | 5 |
| **TỔNG** | **6 Giao dịch Xuất Ngoài (EO)** | | | | | **36 FP** |

#### E. Nhóm Giao dịch Truy vấn Dữ liệu Ngoài (External Inquiries - EQ)
EQ là quá trình người dùng gửi yêu cầu truy xuất dữ liệu trực tiếp tức thời không qua bước tính toán dẫn xuất:

| Mã EQ | Tên Giao dịch Truy vấn | Thuộc Use Case | FTR | DET | Độ phức tạp | Trọng số FP |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **EQ-01** | Xem bảng điều hướng Kanban Pipeline trực quan | UC-01 | 2 | 11 | **Trung bình (Avg)** | 4 |
| **EQ-02** | Quét kiểm tra trùng số điện thoại & email Lead tức thì | UC-01 | 3 | 6 | **Cao (High)** | 6 |
| **EQ-03** | Kiểm tra lịch trống giáo viên & phòng thi trực tuyến | UC-02 | 3 | 8 | **Cao (High)** | 6 |
| **EQ-04** | Xem chi tiết hồ sơ Lead & Dòng thời gian tương tác | UC-01 | 2 | 14 | **Thấp (Low)** | 3 |
| **EQ-05** | Tra cứu danh mục khóa học & lớp sắp mở | UC-03 | 2 | 10 | **Thấp (Low)** | 3 |
| **EQ-06** | Giám sát sĩ số thực tế & chỗ trống lớp học thời gian thực | UC-03 | 2 | 9 | **Trung bình (Avg)** | 4 |
| **EQ-07** | Tra cứu danh sách nhân sự, phân quyền vai trò RBAC | UC-05 | 2 | 8 | **Thấp (Low)** | 3 |
| **TỔNG** | **7 Giao dịch Truy vấn Ngoài (EQ)** | | | | | **29 FP** |

---

### 2.2. Tính Điểm Chức năng Chưa Hiệu chỉnh (Unadjusted Function Points - UFP)

$$UFP = \sum \text{ILF} + \sum \text{EIF} + \sum \text{EI} + \sum \text{EO} + \sum \text{EQ} = 96 + 15 + 56 + 36 + 29 = \mathbf{232 \text{ FP}}$$

---

### 2.3. Đánh giá 14 Đặc trưng Kỹ thuật Tổng quát (GSC) & Hệ số Phức tạp (VAF)

| STT | Đặc trưng Kỹ thuật Tổng quát (GSC) | Mức độ ảnh hưởng ($DI_i$) | Cơ sở đánh giá chi tiết trong EduFlow CRM |
| :---: | :--- | :---: | :--- |
| **1** | Truyền thông Dữ liệu (Data Communications) | **4** | Tương tác RESTful API JSON qua mạng WAN/Internet bảo mật SSL/TLS. |
| **2** | Xử lý Phân tán (Distributed Data Processing) | **3** | Phân tầng Client-Server độc lập: SPA Frontend trên Vite, API Node.js, DB Cloud Supabase. |
| **3** | Yêu cầu Hiệu năng (Performance Objectives) | **5** | Tiêu chuẩn NFR nghiêm ngặt: Tải trang $\le 1.5$s, độ trễ API $\le 200$ms, phản hồi tức thời. |
| **4** | Cấu hình Máy chủ Tải cao (Heavily Used Config) | **3** | Môi trường Cloud tài nguyên tối ưu, kiểm soát kết nối DB Connection Pool tối đa 20 clients. |
| **5** | Khối lượng Giao dịch (Transaction Rate) | **4** | Đội ngũ Sales kéo thả Kanban liên tục, cập nhật lead và nhật ký tư vấn cường độ cao. |
| **6** | Nhập liệu Trực tuyến (Online Data Entry) | **5** | 100% dữ liệu Lead, Điểm thi, Lớp học, Thu tiền đều nhập trực tiếp trên trình duyệt Web. |
| **7** | Hiệu quả Người dùng Cuối (End-User Efficiency) | **5** | Giao diện SaaS hiện đại, hỗ trợ kéo thả Kanban, Drilldown modal, tìm kiếm tức thì. |
| **8** | Cập nhật Trực tuyến (Online Update) | **4** | Cập nhật CSDL PostgreSQL ngay tức thời, khóa ràng buộc toàn vẹn ACID. |
| **9** | Xử lý Nghiệp vụ Phức tạp (Complex Processing) | **4** | Thuật toán quét trùng Lead, thuật toán phân lịch chống trùng 3 chiều, đối chiếu điểm thi gợi ý lớp. |
| **10** | Khả năng Tái sử dụng Mã nguồn (Reusability) | **4** | Hệ thống UI Component tái sử dụng (Design System), Repository Pattern và Auth Middleware RBAC. |
| **11** | Độ Thuận tiện Cài đặt (Installation Ease) | **2** | Ứng dụng Web chạy trên nền tảng Cloud (Vercel + Supabase), không cần cài đặt client. |
| **12** | Độ Thuận tiện Vận hành (Operational Ease) | **3** | Hỗ trợ sao lưu tự động trên Cloud Supabase, health-check endpoint `/api/health`, audit logs tập trung. |
| **13** | Hỗ trợ Đa Địa điểm (Multiple Sites) | **3** | Hệ thống sẵn sàng cho mô hình trung tâm Anh ngữ có từ 1 đến 3 chi nhánh cơ sở. |
| **14** | Tạo điều kiện Thay đổi (Facilitate Change) | **4** | Cấu trúc phân tầng linh hoạt, tài liệu API Swagger đầy đủ, dễ dàng mở rộng tính năng mới. |
| | **TỔNG MỨC ĐỘ ẢNH HƯỞNG (TDI = $\sum DI_i$)** | **48** | **TDI = 48 / 70 điểm tối đa** |

$$VAF = 0.65 + (0.01 \times TDI) = 0.65 + (0.01 \times 48) = \mathbf{1.13}$$

---

### 2.4. Điểm Chức năng Hiệu chỉnh (Adjusted Function Points - AFP)

$$AFP = UFP \times VAF = 232 \times 1.13 = 262.16 \approx \mathbf{262 \text{ FP}}$$

---

### 2.5. Quy đổi sang Dòng lệnh (SLOC) & Nỗ lực Man-Months

#### A. Quy đổi Kích thước Mã nguồn (Source Lines of Code - SLOC)
Theo cơ sở dữ liệu đối sánh quốc tế **QSM (Quantitative Software Management)** và nghiên cứu của **Capers Jones** cho ngăn xếp hiện đại (**TypeScript + React + Express.js + PostgreSQL**, hệ số **$48 \text{ SLOC / FP}$**):

$$\text{Tổng SLOC Dự kiến (Baseline v1.0)} = AFP \times 48 = 262 \times 48 = \mathbf{12,576 \text{ Dòng lệnh (SLOC)}}$$

> **Đối chiếu thực tế:** Giai đoạn MVP Sprint 1–3 đạt xấp xỉ **13,200 SLOC** (sai lệch $< 5\%$ so với FPA). Sau khi hoàn thiện các gói mở rộng CR-01..CR-04 (Sprint 4–5), quy mô mã nguồn thực tế toàn dự án đạt **~16,200 SLOC TypeScript/CSS**.

#### B. Quy đổi Nỗ lực Phát triển theo Mô hình COCOMO II
* Năng suất tiêu chuẩn công nghiệp: $14 \text{ FP / Man-Month}$ $\Rightarrow$ Nỗ lực lý thuyết $262 / 14 = 18.71 \text{ MM}$ (nếu viết thuần từ đầu không dùng framework/library).
* Với đội ngũ 3 sinh viên năm cuối (25 giờ/tuần $\times$ 8 tuần = 200 giờ/người $\times$ 3 người = **600 giờ công** = **3.75 Man-Months** ở Baseline v1.0; và **720 giờ công** = **4.50 Man-Months** ở Re-baseline v2.0), năng suất thực tế nhờ tái sử dụng React/Express/Design System đạt $\approx 69.8 \text{ FP/MM}$, hoàn toàn khả thi.

---

## 3. ƯỚC LƯỢNG 3 ĐIỂM PERT CHO CÁC THUẬT TOÁN THEN CHỐT (PERT 3-POINT ESTIMATION)

### 3.1. Công thức Toán học PERT
* **Thời gian kỳ vọng:** $T_e = \dfrac{O + 4M + P}{6}$  |  **Độ lệch chuẩn:** $\sigma = \dfrac{P - O}{6}$  |  **Phương sai:** $V = \sigma^2 = \left(\dfrac{P - O}{6}\right)^2$

### 3.2. Bảng Ước lượng Chi tiết 4 Thuật toán Cốt lõi (Baseline v1.0)

| Mã thuật toán | Tên Thuật toán & Bản chất Kỹ thuật | $O$ (giờ) | $M$ (giờ) | $P$ (giờ) | Thời gian Kỳ vọng $T_e$ (giờ) | Độ lệch chuẩn $\sigma$ (giờ) | Phương sai $V$ |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **ALG-01** | **Thuật toán Quét trùng & Phân giải Xung đột Lead Đa kênh (`BR-01`)**<br>*Chuẩn hóa Regex SĐT Việt Nam, truy vấn song song Index B-Tree, cảnh báo tức thì khi tạo Lead.* | 8.0 | 14.0 | 26.0 | **15.0** | **3.00** | 9.00 |
| **ALG-02** | **Thuật toán Khóa Phân bổ Ca thi, Chống trùng 3 Chiều (`BR-02`)**<br>*Kiểm tra giao nhau khung giờ (Interval Overlap), khóa dòng PostgreSQL `FOR UPDATE` chống trùng Phòng thi & Giáo viên chấm.* | 12.0 | 22.0 | 38.0 | **23.0** | **4.33** | 18.78 |
| **ALG-03** | **Thuật toán Phân tích Điểm thi 4 Kỹ năng & Gợi ý Khóa học (`BR-03`)**<br>*Tính Overall Band Score theo quy tắc làm tròn Cambridge IELTS (.25, .75), đối chiếu dải điểm khóa học đề xuất lộ trình.* | 10.0 | 18.0 | 32.0 | **19.0** | **3.67** | 13.44 |
| **ALG-04** | **Thuật toán Kiểm soát Sĩ số Trần, Khóa Ghi danh & Chuyển lớp (`BR-04`)**<br>*Giao dịch ACID kiểm tra `current_enrolled < max_capacity`, tự động đổi trạng thái `FULL`, hạch toán học phí & chuyển lớp an toàn.* | 14.0 | 24.0 | 40.0 | **25.0** | **4.33** | 18.78 |
| **TỔNG** | **Tổng chuỗi thuật toán cốt lõi trên đường găng kỹ thuật** | **44.0** | **78.0** | **136.0** | **82.0** | **7.75** | **60.00** |

### 3.3. Phân tích Thống kê Xác suất Hoàn thành
* **Tổng thời gian kỳ vọng:** $T_E = 82.0 \text{ giờ công}$  |  **Độ lệch chuẩn tổng hợp:** $\sigma_{\text{total}} = \sqrt{60.00} \approx 7.75 \text{ giờ}$.
* **Khoảng tin cậy 68.27% ($T_E \pm 1\sigma$):** $[74.25\text{h} \div 89.75\text{h}]$.
* **Khoảng tin cậy 95.45% ($T_E \pm 2\sigma$):** **$[66.50\text{h} \div 97.50\text{h}]$**.
* **Khoảng tin cậy 99.73% ($T_E \pm 3\sigma$):** $[58.75\text{h} \div 105.25\text{h}]$.

---

## 4. MA TRẬN PLANNING POKER STORY POINTS CHO TOÀN BỘ PRODUCT BACKLOG

### 4.1. Quy chuẩn Thang đo Fibonacci & Điểm Cơ sở
* Dãy Fibonacci tiêu chuẩn: $1, 2, 3, 5, 8, 13, 21$; 1 SP cơ sở tương đương tác vụ đơn giản như đổi mật khẩu (`FR-AUTH-04`).
* Tỷ lệ quy đổi chuẩn hóa từ năng lực Nhóm 8: **$\approx 2.61 \text{ giờ công / Story Point}$** ($600\text{h} / 230\text{ SP}$).

### 4.2. Bảng Phân rã Story Points Chi tiết (Baseline v1.0: 230 SP + Mở rộng v2.0: +46 SP = 276 SP)

#### SPRINT 1: Khởi tạo Dự án, Đặc tả Yêu cầu & Cấu trúc Dữ liệu Nền tảng (55 Story Points)
| Mã Tác vụ | Tên User Story / Công việc | Phụ trách | Complexity | Effort | Risk | Story Points |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `SP1-01` | Lập Bản Hiến chương Dự án `[CHARTER-01]` | Long / phong | Medium | Medium | Low | **5** |
| `SP1-02` | Kế hoạch Quản lý Tiến độ WBS & CPM `[PM-01]` | phong | High | High | Low | **8** |
| `SP1-03` | Kế hoạch Ước lượng Nỗ lực & Ngân sách `[PM-02]` | Long / phong | High | High | Medium | **8** |
| `SP1-04` | Khảo sát nghiệp vụ & Sơ đồ BPMN `[BA-01/02]` | Long | Medium | High | Low | **8** |
| `SP1-05` | Đặc tả yêu cầu phần mềm SRS chi tiết `[SRS-01]` | Long | High | High | Low | **8** |
| `SP1-06` | Mô hình hóa Actors & Kịch bản Use Case `[UML-01/02]` | Long | High | High | Low | **8** |
| `SP1-07` | Thiết kế Kiến trúc CSDL Conceptual & Physical `[DB-01/02]` | Minh Tâm / phong | High | High | Medium | **10** |
| **TỔNG** | **Sprint 1 Backlog Total** | | | | | **55 SP** |

#### SPRINT 2: Khung Kỹ thuật Nền tảng, UI/UX Design System & Auth RBAC (62 Story Points)
| Mã Tác vụ | Tên User Story / Công việc | Phụ trách | Complexity | Effort | Risk | Story Points |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `SP2-01` | UI/UX Design System & Interactive Prototype `[DES-01]` | Minh Tâm | High | High | Low | **8** |
| `SP2-02` | Khởi tạo Base Server Express & Supabase Cloud `[BE-01/INFRA-01]` | phong | Medium | High | Low | **8** |
| `SP2-03` | Khung Frontend AppShell, Navigation & Routing `[FE-01]` | Minh Tâm | Medium | High | Low | **8** |
| `SP2-04` | Module Xác thực JWT, OTP & RBAC Middleware `[BE-02/02B]` | phong / Long | High | High | Medium | **8** |
| `SP2-05` | Giao diện Đăng nhập, Đăng ký & Quên mật khẩu `[FE-02]` | Minh Tâm | Medium | Medium | Low | **5** |
| `SP2-06` | RESTful API Phân hệ Placement Test `[BE-04]` | phong / Long | High | High | Medium | **13** |
| `SP2-07` | Giao diện Lịch thi (Calendar View) & Điểm danh `[FE-04A]` | Long / phong | High | High | Medium | **12** |
| **TỔNG** | **Sprint 2 Backlog Total** | | | | | **62 SP** |

#### SPRINT 3: Phát triển Core Nghiệp vụ, Báo cáo Quản trị & Go-Live Cloud (68 Story Points)
| Mã Tác vụ | Tên User Story / Công việc | Phụ trách | Complexity | Effort | Risk | Story Points |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `SP3-01` | RESTful API Tuyển sinh & Kanban Lead Pipeline `[BE-03A/03B]` | Minh Tâm / phong | High | High | Medium | **10** |
| `SP3-02` | Bảng Kanban Kéo thả & Drawer Chăm sóc Lead `[FE-03A/03B]` | Minh Tâm | High | High | Medium | **13** |
| `SP3-03` | Form Chấm điểm 4 Kỹ năng & Xuất Phiếu điểm PDF `[FE-04B]` | phong | High | High | Low | **8** |
| `SP3-04` | RESTful API Khóa học, Lớp học & Xếp lớp tự động `[BE-05]` | phong | High | High | High | **13** |
| `SP3-05` | Giao diện Quản lý Khóa học & Xếp lớp `[FE-05A/05B]` | Minh Tâm | Medium | High | Low | **8** |
| `SP3-06` | RESTful API Báo cáo Doanh thu & Phễu Tuyển sinh `[BE-06]` | Long / phong | High | High | Low | **8** |
| `SP3-07` | Dashboard Báo cáo Doanh thu & Xuất Excel CSV `[FE-06]` | Long / phong | Medium | High | Low | **8** |
| **TỔNG** | **Sprint 3 Backlog Total** | | | | | **68 SP** |

#### SPRINT 4 (Baseline v1.0): Quản trị Nhân sự, Kiểm thử Tích hợp & Đóng gói Bàn giao (45 Story Points)
| Mã Tác vụ | Tên User Story / Công việc | Phụ trách | Complexity | Effort | Risk | Story Points |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| `SP4-01` | RESTful API Quản trị Tài khoản Nhân sự & RBAC `[BE-07]` | phong | Medium | Medium | Low | **5** |
| `SP4-02` | Giao diện Quản lý Đội ngũ Giảng viên & Phân quyền `[FE-07]` | Minh Tâm | Medium | High | Low | **8** |
| `SP4-03` | Bộ kịch bản Kiểm thử Tích hợp E2E & Vercel Prod `[TEST-01/INFRA-02]` | Long / phong | High | High | Medium | **13** |
| `SP4-04` | Soạn thảo Báo cáo Tổng kết Đồ án `[DOC-FINAL]` | Cả nhóm | High | High | Low | **11** |
| `SP4-05` | Slide Thuyết trình & Quay Video Demo `[DEMO-01]` | Cả nhóm | Medium | Medium | Low | **8** |
| **TỔNG** | **Baseline v1.0 Total (Sprint 1 – Sprint 4)** | | | | | **230 SP** |

#### GÓI MỞ RỘNG RE-BASELINE v2.0 (Phê duyệt qua `CR-01` → `CR-04` tại `PM-05`: +46 Story Points)
| Mã CR | Gói tính năng mở rộng (Sprint 4–5 thực tế đến 29/12/2026) | Thẻ Trello | Giờ công quy đổi | Story Points |
| :---: | :--- | :---: | :---: | :---: |
| `CR-01` | System Settings, Audit Logs, Frontend RBAC 4 vai trò, SaaS UI Redesign & Master-Detail Lớp học | `[BE-08]`, `[FE-08]` | 36.0 giờ | **14 SP** |
| `CR-02` | Ràng buộc `ENROLLED`-only, Phân công Giám khảo chấm Test chống trùng lịch dạy & Dashboard 4 vai trò | `[BE-08]`, `[FE-09]` | 28.0 giờ | **11 SP** |
| `CR-03` | Marketing ROI thực (`marketing_costs`), Revenue & KPI Drilldown Modal, Đặt lịch Test tại Lead & Luồng Duyệt Yêu cầu Nhập học (`enrollment_requests`) | `[BE-09]`, `[FE-09]` | 44.0 giờ | **17 SP** |
| `CR-04` | Re-baseline v2.0 đồng bộ Trello (`Nhóm 8`), hoàn thiện `PM-01..05` & Mốc Bảo vệ `29/12/2026` | `[PM-01..05]`, `[DEFENSE-01]` | 12.0 giờ | **4 SP** |
| **TỔNG** | **Tổng khối lượng Mở rộng CR (+46 SP) → Tổng Re-baseline v2.0** | **5 Sprint** | **720.0 giờ** | **276 SP** |

---

## 5. DỰ TOÁN NGÂN SÁCH DỰ ÁN & ĐƯỜNG CƠ SỞ CHI PHÍ (COST BASELINE)

### 5.1. Bảng Dự toán Chi tiết Các Hạng mục Chi phí (Baseline v1.0)

#### A. Chi phí Nhân sự Trực tiếp (Direct Labor Cost — Đơn giá định mức `60,000 VNĐ/giờ`, khớp `PM-03`)
| Thành viên | Vai trò Trách nhiệm | Giờ công (v1.0) | Đơn giá / giờ | Thành tiền Định mức | Thực chi Sinh viên |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **phong phạm** | Project Manager & Full-stack Engineer | 200 giờ | 60,000 VNĐ | 12,000,000 VNĐ | 0 VNĐ |
| **Long Phạm** | System Analyst & QA Lead Engineer | 200 giờ | 60,000 VNĐ | 12,000,000 VNĐ | 0 VNĐ |
| **Minh Tâm** | Technical Lead & Frontend Lead Engineer | 200 giờ | 60,000 VNĐ | 12,000,000 VNĐ | 0 VNĐ |
| **TỔNG CỘNG (A)** | **3 Thành viên Nòng cốt** | **600 giờ** | | **36,000,000 VNĐ** | **0 VNĐ** |

#### B. Chi phí Công cụ & Cơ sở Hạ tầng Kỹ thuật (Tools & Cloud Infrastructure)
| Khoản mục Hạ tầng | Đơn vị Cung cấp | Thông số Kỹ thuật | Giá trị Thị trường | Chi phí Thực tế |
| :--- | :--- | :--- | :---: | :---: |
| **Cloud Database** | Supabase Platform | PostgreSQL 17, 500MB Storage, 5GB Bandwidth | 750,000 VNĐ | **0 VNĐ** (Free Tier) |
| **Cloud Backend Serverless** | Vercel Serverless | Node.js Runtime, `/api/*` Routing | 600,000 VNĐ | **0 VNĐ** (Hobby Plan) |
| **Frontend CDN Hosting** | Vercel Edge Network | Global CDN, SSL tự động | 500,000 VNĐ | **0 VNĐ** (Hobby Plan) |
| **Thiết kế UI/UX** | Figma Professional | License giáo dục PTIT | 900,000 VNĐ | **0 VNĐ** (Student Plan) |
| **Tên miền Định danh** | Namecheap / GitHub | Domain quốc tế `.me` / `.tech` | 250,000 VNĐ | **0 VNĐ** (Student Pack) |
| **Quản trị Mã nguồn & CI** | GitHub Team | Repos & GitHub Actions | 1,000,000 VNĐ | **0 VNĐ** (GitHub Free) |
| **TỔNG CỘNG (B)** | | | **4,000,000 VNĐ** | **0 VNĐ** |

#### C. Chi phí Hành chính, Đóng gói Hồ sơ & Bảo vệ Đồ án
| Khoản mục Chi tiêu | Số lượng | Đơn giá | Thành tiền Thực chi |
| :--- | :---: | :---: | :---: |
| In ấn Báo cáo Tổng kết Đồ án bìa cứng mạ vàng (Word/PDF 80 trang) | 3 cuốn | 250,000 VNĐ | 750,000 VNĐ |
| In ấn Phiếu điểm mẫu, Bảng mã màu UI và Tài liệu tóm tắt (Executive Summary) | 5 bộ | 50,000 VNĐ | 250,000 VNĐ |
| Chuẩn bị phòng lab, máy chiếu & hậu cần buổi bảo vệ hội đồng | Trọn gói | 500,000 VNĐ | 500,000 VNĐ |
| **TỔNG CỘNG (C)** | | | **1,500,000 VNĐ** |

#### D. Quỹ Dự phòng Rủi ro (Contingency Reserve) & Dự phòng Quản trị (Management Reserve)
* **Quỹ dự phòng rủi ro kỹ thuật (`Contingency Reserve` — định lượng từ tổng $\sum \text{EMV}$ 12 rủi ro tại `PM-03`):** **75.0 giờ công = $4,500,000 \text{ VNĐ}$** (12.5% chi phí nhân sự trực tiếp).
* **Quỹ dự phòng quản trị (`Management Reserve` — khoảng 5% chi phí dự án):** **33.3 giờ công = $2,000,000 \text{ VNĐ}$** (thuộc quyền kiểm soát của Project Sponsor).

---

### 5.2. Bảng Tổng hợp Cơ cấu Ngân sách & Đường cơ sở Chi phí (Cost Baseline v1.0 & v2.0)

| Khoản mục Ngân sách | Giá trị Định mức (VNĐ) | Tỷ lệ (% Budget v1.0) | Tiền mặt Thực chi | Ghi chú Hạch toán |
| :--- | :---: | :---: | :---: | :--- |
| **1. Chi phí Nhân sự Trực tiếp (600h)** | 36,000,000 | 75.0% | 0 VNĐ | Công sức 3 thành viên đóng góp |
| **2. Cơ sở Hạ tầng Cloud & Công cụ** | 4,000,000 | 8.3% | 0 VNĐ | Tận dụng GitHub Student Pack / Free Tier |
| **3. Vật phẩm & Nghiệm thu (Admin)** | 1,500,000 | 3.1% | 1,500,000 VNĐ | Chi phí tiền mặt thực tế của nhóm |
| **4. Dự phòng Rủi ro (Contingency — EMV)** | 4,500,000 | 9.4% | 0 VNĐ | Khớp 100% $\sum \text{EMV}$ tại `PM-03` |
| **ĐƯỜNG CƠ SỞ CHI PHÍ (COST BASELINE / BAC v1.0)** | **46,000,000** | **95.8%** | **1,500,000 VNĐ** | **Baseline 4 Sprint (8 tuần)** |
| **5. Dự phòng Quản lý (Management Reserve)** | 2,000,000 | 4.2% | 0 VNĐ | Quyền phê duyệt của Sponsor |
| **TỔNG NGÂN SÁCH DỰ ÁN v1.0 (TOTAL BUDGET)** | **48,000,000** | **100.0%** | **1,500,000 VNĐ** | |
| *6. Bổ sung Mở rộng Phạm vi (`CR-01` → `CR-04`)* | *+7,200,000* | — | *0 VNĐ* | *+120h (+46 SP) Sprint 4–5 đến 29/12* |
| **ĐƯỜNG CƠ SỞ CHI PHÍ MỞ RỘNG (BAC v2.0 — 5 SPRINT)** | **53,200,000** | — | **1,500,000 VNĐ** | **Cơ sở đo lường EVM tổng thể tại `PM-04`** |

---

### 5.3. Bảng Phân bổ Ngân sách Tích lũy (Đường cong S-Curve: Baseline v1.0 & Re-baseline v2.0)

#### A. Đường cơ sở Kế hoạch 4 Sprint Ban đầu (`BAC v1.0 = 46,000,000 VNĐ`)
| Giai đoạn Dự án (v1.0) | Thời lượng | Ngân sách Kỳ (PV) | Tích lũy Kế hoạch (Cumulative PV) | Tỷ lệ (% BAC v1.0) |
| :--- | :---: | :---: | :---: | :---: |
| **Sprint 1:** Phân tích & Khảo sát | Tuần 1–2 | 11,000,000 VNĐ | 11,000,000 VNĐ | **23.9%** |
| **Sprint 2:** Thiết kế & Khung Base | Tuần 3–4 | 12,500,000 VNĐ | 23,500,000 VNĐ | **51.1%** |
| **Sprint 3:** Phát triển Core & Báo cáo | Tuần 5–6 | 14,000,000 VNĐ | 37,500,000 VNĐ | **81.5%** |
| **Sprint 4:** Kiểm thử & Đóng gói | Tuần 7–8 | 8,500,000 VNĐ | 46,000,000 VNĐ | **100.0%** |

#### B. Đường cơ sở Re-baseline 5 Sprint Thực tế (`BAC v2.0 = 53,200,000 VNĐ`, `28/09 – 29/12/2026`)
| Giai đoạn Dự án (v2.0) | Thời gian | Ngân sách Kỳ (PV) | Tích lũy Kế hoạch (Cumulative PV) | Tỷ lệ (% BAC v2.0) |
| :--- | :---: | :---: | :---: | :---: |
| **Sprint 1:** Khởi tạo, BA, SRS, UML, DB-01 | 28/09 – 04/10 | 11,000,000 VNĐ | 11,000,000 VNĐ | **20.7%** |
| **Sprint 2:** Cloud & Full-stack Core (`UC-01..05`) | 01/10 – 14/10 | 13,500,000 VNĐ | 24,500,000 VNĐ | **46.1%** |
| **Sprint 3:** PMBOK, `TEST-01` & Vercel Production | 15/10 – 08/11 | 13,000,000 VNĐ | 37,500,000 VNĐ | **70.5%** |
| **Sprint 4:** Nâng cao Vận hành (`CR-01`, `CR-02`) | 09/11 – 27/11 | 7,000,000 VNĐ | 44,500,000 VNĐ | **83.6%** |
| **Sprint 5:** Chuyên sâu (`CR-03`, `CR-04`) & Bảo vệ `29/12` | 28/11 – 29/12 | 8,700,000 VNĐ | **53,200,000 VNĐ** | **100.0%** |

---

## 6. QUY TRÌNH KIỂM SOÁT TIẾN ĐỘ & CHI PHÍ (COST & EFFORT CONTROL)

1. **Ngưỡng Cảnh báo Sai lệch Nỗ lực:** 🟢 Xanh ($\le \pm 5\%$), 🟡 Vàng ($\pm 5\% \div \pm 10\%$), 🔴 Đỏ ($> \pm 10\%$ — kích hoạt Contingency Reserve / Fast-tracking).
2. **Đồng bộ với Phân hệ Đo lường EVM (`[PM-04]`):** Đường cơ sở `BAC v1.0 = 46,000,000 VNĐ` và `BAC v2.0 = 53,200,000 VNĐ` là dữ liệu đầu vào trực tiếp để tính toán `PV, EV, AC, SV, CV, SPI, CPI, EAC, ETC, TCPI` tại [`docs/PM-04_Do_luong_hieu_suat_EVM_va_Agile_Metrics.md`](./PM-04_Do_luong_hieu_suat_EVM_va_Agile_Metrics.md).

---

## 7. KẾT LUẬN & PHÊ DUYỆT (DOCUMENT SIGNOFF)

| ĐẠI DIỆN PHÂN TÍCH HỆ THỐNG (SA / QA LEAD) | ĐẠI DIỆN QUẢN TRỊ DỰ ÁN (PROJECT MANAGER) |
| :---: | :---: |
| *(Đã ký duyệt)* | *(Đã ký duyệt)* |
| **Long Phạm** (`@longphm11`) | **phong phạm** (`@phongphm2`) |
| Duyệt v1.0: 13/10/2026 \| Cập nhật v2.0: 27/12/2026 | Duyệt v1.0: 13/10/2026 \| Cập nhật v2.0: 27/12/2026 |
