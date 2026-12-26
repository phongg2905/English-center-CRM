# KẾ HOẠCH QUẢN LÝ TIẾN ĐỘ, PHÂN RÃ CÔNG VIỆC (WBS) & TIẾN ĐỘ ĐƯỜNG GĂNG (CPM)
## HỆ THỐNG CRM QUẢN LÝ TUYỂN SINH VÀ ĐÀO TẠO TRUNG TÂM ANH NGỮ (EDUFLOW CRM)

---

### THÔNG TIN TỔNG QUAN TÀI LIỆU (DOCUMENT METADATA)

| Thuộc tính | Chi tiết định danh |
| :--- | :--- |
| **Mã tài liệu** | **PM-01** |
| **Tên tài liệu** | Kế hoạch Quản lý Tiến độ, Cấu trúc Phân rã Công việc (WBS) & Phân tích Đường găng (CPM) |
| **Tên dự án** | Hệ thống CRM Quản lý Tuyển sinh và Đào tạo Trung tâm Anh ngữ (EduFlow CRM) |
| **Học phần** | Quản lý Dự án Phần mềm (Software Project Management) |
| **Đơn vị đào tạo** | Học viện Công nghệ Bưu chính Viễn thông (PTIT) - Khoa Công nghệ Thông tin |
| **Nhóm thực hiện** | Nhóm 8 |
| **Project Sponsor** | Giảng viên hướng dẫn học phần & Ban đánh giá chuyên môn |
| **Project Manager (Leader)** | **phong phạm** (`@phongphm2` / `phongg2905`) |
| **Đội ngũ nòng cốt** | **Long Phạm** (`@longphm11`) - System Analyst, QA Lead & Full-stack Engineer<br>**Minh Tâm** (`@tamminh6`) - Technical Architect & Frontend Lead |
| **Tiêu chuẩn đối sánh** | **PMBOK® Guide – 7th Edition (Planning Performance Domain)** & Scrum Guide 2020 |
| **Phiên bản tài liệu** | **v2.0 (Cập nhật Re-baseline 5 Sprint đồng bộ tiến độ thực tế & ngày bảo vệ 29/12/2026)** |
| **Ngày cập nhật** | 27/12/2026 |
| **Đường cơ sở ban đầu (v1.0)** | 8 tuần (40 ngày làm việc: `28/09/2026 – 20/11/2026`, 4 Sprint MVP) |
| **Chu kỳ thực tế (v2.0)** | 13 tuần (`28/09/2026 – 29/12/2026`, **5 Sprint**, bảo vệ chính thức ngày **29/12/2026**) |

---

## 1. PHƯƠNG PHÁP QUẢN LÝ TIẾN ĐỘ (SCHEDULE MANAGEMENT APPROACH)

### 1.1. Mô hình Tiếp cận Phát triển Lai (Hybrid Development Approach)
Dự án áp dụng mô hình phát triển **Hybrid (Lai)** theo khuyến nghị của PMBOK® Guide – 7th Edition:
* **Khung Quản trị Cấp cao (Predictive / Governance Layer):** Thiết lập các Cột mốc Nghiệm thu cố định (Milestone Gates M1 $\rightarrow$ M5), đường cơ sở tiến độ (Schedule Baseline), kiểm soát thay đổi qua Change Control Board (`PM-05`) và quản trị rủi ro trên đường găng (Critical Path).
* **Khung Thực thi Tác vụ (Adaptive / Agile Layer):** Chia nhỏ chu kỳ thực thi thành **5 Sprint** liên hoàn trên bảng Kanban trực quan Trello (`Nhóm 8`), kết hợp giao ban nhanh (Daily Standup 15 phút), Sprint Planning, Sprint Review và Sprint Retrospective ở cuối mỗi Sprint.

> **Ghi chú Re-baseline v1.0 $\rightarrow$ v2.0:** Nhờ áp dụng kỹ thuật nén tiến độ **Fast-Tracking** ở Sprint 1–2, toàn bộ phạm vi MVP ban đầu (`UC-01` đến `UC-05`, kiểm thử tích hợp `TEST-01` và triển khai Cloud Vercel/Supabase) đã hoàn tất sớm vào **08/11/2026** (vượt mốc M3 dự kiến `20/11/2026`). Trong giai đoạn chờ lịch bảo vệ học kỳ chính thức (**29/12/2026**), nhóm đã trình duyệt qua quy trình Kiểm soát Thay đổi (`CR-01` $\rightarrow$ `CR-04` tại [`PM-05`](./PM-05_Ke_hoach_QA_QC_va_Kiem_soat_thay_doi.md)) để bổ sung **Sprint 4 & Sprint 5** nhằm hoàn thiện trải nghiệm SaaS thực tế (Audit Logs, Phân công giám khảo chống trùng lịch dạy, Marketing ROI thực tế, Dashboard Drilldown 4 vai trò và Luồng Yêu cầu Nhập học – Giáo vụ Duyệt xếp lớp).

```
┌─────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                        VÒNG ĐỜI DỰ ÁN LAI 5 SPRINT (28/09/2026 – 29/12/2026)                        │
├──────────────────┬──────────────────┬──────────────────┬──────────────────┬─────────────────────────┤
│ SPRINT 1         │ SPRINT 2         │ SPRINT 3         │ SPRINT 4 (CR1-2) │ SPRINT 5 (CR3-4 & Final)│
│ 28/09 – 04/10    │ 01/10 – 14/10    │ 15/10 – 08/11    │ 09/11 – 27/11    │ 28/11 – 29/12           │
│ Khảo sát, BA,    │ Hạ tầng Cloud &  │ Quản trị PMBOK,  │ RBAC FE, Audit,  │ ROI Marketing, Drilldown│
│ SRS, UML, UI/DB  │ Full-stack UC1-5 │ TEST-01 & Vercel │ SaaS UI, Giámkhảo│ Duyệt Nhập học & Bảo vệ │
├──────────────────┼──────────────────┼──────────────────┼──────────────────┼─────────────────────────┤
│ M1: DUYỆT ĐẶC TẢ │ M2: CORE FULLSTK │ M3: GO-LIVE CLOUD│ M4: NÂNG CAO V/H │ M5: BẢO VỆ (29/12/2026) │
└──────────────────┴──────────────────┴──────────────────┴──────────────────┴─────────────────────────┘
```

### 1.2. Đơn vị Quy ước và Quy tắc Lập Lịch
* **Đường cơ sở v1.0 (Baseline):** 8 tuần $\times$ 5 ngày làm việc = **40 ngày làm việc (Working Days)**; tổng nỗ lực trực tiếp 600 giờ công + 75 giờ dự phòng (`PM-02`).
* **Chu kỳ thực tế v2.0 (5 Sprint):** 13 tuần lịch (`28/09/2026 – 29/12/2026`), bao gồm 65 ngày làm việc tiêu chuẩn; tổng nỗ lực mở rộng 720 giờ kế hoạch (thực chi 728 giờ tính đến `27/12/2026`, theo dõi tại [`PM-04`](./PM-04_Do_luong_hieu_suat_EVM_va_Agile_Metrics.md)).
* **Cơ chế đồng bộ:** Mọi mã WBS và mã tác vụ được ánh xạ 1-1 giữa thư mục `docs/`, lịch sử GitHub PR/Commit và bảng Trello `Nhóm 8`.

---

## 2. BẢNG ÁNH XẠ CẤU TRÚC PHÂN CẤP WBS & MÃ ĐỊNH DANH TÁC VỤ (WBS MAPPING TABLE)

| Mã WBS (PMI) | Mã Tác vụ Trello | Tên Gói công việc / Sản phẩm bàn giao | Phụ trách chính (RACI) | Sprint | Thời gian Thực tế | Trạng thái (`27/12`) |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| **1.1.1** | `[CHARTER-01]` | Bản Hiến chương Dự án Phần mềm (Project Charter) | phong phạm (**A/R**) | Sprint 1 | 28/09 – 03/10 | ✅ Done |
| **1.1.2** | `[PM-01]` | Kế hoạch Quản lý Tiến độ, Phân rã WBS & Đường găng CPM (v1.0 & v2.0) | phong phạm (**A/R**) | Sprint 1 / 5 | 04/10 – 10/10 | ✅ Done |
| **1.1.3** | `[PM-02]` | Ước lượng Nỗ lực (FPA, PERT, Planning Poker) & Dự toán Ngân sách | Long Phạm (**R**) / phong phạm (**A**) | Sprint 2 | 10/10 – 14/10 | ✅ Done |
| **1.1.4** | `[PM-03]` | Kế hoạch Quản lý Rủi ro, RBS & Bảng nhật ký Risk Register (EMV) | Long Phạm (**R**) / phong phạm (**A**) | Sprint 3 | 15/10 – 24/10 | ✅ Done |
| **1.1.5** | `[PM-04]` | Đo lường Hiệu suất Dự án (EVM, Burndown, CFD & Velocity) | phong phạm (**A/R**) | Sprint 3 / 5 | 28/10 – 08/11 | ✅ Done |
| **1.1.6** | `[PM-05]` | Kế hoạch Đảm bảo Chất lượng (QA/QC, CoQ, DoR/DoD) & Kiểm soát Thay đổi | Minh Tâm (**R**) / phong phạm (**A**) | Sprint 3 | 18/10 – 22/10 | ✅ Done |
| **1.2.1** | `[BA-01]` | Khảo sát quy trình nghiệp vụ & Xác định điểm nghẽn | phong phạm (**A/R**) | Sprint 1 | 28/09 – 28/09 | ✅ Done |
| **1.2.2** | `[BA-02]` | Sơ đồ quy trình nghiệp vụ tổng quan BPMN 2.0 | Long Phạm (**R**) / phong phạm (**A**) | Sprint 1 | 29/09 – 30/09 | ✅ Done |
| **1.2.3** | `[SRS-01]` | Đặc tả yêu cầu phần mềm chi tiết (FR & NFR Matrix) | Long Phạm (**R**) / phong phạm (**A**) | Sprint 1 | 28/09 – 29/09 | ✅ Done |
| **1.2.4** | `[UML-01]` | Xác định Actors & Sơ đồ Use Case tổng quan | Minh Tâm (**R**) / phong phạm (**A**) | Sprint 1 | 29/09 – 29/09 | ✅ Done |
| **1.2.5** | `[UML-02]` | Đặc tả kịch bản Use Case chi tiết cho các luồng chính | phong phạm (**A/R**) | Sprint 1 | 29/09 – 30/09 | ✅ Done |
| **1.3.1** | `[DES-01]` | Thiết kế UI/UX Design System & Interactive Web Prototype | phong phạm (**A/R**) / Minh Tâm (**R**) | Sprint 1 | 29/09 – 30/09 | ✅ Done |
| **1.3.2** | `[DB-01]` | Từ điển dữ liệu (Data Dictionary) & Conceptual ERD | Minh Tâm (**R**) / phong phạm (**A**) | Sprint 1 | 29/09 – 29/09 | ✅ Done |
| **1.3.3** | `[DB-02]` | Lược đồ CSDL Vật lý & Script DDL PostgreSQL | Minh Tâm (**R**) / phong phạm (**A**) | Sprint 2 | 30/09 – 30/09 | ✅ Done |
| **1.3.4** | `[INFRA-01]` | Hạ tầng Cloud Database (Supabase PostgreSQL) & Quản trị `.env` | phong phạm (**A/R**) | Sprint 2 | 01/10 – 03/10 | ✅ Done |
| **1.3.5** | `[BE-01/02/02B]` | Base Server Express TS, JWT Auth, RBAC Middleware & Quên mật khẩu OTP | Long Phạm (**R**) / Minh Tâm (**R**) | Sprint 2 | 30/09 – 03/10 | ✅ Done |
| **1.3.6** | `[FE-01/02]` | Base Frontend Vite React TS, Design System & Màn hình Auth/AppShell | phong phạm (**A/R**) | Sprint 2 | 01/10 – 03/10 | ✅ Done |
| **1.4.1** | `[BE/FE-03A,03B]` | Phân hệ Tuyển sinh, Chống trùng SĐT & Kanban Pipeline 5 bước (`UC-01`) | Minh Tâm (**R**) / phong phạm (**A**) | Sprint 2 | 02/10 – 05/10 | ✅ Done |
| **1.4.2** | `[BE/FE-04A,04B]` | Phân hệ Ca thi, Đặt lịch, Điểm danh & Chấm điểm 4 kỹ năng (`UC-02`) | Long Phạm (**R**) / phong phạm (**A**) | Sprint 2 | 03/10 – 05/10 | ✅ Done |
| **1.4.3** | `[BE/FE-05A,05B]` | Phân hệ Khóa học, Lớp học, Khóa sĩ số trần & Thu học phí (`UC-03`) | phong phạm (**R**) / Minh Tâm (**R**) | Sprint 2 | 04/10 – 11/10 | ✅ Done |
| **1.4.4** | `[BE/FE-06]` | Phân hệ Báo cáo Thống kê Tuyển sinh, Doanh thu & Xuất Excel (`UC-04`) | Long Phạm (**R**) / phong phạm (**A**) | Sprint 2 | 06/10 – 11/10 | ✅ Done |
| **1.4.5** | `[BE/FE-07]` | Phân hệ Quản trị Nhân sự, Giảng viên & Phân quyền RBAC (`UC-05`) | phong phạm (**A/R**) | Sprint 2 | 08/10 – 10/10 | ✅ Done |
| **1.5.1** | `[TEST-01]` | Kiểm thử Tích hợp E2E (88 assertions / 8 scripts), RBAC & Báo cáo lỗi | Long Phạm (**R**) / Cả nhóm | Sprint 3 | 22/10 – 27/10 | ✅ Done |
| **1.5.2** | `[INFRA-02]` | Triển khai Unified Vercel Serverless, Swagger CDN & Quality Compliance | phong phạm (**A/R**) | Sprint 3 | 28/10 – 01/11 | ✅ Done |
| **1.6.1** | `[BE-08]` | Cài đặt Trung tâm (Settings), Audit Logs & Giám khảo chấm Test chống trùng lịch | phong phạm (**R**) / Long Phạm (**R**) | Sprint 4 | 25/10 – 27/11 | ✅ Done |
| **1.6.2** | `[FE-08]` | RBAC Frontend 4 Vai trò, Hồ sơ Cá nhân, SaaS UI Redesign & Master-Detail Lớp | Minh Tâm (**R**) / phong phạm (**R**) | Sprint 4 | 26/10 – 21/11 | ✅ Done |
| **1.6.3** | `[BE-09]` | Marketing Costs & ROI thực tế, Revenue Drilldown & Duyệt Yêu cầu Nhập học | Long Phạm (**R**) / phong phạm (**A**) | Sprint 5 | 10/12 – 20/12 | ✅ Done |
| **1.6.4** | `[FE-09]` | Tổng quan 4 Vai trò, Modal Drilldown & UI Đăng ký Nhập học – Giáo vụ Duyệt | Long Phạm (**R**) / Minh Tâm (**R**) | Sprint 5 | 22/11 – 20/12 | ✅ Done |
| **1.7.1** | `[DOC-FINAL]` | Soạn thảo Báo cáo Tổng kết Đồ án & Đánh giá Đóng góp Thành viên | phong phạm (**A/R**) / Cả nhóm | Sprint 5 | 21/12 – 28/12 | 🔍 Review |
| **1.7.2** | `[DEMO-01]` | Thiết kế Slide Thuyết trình Bảo vệ & Quay Video Demo Thực tế | Cả nhóm (Nhóm 8) | Sprint 5 | 26/12 – 28/12 | 🔄 In Progress |
| **1.7.3** | `[DEFENSE-01]` | **Bảo vệ Đồ án Chính thức trước Hội đồng Giảng viên PTIT** | **Cả nhóm (Nhóm 8)** | Sprint 5 | **29/12/2026** | 📋 Todo |

---

## 3. CẤU TRÚC PHÂN RÃ CÔNG VIỆC WBS 4 CẤP ĐỘ (HIERARCHICAL WBS TREE - v2.0)

```
1.0 DỰ ÁN EDUFLOW CRM (5 SPRINT: 28/09/2026 – 29/12/2026)
│
├── 1.1 Khởi tạo & Quản trị Dự án theo PMBOK 7th Edition
│   ├── 1.1.1 Bản Hiến chương Dự án [CHARTER-01]
│   ├── 1.1.2 Kế hoạch Quản lý Tiến độ, WBS & CPM [PM-01]
│   ├── 1.1.3 Ước lượng Nỗ lực (FPA, PERT, Planning Poker) & Ngân sách [PM-02]
│   ├── 1.1.4 Kế hoạch Quản lý Rủi ro, RBS & Risk Register [PM-03]
│   ├── 1.1.5 Đo lường Hiệu suất EVM & Agile Metrics [PM-04]
│   └── 1.1.6 Kế hoạch QA/QC, CoQ & Kiểm soát Thay đổi [PM-05]
│
├── 1.2 Sprint 1: Khảo sát, Phân tích Nghiệp vụ & Đặc tả (28/09 – 04/10)
│   ├── 1.2.1 Khảo sát thực trạng & Điểm nghẽn [BA-01]
│   ├── 1.2.2 Mô hình hóa quy trình BPMN 2.0 [BA-02]
│   ├── 1.2.3 Đặc tả yêu cầu phần mềm FR/NFR [SRS-01]
│   ├── 1.2.4 Actors & Sơ đồ Use Case tổng quan [UML-01]
│   └── 1.2.5 Đặc tả kịch bản Use Case chi tiết [UML-02]
│
├── 1.3 Sprint 1–2: Thiết kế Kiến trúc, Hạ tầng Cloud & Khung Nền tảng (29/09 – 03/10)
│   ├── 1.3.1 UI/UX Design System & Interactive Prototype [DES-01]
│   ├── 1.3.2 Từ điển Dữ liệu & Conceptual ERD [DB-01]
│   ├── 1.3.3 Physical Schema & DDL PostgreSQL [DB-02]
│   ├── 1.3.4 Cloud Database Supabase & Quản trị .env [INFRA-01]
│   ├── 1.3.5 Base Backend API, Auth JWT, RBAC & OTP [BE-01, BE-02, BE-02B]
│   └── 1.3.6 Base Frontend AppShell & Auth Flows [FE-01, FE-02]
│
├── 1.4 Sprint 2: Phát triển Full-stack 5 Use Case Cốt lõi (02/10 – 14/10)
│   ├── 1.4.1 Tuyển sinh, Chống trùng SĐT & Lead Kanban [BE/FE-03A, 03B] (UC-01)
│   ├── 1.4.2 Lịch thi, Điểm danh, Chấm điểm 4 kỹ năng & Gợi ý khóa [BE/FE-04A, 04B] (UC-02)
│   ├── 1.4.3 Khóa học, Lớp học, Khóa sĩ số trần & Thu học phí [BE/FE-05A, 05B] (UC-03)
│   ├── 1.4.4 Báo cáo Doanh thu, Phễu tuyển sinh & Xuất Excel [BE/FE-06] (UC-04)
│   └── 1.4.5 Quản trị Nhân sự, Giảng viên & Phân quyền RBAC [BE/FE-07] (UC-05)
│
├── 1.5 Sprint 3: Kiểm thử Tích hợp & Triển khai Production (15/10 – 08/11)
│   ├── 1.5.1 Kiểm thử E2E (88 Assertions), Bảo mật RBAC & Báo cáo lỗi [TEST-01]
│   └── 1.5.2 Unified Vercel Serverless, Swagger CDN & Quality Compliance [INFRA-02]
│
├── 1.6 Sprint 4–5: Nâng cấp Vận hành Chuyên sâu theo CR-01..CR-04 (09/11 – 20/12)
│   ├── 1.6.1 System Settings, Audit Logs & Phân công Giám khảo chống trùng lịch [BE-08]
│   ├── 1.6.2 Frontend RBAC 4 vai trò, SaaS UI Redesign & Master-Detail Lớp học [FE-08]
│   ├── 1.6.3 Marketing Costs/ROI thực tế, Revenue Drilldown & Duyệt Nhập học [BE-09]
│   └── 1.6.4 Dashboard 4 vai trò, Modal Drilldown & UI Yêu cầu Nhập học [FE-09]
│
└── 1.7 Sprint 5: Đóng gói Hồ sơ & Bảo vệ Chính thức (21/12 – 29/12)
    ├── 1.7.1 Tổng hợp Báo cáo Đồ án & Đánh giá Đóng góp [DOC-FINAL]
    ├── 1.7.2 Thiết kế Slide Thuyết trình & Quay Video Demo [DEMO-01]
    └── 1.7.3 Bảo vệ Chính thức trước Hội đồng Giảng viên [DEFENSE-01] (29/12/2026)
```

---

## 4. TỪ ĐIỂN WBS (WBS DICTIONARY)

* **WBS 1.1 (`CHARTER-01`, `PM-01` $\rightarrow$ `PM-05`):** Bộ 6 tài liệu quản trị chuẩn PMBOK 7th Edition làm khung quản trị xuyên suốt từ khởi tạo, lập kế hoạch, ước lượng FPA/PERT, quản trị rủi ro EMV, đo lường EVM đến kiểm soát QA/QC & Change Control.
* **WBS 1.2 (`BA-01`, `BA-02`, `SRS-01`, `UML-01`, `UML-02`):** Bộ hồ sơ phân tích yêu cầu nghiệp vụ trung tâm Anh ngữ với 40 yêu cầu chức năng/phi chức năng phân loại MoSCoW, sơ đồ BPMN 3 phân làn và đặc tả Use Case đầy đủ.
* **WBS 1.3 (`DES-01`, `DB-01`, `DB-02`, `INFRA-01`, `BE/FE-01..02`):** Nền tảng kỹ thuật đồng bộ: Supabase PostgreSQL 17 Cloud (TLS/SSL Pooler), Express TypeScript RESTful API + JWT/bcrypt, React 19 + Vite + TypeScript Design System.
* **WBS 1.4 (`BE/FE-03..07`):** 5 phân hệ nghiệp vụ hạt nhân (`UC-01` $\rightarrow$ `UC-05`) đảm bảo toàn vẹn ACID, chống trùng SĐT (`BR-01`), bắt buộc lý do hủy (`BR-02`), chống trùng lịch thi (`BR-03`), khóa sĩ số trần 15 học viên (`BR-04`).
* **WBS 1.5 (`TEST-01`, `INFRA-02`):** 08 bộ kịch bản kiểm thử tự động (88 assertions đạt 100% Pass), che mờ SĐT theo quyền, và triển khai thực tế trên Vercel Serverless + Swagger UI CDN.
* **WBS 1.6 (`BE-08`, `FE-08`, `BE-09`, `FE-09`):** Các gói nâng cấp thực chiến được phê duyệt qua `CR-01` $\rightarrow$ `CR-04`: Nhật ký hoạt động (`audit_logs`), phân công giám khảo phát hiện trùng lịch dạy, tái thiết kế giao diện SaaS & Master-Detail, đo lường ROI Marketing thực (`marketing_costs`), Drilldown dữ liệu trực tiếp trên Dashboard và luồng bàn giao `SALES` $\rightarrow$ `ACADEMIC` duyệt xếp lớp (`enrollment_requests`).
* **WBS 1.7 (`DOC-FINAL`, `DEMO-01`, `DEFENSE-01`):** Hồ sơ nộp đồ án, slide thuyết trình, video demo 4 vai trò và buổi bảo vệ chính thức ngày **29/12/2026**.

---

## 5. SƠ ĐỒ MẠNG DỰ ÁN (PROJECT NETWORK DIAGRAM - PDM)

```mermaid
graph LR
    %% Sprint 1
    S1A["1.1.1-1.2.1: CHARTER & BA-01<br/>Dur: 2d"] --> S1B["1.2.2-1.2.3: BA-02 & SRS-01<br/>Dur: 2d"]
    S1B --> S1C["1.2.4-1.2.5: UML-01 & UML-02<br/>Dur: 2d"]
    S1C --> M1{{"M1: DUYỆT ĐẶC TẢ<br/>(04/10/2026)"}}

    %% Sprint 2
    M1 --> S2A["1.3.1: DES-01 & FE-01/02<br/>Dur: 4d"]
    M1 --> S2B["1.3.2-1.3.4: DB-01/02 & INFRA-01<br/>Dur: 4d"]
    S2B --> S2C["1.3.5: BE-01/02/02B<br/>Dur: 3d"]
    S2C --> S2D["1.4.1-1.4.5: Core UC-01..UC-05<br/>Dur: 8d"]
    S2A --> S2D
    S2D --> M2{{"M2: CORE FULL-STACK<br/>(14/10/2026)"}}

    %% Sprint 3
    M2 --> S3A["1.1.4-1.1.6: PM-03/04/05<br/>Dur: 8d"]
    M2 --> S3B["1.5.1: TEST-01 (E2E & RBAC)<br/>Dur: 6d"]
    S3B --> S3C["1.5.2: INFRA-02 (Vercel Prod)<br/>Dur: 5d"]
    S3A --> M3{{"M3: GO-LIVE CLOUD<br/>(08/11/2026)"}}
    S3C --> M3

    %% Sprint 4
    M3 --> S4A["1.6.1: BE-08 (Audit, Examiner)<br/>Dur: 10d"]
    M3 --> S4B["1.6.2: FE-08 (SaaS UI, Master-Detail)<br/>Dur: 9d"]
    S4A --> M4{{"M4: NÂNG CAO VẬN HÀNH<br/>(27/11/2026)"}}
    S4B --> M4

    %% Sprint 5
    M4 --> S5A["1.6.3: BE-09 (ROI, Enrollment Req)<br/>Dur: 10d"]
    M4 --> S5B["1.6.4: FE-09 (4-Role Dash, Approval)<br/>Dur: 12d"]
    S5A --> S5C["1.7.1: DOC-FINAL (Review)<br/>Dur: 5d"]
    S5B --> S5C
    S5C --> S5D["1.7.2: DEMO-01 (Slide & Video)<br/>Dur: 3d"]
    S5D --> M5{{"M5: BẢO VỆ ĐỒ ÁN<br/>(29/12/2026)"}}

    classDef critical fill:#e11d48,stroke:#881337,stroke-width:2px,color:#fff;
    classDef noncritical fill:#2563eb,stroke:#1e3a8a,stroke-width:2px,color:#fff;
    classDef milestone fill:#f59e0b,stroke:#92400e,stroke-width:2px,color:#000;

    class S1A,S1B,S1C,S2B,S2C,S2D,S3B,S3C,S4A,S5B,S5C,S5D critical;
    class S2A,S3A,S4B,S5A noncritical;
    class M1,M2,M3,M4,M5 milestone;
```

---

## 6. PHÂN TÍCH ĐƯỜNG GĂNG (CRITICAL PATH METHOD - CPM)

### 6.1. Bảng Thông số Đường găng (Chu kỳ Thực tế 5 Sprint — 65 Ngày làm việc)
Quy ước tính toán chuẩn PMI: $EF = ES + D$, $LS = LF - D$, $TF = LS - ES$, $FF = \min(ES_{\text{successors}}) - EF$.

| Mã Gói | Gói công việc | Tiền nhiệm | Thời lượng ($D$) | ES | EF | LS | LF | Total Float ($TF$) | Free Float ($FF$) | Trạng thái Đường găng |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **G1** | `CHARTER-01` & `BA-01` | — | 2 ngày | 0 | 2 | 0 | 2 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G2** | `BA-02` & `SRS-01` | G1 | 2 ngày | 2 | 4 | 2 | 4 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G3** | `UML-01` & `UML-02` | G2 | 2 ngày | 4 | 6 | 4 | 6 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G4** | `DES-01` & `FE-01/02` | G3 | 4 ngày | 6 | 10 | 9 | 13 | **3 ngày** | 3 ngày | Không găng (Có Float) |
| **G5** | `DB-01/02` & `INFRA-01` | G3 | 4 ngày | 6 | 10 | 6 | 10 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G6** | `BE-01/02/02B` (Auth/RBAC) | G5 | 3 ngày | 10 | 13 | 10 | 13 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G7** | Core `UC-01..UC-05` (`BE/FE-03..07`) | G4, G6 | 8 ngày | 13 | 21 | 13 | 21 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G8** | Tài liệu `PM-03/04/05` | G7 | 8 ngày | 21 | 29 | 24 | 32 | **3 ngày** | 3 ngày | Không găng (Có Float) |
| **G9** | `TEST-01` (Kiểm thử Tích hợp) | G7 | 6 ngày | 21 | 27 | 21 | 27 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G10** | `INFRA-02` (Vercel & Quality) | G9 | 5 ngày | 27 | 32 | 27 | 32 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G11** | `BE-08` (Settings, Audit, Giám khảo) | G8, G10 | 10 ngày | 32 | 42 | 32 | 42 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G12** | `FE-08` (RBAC FE, SaaS UI, Lớp học) | G8, G10 | 9 ngày | 32 | 41 | 33 | 42 | **1 ngày** | 1 ngày | Không găng (Có Float) |
| **G13** | `BE-09` (Marketing ROI, Enrollment Req) | G11, G12 | 10 ngày | 42 | 52 | 44 | 54 | **2 ngày** | 2 ngày | Không găng (Có Float) |
| **G14** | `FE-09` (4-Role Dash, Drilldown, Duyệt) | G11, G12 | 12 ngày | 42 | 54 | 42 | 54 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G15** | `DOC-FINAL` (Tổng hợp & Soát lỗi) | G13, G14 | 5 ngày | 54 | 59 | 54 | 59 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G16** | `DEMO-01` (Slide & Video Demo) | G15 | 5 ngày | 59 | 64 | 59 | 64 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |
| **G17** | `DEFENSE-01` (Bảo vệ Chính thức) | G16 | 1 ngày | 64 | 65 | 64 | 65 | **0 ngày** | 0 ngày | **CRITICAL (Đường găng)** |

### 6.2. Kết luận Đường găng & Kiểm soát Chặng nước rút (27/12 – 29/12/2026)
* **Chuỗi Đường găng (Critical Path — 65 ngày làm việc):**
  $$G1 \rightarrow G2 \rightarrow G3 \rightarrow G5 \rightarrow G6 \rightarrow G7 \rightarrow G9 \rightarrow G10 \rightarrow G11 \rightarrow G14 \rightarrow G15 \rightarrow G16 \rightarrow G17$$
* **Trạng thái tại ngày `27/12/2026`:** 100% các gói kỹ thuật (`G1` $\rightarrow$ `G14`) đã hoàn thành đúng hạn (`60/65` ngày làm việc đã bàn giao sạch). Phần đường găng còn lại chỉ là **2 gói đóng gói cuối (`DOC-FINAL` đang Review và `DEMO-01` đang In Progress)** trước giờ G **08:00 ngày 29/12/2026** (`DEFENSE-01`). Nhóm kích hoạt quy chế kiểm tra chéo 24/24 trong ngày `27–28/12` để đảm bảo $TF = 0$ không phát sinh trễ.

---

## 7. BIỂU ĐỒ GANTT TIẾN ĐỘ THỰC TẾ 5 SPRINT (28/09/2026 – 29/12/2026)

```mermaid
gantt
    title BIỂU ĐỒ GANTT DỰ ÁN EDUFLOW CRM - 5 SPRINT (28/09/2026 - 29/12/2026)
    dateFormat  YYYY-MM-DD
    axisFormat  %d/%m

    section Sprint 1: Khởi tạo & Đặc tả
    [CHARTER-01] Project Charter & [PM-01] WBS :crit, done, s1_1, 2026-09-28, 2026-10-03
    [BA-01/02] Khảo sát & BPMN 2.0             :crit, done, s1_2, 2026-09-28, 2026-09-30
    [SRS-01] Đặc tả FR/NFR & [UML-01/02]       :crit, done, s1_3, 2026-09-28, 2026-09-30
    [DES-01] UI/UX Prototype & [DB-01] ERD     :done, s1_4, 2026-09-29, 2026-09-30
    M1: Duyệt Đặc tả & Kiến trúc               :milestone, done, m1, 2026-10-04, 0d

    section Sprint 2: Cloud & Core UC-01..UC-05
    [DB-02] DDL & [INFRA-01] Supabase Cloud    :crit, done, s2_1, 2026-09-30, 2026-10-03
    [BE/FE-01..02] Base Server, Auth JWT, App  :crit, done, s2_2, 2026-09-30, 2026-10-03
    [BE/FE-03..04] Lead Kanban & Test (UC1-2)  :crit, done, s2_3, 2026-10-02, 2026-10-05
    [BE/FE-05..07] Lớp, Báo cáo, Nhân sự (3-5) :crit, done, s2_4, 2026-10-04, 2026-10-11
    [PM-02] Ước lượng FPA/PERT & Ngân sách     :done, s2_5, 2026-10-10, 2026-10-14
    M2: Hoàn thành Core Full-stack             :milestone, done, m2, 2026-10-14, 0d

    section Sprint 3: PMBOK, QA & Cloud Prod
    [PM-03/05] Risk Register & QA/QC Plan      :done, s3_1, 2026-10-15, 2026-10-24
    [TEST-01] Kiểm thử Tích hợp E2E & RBAC     :crit, done, s3_2, 2026-10-22, 2026-10-27
    [INFRA-02] Vercel Serverless & Compliance  :crit, done, s3_3, 2026-10-28, 2026-11-01
    [PM-04] Đo lường Hiệu suất EVM & Agile     :done, s3_4, 2026-10-28, 2026-11-08
    M3: Nghiệm thu MVP & Go-Live Cloud         :milestone, done, m3, 2026-11-08, 0d

    section Sprint 4: Nâng cao Vận hành (CR1-2)
    [FE-08] RBAC FE, SaaS UI & Master-Detail   :done, s4_1, 2026-10-26, 2026-11-21
    [BE-08] Settings, Audit & Giám khảo Test   :crit, done, s4_2, 2026-10-25, 2026-11-27
    M4: Hoàn thiện Nâng cao Vận hành           :milestone, done, m4, 2026-11-27, 0d

    section Sprint 5: Chuyên sâu & Bảo vệ (CR3-4)
    [BE-09] Marketing ROI & Enrollment Request :done, s5_1, 2026-12-10, 2026-12-20
    [FE-09] 4-Role Dashboard, Drilldown, Duyệt :crit, done, s5_2, 2026-11-22, 2026-12-20
    [DOC-FINAL] Báo cáo Đồ án (Review)         :crit, active, s5_3, 2026-12-21, 2026-12-28
    [DEMO-01] Slide & Video Demo (In Progress) :crit, active, s5_4, 2026-12-26, 2026-12-28
    M5: BẢO VỆ ĐỒ ÁN CHÍNH THỨC                :milestone, crit, m5, 2026-12-29, 0d
```

---

## 8. CHIẾN LƯỢC NÉN TIẾN ĐỘ & ỨNG PHÓ CHẬM TRỄ (SCHEDULE COMPRESSION TECHNIQUES)

Dự án đã áp dụng thực tế 2 kỹ thuật nén tiến độ chuẩn PMBOK 7 giúp vượt mốc Core MVP sớm 12 ngày:

| Kỹ thuật Nén | Cách thức Áp dụng Thực tế trong Dự án EduFlow CRM | Kết quả Đạt được |
| :--- | :--- | :--- |
| **Fast-Tracking** *(Làm song song)* | Ngay khi chốt nháp `DB-01/DB-02` (30/09), Frontend Lead khởi tạo `FE-01/FE-02` song song với Backend `BE-01/BE-02` dựa trên hợp đồng Swagger OpenAPI thay vì chờ nối tiếp. | Rút ngắn 5 ngày ở Sprint 2; hoàn thành đủ 5 Use Case chỉ trong 11 ngày (`01/10 – 11/10`). |
| **Crashing & Task Splitting** *(Chia nhỏ & Tăng tốc)* | Chia tách các gói giao diện lớn thành các thẻ độc lập (`FE-03A/03B`, `FE-04A/04B`, `FE-05A/05B`) và phân bổ song song cho cả 3 thành viên cùng code vào các tuần cao điểm. | Giữ chỉ số tiến độ thực tế $SPI = 1.01 \ge 1.00$ xuyên suốt cả 5 Sprint. |

---

## 9. QUY CHUẨN KIỂM SOÁT VÀ BÁO CÁO TIẾN ĐỘ (SCHEDULE MONITORING & CONTROLLING)

1. **Giao ban hàng ngày (Daily Standup):** 15 phút lúc 21:00 qua Discord/Google Meet xoay quanh 3 câu hỏi chuẩn Scrum và kiểm tra Blocker trên đường găng.
2. **Ngưỡng Cảnh báo Sai lệch Tiến độ (Tolerance Thresholds):**
   * 🟢 **Mức Xanh ($SPI \ge 0.95$):** Tiến độ an toàn *(trạng thái hiện tại ngày `27/12/2026`: $SPI = 1.01$)*.
   * 🟡 **Mức Vàng ($0.85 \le SPI < 0.95$):** Kích hoạt Fast-Tracking và tái cân bằng thẻ Trello.
   * 🔴 **Mức Đỏ ($SPI < 0.85$ hoặc trễ Milestone $> 2$ ngày):** Họp khẩn cấp CCB, kích hoạt Quỹ Dự phòng rủi ro (`PM-03`) hoặc cắt giảm tính năng Nice-to-Have (`Could/Won't` trong MoSCoW).
3. **Nghiệm thu Cột mốc (Milestone Sign-off):**
   * **M1 (`04/10`):** ✅ Đã ký duyệt bởi Project Manager (`phong phạm`).
   * **M2 (`14/10`):** ✅ Đã ký duyệt — 5 Use Case chạy thực tế trên Supabase Cloud.
   * **M3 (`08/11`):** ✅ Đã ký duyệt — 88/88 Assertions Pass, triển khai Vercel Production.
   * **M4 (`27/11`):** ✅ Đã ký duyệt — Hoàn tất `CR-01` & `CR-02` trên nhánh `main`.
   * **M5 (`29/12/2026`):** 🎯 Chờ nghiệm thu chính thức trước Hội đồng Giảng viên PTIT.
