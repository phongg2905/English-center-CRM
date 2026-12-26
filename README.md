# 🎓 EduFlow CRM — Hệ Thống CRM Quản Lý Tuyển Sinh và Đào Tạo Trung Tâm Anh Ngữ

<p align="center">
  <img src="https://img.shields.io/badge/Project-EduFlow_CRM-F97316?style=for-the-badge" alt="EduFlow CRM" />
  <img src="https://img.shields.io/badge/Course-Quản_Lý_Dự_Án_Phần_Mềm-2563EB?style=for-the-badge" alt="Software Project Management" />
  <img src="https://img.shields.io/badge/Institution-PTIT_(Nhóm_8)-DC2626?style=for-the-badge" alt="PTIT Group 8" />
  <img src="https://img.shields.io/badge/Version-2.0.0_(5_Sprints)-10B981?style=for-the-badge" alt="Version 2.0.0" />
  <a href="https://trello.com/b/LiLLbiz4"><img src="https://img.shields.io/badge/Trello_Board-Nhóm_8-0079BF?style=for-the-badge&logo=trello&logoColor=white" alt="Trello Board" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19.2-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7+-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8.3-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Node.js-20+_LTS-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express-4.21-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/PostgreSQL-15+-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/JWT_&_RBAC-Security-EA580C?style=flat-square&logo=jsonwebtokens&logoColor=white" alt="JWT & RBAC" />
  <img src="https://img.shields.io/badge/OpenAPI-Swagger_3.0-85EA2D?style=flat-square&logo=swagger&logoColor=black" alt="Swagger" />
</p>

---

## 📌 Mục Lục (Table of Contents)

1. [Tổng Quan Dự Án & Bài Toán Nghiệp Vụ](#-1-tổng-quan-dự-án--bài-toán-nghiệp-vụ)
2. [Tính Năng Cốt Lõi & Ma Trận Phân Quyền RBAC](#-2-tính-năng-cốt-lõi--ma-trận-phân-quyền-rbac)
3. [Kiến Trúc Hệ Thống & Công Nghệ Sử Dụng](#-3-kiến-trúc-hệ-thống--công-nghệ-sử-dụng)
4. [Cấu Trúc Thư Mục Dự Án](#-4-cấu-trúc-thư-mục-dự-án)
5. [Danh Mục Hồ Sơ Tài Liệu Kỹ Thuật & Quản Lý Dự Án](#-5-danh-mục-hồ-sơ-tài-liệu-kỹ-thuật--quản-lý-dự-án)
6. [Hướng Dẫn Cài Đặt & Khởi Chạy](#-6-hướng-dẫn-cài-đặt--khởi-chạy)
7. [Tài Khoản Demo Mặc Định](#-7-tài-khoản-demo-mặc-định)
8. [Tài Liệu RESTful API & Kiểm Thử Tự Động](#-8-tài-liệu-restful-api--kiểm-thử-tự-động)
9. [Quy Trình Làm Việc Nhóm & Chuẩn Git](#-9-quy-trình-làm-việc-nhóm--chuẩn-git)
10. [Đội Ngũ Thực Hiện (Nhóm 8 - PTIT)](#-10-đội-ngũ-thực-hiện-nhóm-8---ptit)

---

## 🎯 1. Tổng Quan Dự Án & Bài Toán Nghiệp Vụ

### 1.1. Bối cảnh thực tiễn
Trong bối cảnh nhu cầu đào tạo chứng chỉ tiếng Anh quốc tế (**IELTS, TOEIC, CEFR, Giao tiếp thương mại**) tăng trưởng mạnh mẽ, nhiều trung tâm ngoại ngữ quy mô vừa và lớn (500 – 2.000 học viên) vẫn đang vận hành rời rạc trên các công cụ bảng tính thủ công (Excel/Google Sheets) và nhóm chat phân tán.

Qua khảo sát nghiệp vụ thực tế (`[BA-01]`), phương thức vận hành truyền thống gây ra **4 điểm nghẽn nghiêm trọng**:
1. **Thất thoát khách hàng tiềm năng (Lead Leakage):** Thời gian phản hồi Lead mới kéo dài trên 120 phút, dẫn tới tỷ lệ rơi rụng cơ hội lên đến 30 – 35%.
2. **Xung đột tài nguyên khảo thí & học vụ (Scheduling & Capacity Conflicts):** Đặt lịch kiểm tra đầu vào (Placement Test) và xếp lớp thủ công dẫn đến trùng phòng thi, trùng ca chấm của giảng viên hoặc xếp lớp vượt sĩ số tối đa (`max_capacity`).
3. **Phân mảnh dữ liệu & Báo cáo trễ (Data Silo):** Ban giám đốc thiếu góc nhìn thời gian thực về tỷ lệ chuyển đổi qua từng bước phễu tuyển sinh, doanh thu thực thu và tỷ lệ lấp đầy lớp học.
4. **Lãng phí nguồn lực vận hành:** Nhân sự tư vấn (Sales) và giáo vụ (Academic) mất từ 15 – 20 giờ mỗi tuần để đối soát thủ công giữa danh sách học viên, điểm thi và biên lai học phí.

### 1.2. Giải pháp EduFlow CRM
**EduFlow CRM** là nền tảng Web Application quản trị tập trung được thiết kế chuyên biệt cho trung tâm Anh ngữ, tự động hóa khép kín chuỗi giá trị cốt lõi:

```text
[Tiếp nhận & Chăm sóc Lead (Kanban 5 bước)]
                  │
                  ▼
[Đặt lịch & Chấm điểm Placement Test 4 kỹ năng (Nghe - Nói - Đọc - Viết)]
                  │
                  ▼
[Gợi ý lộ trình Khóa học tự động theo dải điểm Overall]
                  │
                  ▼
[Ghi danh Xếp lớp, Kiểm soát Sĩ số & Quản lý Biên lai Học phí (ACID)]
                  │
                  ▼
[Dashboard Điều hành Thời gian thực & Báo cáo Phân tích Đa chiều]
```

---

## ✨ 2. Tính Năng Cốt Lõi & Ma Trận Phân Quyền RBAC

### 2.1. Các phân hệ nghiệp vụ chính
* **📊 Dashboard Điều Hành 4 Vai Trò & Báo Cáo Phân Tích (`/dashboard`, `/reports` — `UC-04`):**
  * Tổng quan thiết kế riêng biệt theo vai trò (`ADMIN`, `SALES`, `ACADEMIC`, `TEACHER`) với **Modal Drilldown tương tác** khi bấm trực tiếp vào cột xu hướng doanh thu thực, phễu tuyển sinh và từng thẻ KPI.
  * Quản trị **Chi phí & Hiệu quả Marketing ROI thực tế** (`marketing_costs`) theo từng kênh (`FB_ADS`, `WEBSITE`, `HOTLINE`, `WALK_IN`, `REFERRAL`, `DIRECT`) tính CPL/CPA/ROI, bảng xếp hạng Sales (Leaderboard) và xuất báo cáo `CSV`/`JSON`.
* **🎯 Quản Lý Tuyển Sinh & Phễu Lead Kanban (`/leads` — `UC-01`):**
  * Thu thập Lead đa kênh kèm thuật toán chặn trùng SĐT/Email thời gian thực (`BR-01`).
  * Bảng Kanban 5 bước (`NEW` $\rightarrow$ `CONTACTING` $\rightarrow$ `TEST_SCHEDULED` $\rightarrow$ `ENROLLED` $\rightarrow$ `LOST`, bắt buộc `lost_reason` theo `BR-02`), lịch sử tư vấn (`consultation_logs`), **đặt lịch Placement Test trực tiếp ngay tại Drawer hồ sơ Lead** và **gửi Yêu cầu Nhập học sang Phòng Giáo vụ**.
* **📝 Khảo Thí, Phân Công Giám Khảo & Placement Test 4 Kỹ Năng (`/tests` — `UC-02`):**
  * Đặt lịch thi đầu vào kèm kiểm tra xung đột phòng thi và **thuật toán phân công Giám khảo phát hiện/chặn trùng lịch giảng dạy** (`BE-08`).
  * Điểm danh ca thi (`SCHEDULED`, `PRESENT`, `ABSENT`, `CANCELLED`), nhập điểm 4 kỹ năng (**Listening, Reading, Writing, Speaking**), tự động tính `Overall` và đề xuất khóa học phù hợp (`suggested_course_id`) kèm xuất phiếu điểm PDF.
* **🏫 Khóa Học, Lớp Học (Master-Detail) & Luồng Duyệt Nhập Học (`/classes`, `/students` — `UC-03`):**
  * Giao diện **Master-Detail** gọn gàng giúp tìm nhanh khóa học, lọc lớp, theo dõi sĩ số thời gian thực và xem hàng đợi yêu cầu nhập học của từng lớp.
  * **Tách bạch thẩm quyền Tuyển sinh – Giáo vụ (`enrollment_requests`):** Tư vấn viên (`SALES`) xác nhận học viên `ENROLLED` và gửi Yêu cầu nhập học (có thể chọn lớp đề xuất & ghi nhận tiền cọc/học phí thu trước); Giáo vụ (`ACADEMIC`/`ADMIN`) duyệt và chính thức xếp lớp trong 1 **ACID Transaction** (kiểm tra sĩ số trần `max_capacity`, tự động sinh hồ sơ `student`, bản ghi `enrollment` và phiếu thu `payment_receipt`), đi kèm badge số yêu cầu chờ duyệt realtime trên Sidebar.
* **👥 Quản Trị Nhân Sự, Cấu Hình & Nhật Ký Bảo Mật (`/staff`, `/settings`, `/audit-logs` — `UC-05`):**
  * Quản lý nhân sự, danh sách giảng viên (Teacher Roster), hồ sơ cá nhân (`/profile`), cài đặt trung tâm (`/settings`) và nhật ký kiểm toán (`audit_logs`).

### 2.2. Ma trận phân quyền RBAC (Role-Based Access Control)
Hệ thống bảo vệ kép ở cả tầng **Frontend (`ProtectedRoute`, `Authorize`)** và tầng **Backend Middleware (`authenticate`, `authorize`)** với 4 vai trò:

| Phân hệ / Chức năng | `ADMIN`<br>*(Quản trị viên)* | `SALES`<br>*(Tư vấn tuyển sinh)* | `ACADEMIC`<br>*(Giáo vụ đào tạo)* | `TEACHER`<br>*(Giảng viên)* |
| :--- | :---: | :---: | :---: | :---: |
| **Dashboard Tổng quan 4 Vai trò (`/dashboard`)** | ✅ Điều hành & Drilldown | ✅ Cá nhân & Drilldown | ✅ Hàng đợi duyệt & Lịch thi | ✅ Lịch dạy & Chấm thi |
| **Phễu Tuyển sinh & Leads (`/leads`)** | ✅ Toàn quyền | ✅ Quản lý, Đặt Test & Gửi YC | 👁️ Xem & Phối hợp | ❌ Không truy cập |
| **Lịch thi & Placement Test (`/tests`)** | ✅ Toàn quyền | ✅ Đặt lịch thi | ✅ Điều phối, Gán giám khảo | ✅ Chấm điểm & Nhận xét |
| **Học viên & Duyệt Nhập học (`/students`)** | ✅ Toàn quyền | ✅ Gửi YC Nhập học & Thu phí | ✅ Duyệt YC, Xếp lớp & Học vụ | 👁️ Xem học viên lớp dạy |
| **Khóa học & Lớp học (`/classes`)** | ✅ Toàn quyền | 👁️ Tra cứu lịch & Sĩ số | ✅ Tạo/Sửa/Xếp lớp | 👁️ Xem lớp phụ trách |
| **Báo cáo, Doanh thu & ROI (`/reports`)** | ✅ Toàn quyền & Nhập chi phí | ✅ Hiệu suất tuyển sinh | ✅ Báo cáo học vụ | ❌ Không truy cập |
| **Quản lý Nhân sự (`/staff`)** | ✅ Toàn quyền | ❌ Không truy cập | ❌ Không truy cập | ❌ Không truy cập |
| **Cài đặt & Audit Logs (`/settings`, `/audit-logs`)** | ✅ Toàn quyền | ❌ Không truy cập | ❌ Không truy cập | ❌ Không truy cập |

---

## 🏗️ 3. Kiến Trúc Hệ Thống & Công Nghệ Sử Dụng

### 3.1. Sơ đồ kiến trúc tổng thể (3-Tier Layered Architecture)

```mermaid
flowchart LR
    subgraph Client["🖥️ Tầng Giao Diện (Frontend SPA - Port 5173)"]
        UI["React 19 + TypeScript + Vite 8\nCosmic Sunset Design System"]
        Router["React Router v7 + RBAC Guard"]
        Axios["Axios HTTP Client + JWT Interceptor"]
        UI --> Router --> Axios
    end

    subgraph Server["⚙️ Tầng Ứng Dụng (Backend API - Port 5000)"]
        Express["Express.js RESTful API\nHelmet + CORS + Morgan"]
        AuthMW["Auth & RBAC Middleware\n(JWT Access/Refresh Token)"]
        Controllers["Controllers & Services\n(Business Logic Layer)"]
        Swagger["Swagger UI OpenAPI 3.0\n(/api/docs)"]
        Express --> AuthMW --> Controllers
        Express --> Swagger
    end

    subgraph Database["🗄️ Tầng Dữ Liệu (PostgreSQL 15+ - Port 5432)"]
        PG[("PostgreSQL RDBMS\n10 Core Tables (3NF)\nACID Transactions, Triggers & Views")]
    end

    Axios <-->|"REST JSON over HTTP/HTTPS"| Express
    Controllers <-->|"pg Connection Pool / Prisma"| PG
```

### 3.2. Ngăn xếp công nghệ (Technology Stack)

| Phân tầng | Công nghệ / Thư viện | Phiên bản | Vai trò trong dự án |
| :--- | :--- | :---: | :--- |
| **Frontend** | **React + TypeScript** | `19.2.8` / `6.0` | Xây dựng giao diện SPA hiện đại, kiểm soát kiểu dữ liệu chặt chẽ |
| | **Vite** | `8.3.0` | Công cụ bundling tốc độ cao và Hot Module Replacement (HMR) |
| | **React Router DOM** | `7.18.4` | Định tuyến trang phía Client và bảo vệ Route theo vai trò RBAC |
| | **Axios & Lucide React** | `1.20` / `1.50` | Giao tiếp HTTP API (tự động đính kèm/làm mới Token) & bộ Icon đồng bộ |
| **Backend** | **Node.js & Express** | `20+` / `4.21.2` | Nền tảng thực thi và xây dựng RESTful API theo kiến trúc phân tầng |
| | **TypeScript & tsx** | `5.7.2` / `4.19.2` | Phát triển Backend an toàn kiểu tĩnh và chạy trực tiếp môi trường Dev |
| | **pg (node-postgres) & Prisma** | `8.13.1` / `6.17.1` | Quản lý Connection Pool hiệu năng cao, thực thi truy vấn SQL & Transaction |
| | **jsonwebtoken & bcryptjs** | `9.0.2` / `3.0.3` | Xác thực JWT (Access/Refresh Token) và băm mật khẩu chuẩn Bcrypt |
| | **Swagger UI Express & Winston** | `5.0.1` / `3.17.0` | Tài liệu hóa API tương tác trực quan và ghi nhận nhật ký hệ thống (Logging) |
| **Database** | **PostgreSQL** | `15+` | Hệ quản trị CSDL quan hệ chuẩn 3NF, Triggers kiểm soát toàn vẹn nghiệp vụ |

---

## 📂 4. Cấu Trúc Thư Mục Dự Án

```text
english center CRM/
├── backend/                        # Mã nguồn máy chủ RESTful API (Node.js + Express + TypeScript)
│   ├── prisma/                     # Cấu hình lược đồ Prisma ORM
│   ├── src/
│   │   ├── config/                 # Cấu hình biến môi trường (environment.ts) & hằng số
│   │   ├── controllers/            # Tầng tiếp nhận HTTP Request/Response cho 10 phân hệ
│   │   ├── database/               # Khởi tạo PostgreSQL Connection Pool & Health Check
│   │   ├── docs/                   # Đặc tả OpenAPI 3.0 (swagger.ts)
│   │   ├── middlewares/            # Xác thực JWT, phân quyền RBAC, xử lý lỗi tập trung
│   │   ├── repositories/           # Tầng truy vấn dữ liệu SQL/Transaction
│   │   ├── routes/                 # Định nghĩa các tuyến API (/api/auth, /api/leads, ...)
│   │   ├── scripts/                # Scripts khởi tạo DB (init-db.ts), Seed & 8 bộ Test tự động
│   │   ├── services/               # Tầng xử lý logic nghiệp vụ cốt lõi
│   │   ├── types/                  # Định nghĩa Interfaces & DTOs TypeScript
│   │   ├── utils/                  # Logger (Winston), chuẩn hóa ApiResponse, JWT helpers
│   │   ├── app.ts                  # Khởi tạo ứng dụng Express & Middlewares
│   │   └── server.ts               # Entry point khởi chạy HTTP Server & Graceful Shutdown
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/                       # Mã nguồn giao diện người dùng (React 19 + TypeScript + Vite)
│   ├── public/                     # Tài nguyên tĩnh công khai
│   ├── src/
│   │   ├── assets/                 # Logo thương hiệu EduFlow, hình minh họa 403/404, avatars
│   │   ├── components/             # Các thành phần UI tái sử dụng, AppShell Layout, Authorize
│   │   ├── config/                 # Cấu hình ma trận quyền truy cập (rbac.config.ts)
│   │   ├── contexts/               # Quản lý trạng thái xác thực toàn cục (AuthContext)
│   │   ├── hooks/                  # Custom React Hooks
│   │   ├── pages/                  # 14 trang chức năng (Dashboard, Leads, Tests, Classes, Staff...)
│   │   ├── routes/                 # Cấu hình AppRoutes & ProtectedRoute
│   │   ├── services/               # Tầng giao tiếp REST API (auth, lead, placement-test, academic...)
│   │   ├── styles/                 # Biến CSS Design System (Cosmic Sunset) & Global Styles
│   │   ├── types/                  # Định nghĩa kiểu dữ liệu Frontend
│   │   ├── utils/                  # Tiện ích định dạng ngày tháng & bộ nhớ đệm (dataCache)
│   │   ├── App.tsx                 # Thành phần gốc của ứng dụng
│   │   └── main.tsx                # Điểm khởi chạy React DOM
│   ├── package.json
│   └── vite.config.ts
│
├── database/                       # Kịch bản Cơ sở dữ liệu PostgreSQL
│   ├── schema.sql                  # Script DDL tạo 10 bảng chuẩn 3NF, Indexes, Triggers & Views
│   └── seed_data.sql               # Script DML nạp dữ liệu mẫu tiếng Việt chuẩn UTF-8
│
├── docs/                           # Bộ hồ sơ tài liệu Quản lý dự án & Kỹ thuật phần mềm (15 tài liệu)
│   ├── CHARTER-01_Ban_Hien_chuong_du_an_Project_Charter.md
│   ├── PM-01_Ke_hoach_quan_ly_tien_do_WBS_va_Gantt.md
│   ├── PM-02_Uoc_luong_no_luc_va_Du_toan_ngan_sach.md
│   ├── PM-03_Ke_hoach_quan_ly_rui_ro_Risk_Register.md
│   ├── PM-04_Do_luong_hieu_suat_EVM_va_Agile_Metrics.md
│   ├── PM-05_Ke_hoach_QA_QC_va_Kiem_soat_thay_doi.md
│   ├── BA-01_Khao_sat_nghiep_vu_va_diem_nghen.md
│   ├── BA-02_So_do_quy_trinh_nghiep_vu_tong_quan_BPMN.md
│   ├── SRS-01_Yeu_cau_chuc_nang_va_phi_chuc_nang.md
│   ├── UML-01_Actors_va_So_do_Use_Case_tong_quan.md
│   ├── UML-02_Dac_ta_kich_ban_Use_Case_chi_tiet_cho_3_luong_chinh.md
│   ├── DB-01_Tu_dien_du_lieu_va_Conceptual_ERD.md
│   ├── DB-02_Chuyen_Conceptual_ERD_thanh_Physical_DB_va_script_tao_bang.md
│   ├── DES-01_Thiet_ke_UI_UX_Design_System_va_Prototype.md
│   └── TEST-01_Kich_ban_kiem_thu_tich_hop_va_Bao_cao_loi.md
│
├── prototype/                      # Bản mẫu giao diện tĩnh HTML/CSS phục vụ đối chiếu UI/UX
│   ├── index.html
│   └── font-showcase.html
│
└── README.md                       # Tài liệu tổng quan và hướng dẫn sử dụng dự án
```

---

## 📚 5. Danh Mục Hồ Sơ Tài Liệu Kỹ Thuật & Quản Lý Dự Án

Toàn bộ **15 tài liệu** của dự án được biên soạn bài bản theo tiêu chuẩn **PMBOK 7th Edition (PMI)** kết hợp **Agile/Scrum (5 Sprint: 28/09/2026 – 29/12/2026)**, đồng bộ trực tiếp với bảng [Trello Nhóm 8](https://trello.com/b/LiLLbiz4) và lưu trữ tại thư mục [`docs/`](./docs):

| Mã tài liệu | Tên tài liệu chuyên môn | Phân nhóm | Đường dẫn tra cứu |
| :---: | :--- | :---: | :--- |
| **`CHARTER-01`** | Bản Hiến chương Dự án Phần mềm (Software Project Charter) | Quản lý dự án | [Xem tài liệu](./docs/CHARTER-01_Ban_Hien_chuong_du_an_Project_Charter.md) |
| **`PM-01`** | Kế hoạch Quản lý Tiến độ, Cấu trúc WBS, Đường găng CPM & Gantt 5 Sprint (v2.0) | Quản lý dự án | [Xem tài liệu](./docs/PM-01_Ke_hoach_quan_ly_tien_do_WBS_va_Gantt.md) |
| **`PM-02`** | Ước lượng Nỗ lực (FPA IFPUG, PERT 3 điểm, Planning Poker) & Dự toán Ngân sách | Quản lý dự án | [Xem tài liệu](./docs/PM-02_Uoc_luong_no_luc_va_Du_toan_ngan_sach.md) |
| **`PM-03`** | Kế hoạch Quản lý Rủi ro, RBS & Sổ đăng ký Rủi ro EMV (Risk Register) | Quản lý dự án | [Xem tài liệu](./docs/PM-03_Ke_hoach_quan_ly_rui_ro_Risk_Register.md) |
| **`PM-04`** | Đo lường Hiệu suất Dự án: Quản trị Giá trị Thu được (EVM) & Agile Metrics | Quản lý dự án | [Xem tài liệu](./docs/PM-04_Do_luong_hieu_suat_EVM_va_Agile_Metrics.md) |
| **`PM-05`** | Kế hoạch Đảm bảo Chất lượng (QA/QC, CoQ, DoR/DoD) & Kiểm soát Thay đổi (CR) | Quản lý dự án | [Xem tài liệu](./docs/PM-05_Ke_hoach_QA_QC_va_Kiem_soat_thay_doi.md) |
| **`BA-01`** | Báo cáo Khảo sát Nghiệp vụ Thực tế & Phân tích Điểm nghẽn | Phân tích nghiệp vụ | [Xem tài liệu](./docs/BA-01_Khao_sat_nghiep_vu_va_diem_nghen.md) |
| **`BA-02`** | Sơ đồ Quy trình Nghiệp vụ Tổng quan theo chuẩn BPMN 2.0 | Phân tích nghiệp vụ | [Xem tài liệu](./docs/BA-02_So_do_quy_trinh_nghiep_vu_tong_quan_BPMN.md) |
| **`SRS-01`** | Đặc tả Yêu cầu Phần mềm (Functional & Non-Functional Requirements) | Đặc tả yêu cầu | [Xem tài liệu](./docs/SRS-01_Yeu_cau_chuc_nang_va_phi_chuc_nang.md) |
| **`UML-01`** | Xác định Tác nhân (Actors) & Sơ đồ Use Case Tổng quan | Thiết kế UML | [Xem tài liệu](./docs/UML-01_Actors_va_So_do_Use_Case_tong_quan.md) |
| **`UML-02`** | Đặc tả Kịch bản Use Case Chi tiết cho 3 Luồng Nghiệp vụ Chính | Thiết kế UML | [Xem tài liệu](./docs/UML-02_Dac_ta_kich_ban_Use_Case_chi_tiet_cho_3_luong_chinh.md) |
| **`DB-01`** | Từ điển Dữ liệu (Data Dictionary) & Mô hình Quan hệ Thực thể (Conceptual ERD) | Cơ sở dữ liệu | [Xem tài liệu](./docs/DB-01_Tu_dien_du_lieu_va_Conceptual_ERD.md) |
| **`DB-02`** | Thiết kế Lược đồ Vật lý (Physical Database Schema) & Kịch bản DDL/DML | Cơ sở dữ liệu | [Xem tài liệu](./docs/DB-02_Chuyen_Conceptual_ERD_thanh_Physical_DB_va_script_tao_bang.md) |
| **`DES-01`** | Thiết kế Hệ thống Giao diện UI/UX Design System & Prototype | Thiết kế UI/UX | [Xem tài liệu](./docs/DES-01_Thiet_ke_UI_UX_Design_System_va_Prototype.md) |
| **`TEST-01`** | Kịch bản Kiểm thử Tích hợp (Integration Test Cases) & Báo cáo Nghiệm thu | Kiểm thử QA | [Xem tài liệu](./docs/TEST-01_Kich_ban_kiem_thu_tich_hop_va_Bao_cao_loi.md) |

---

## 🚀 6. Hướng Dẫn Cài Đặt & Khởi Chạy

### 6.1. Yêu cầu môi trường (Prerequisites)
* **Node.js:** Phiên bản `>= 20.x LTS` (khuyến nghị kèm `npm >= 10.x`).
* **PostgreSQL:** Phiên bản `>= 15.x` (Local PostgreSQL hoặc Supabase Cloud PostgreSQL).
* **Git:** Phiên bản `>= 2.40`.

### 6.2. Bước 1: Sao chép mã nguồn (Clone Repository)
```bash
git clone <repository-url>
cd "english center CRM"
```

### 6.3. Bước 2: Cấu hình và khởi chạy Backend + Database
1. Di chuyển vào thư mục `backend` và cài đặt các gói phụ thuộc:
   ```bash
   cd backend
   npm install
   ```

2. Tạo file cấu hình môi trường `backend/.env` với nội dung mẫu sau:
   ```env
   # Cấu hình Server
   NODE_ENV=development
   PORT=5000
   CORS_ORIGIN=http://localhost:5173,http://localhost:3000

   # Cấu hình kết nối PostgreSQL (Cách 1: Dùng thông số Local PostgreSQL)
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=english_center_crm
   DB_USER=postgres
   DB_PASSWORD=your_postgres_password
   DB_SSL=false

   # Hoặc Cách 2: Dùng Connection URI (Supabase / Cloud PostgreSQL)
   # DATABASE_URL=postgresql://postgres:password@host:5432/postgres
   # DIRECT_URL=postgresql://postgres:password@host:5432/postgres

   # Cấu hình bảo mật JWT
   JWT_SECRET=eduflow_crm_secret_jwt_token_key_2026_nhom8_ptit
   JWT_EXPIRES_IN=15m
   JWT_REFRESH_SECRET=eduflow_crm_refresh_secret_jwt_key_2026_ptit_nhom8
   JWT_REFRESH_EXPIRES_IN=7d
   ```

3. Khởi tạo cấu trúc bảng (`schema.sql`) và nạp dữ liệu mẫu chuẩn UTF-8 (`seed_data.sql`) tự động:
   ```bash
   npm run db:init
   ```
   *(Lệnh trên sẽ tự động tạo database `english_center_crm` nếu chưa tồn tại, thực thi toàn bộ 10 bảng, triggers, views và nạp dữ liệu mẫu).*

4. Khởi chạy máy chủ Backend ở chế độ phát triển:
   ```bash
   npm run dev
   ```
   * Máy chủ API lắng nghe tại: `http://localhost:5000`
   * Kiểm tra trạng thái máy chủ (Health Check): `http://localhost:5000/api/health`
   * Tài liệu Swagger UI: `http://localhost:5000/api/docs`

### 6.4. Bước 3: Cấu hình và khởi chạy Frontend
1. Mở một cửa sổ Terminal mới, di chuyển vào thư mục `frontend` và cài đặt các gói phụ thuộc:
   ```bash
   cd frontend
   npm install
   ```

2. *(Tùy chọn)* Tạo file `frontend/.env` nếu muốn tùy chỉnh địa chỉ Backend API (mặc định kết nối tới `http://localhost:5000/api`):
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```

3. Khởi chạy ứng dụng giao diện người dùng (Vite Dev Server):
   ```bash
   npm run dev
   ```
   * Truy cập ứng dụng trên trình duyệt tại: **`http://localhost:5173`**

### 6.5. Khởi chạy đồng thời cả Backend & Frontend (Khuyến nghị)
Tại thư mục gốc của dự án, bạn có thể chạy cả hai dịch vụ cùng lúc bằng một lệnh duy nhất:
```bash
npm install
npm run dev
```
*(Backend lắng nghe tại `http://localhost:5000`, Frontend tại `http://localhost:5173`.)*

---

## 🔐 7. Tài Khoản Demo Trên Hệ Thống (Supabase Cloud)

Các tài khoản mẫu trên cơ sở dữ liệu **Supabase Cloud** được khởi tạo và băm mật khẩu chuẩn `Bcrypt` như tài khoản người dùng thực tế. Bạn có thể sử dụng các thông tin dưới đây để đăng nhập trải nghiệm theo từng phân quyền **RBAC**:

| Vai trò (Role) | Tên đăng nhập (`username`) | Email | Mật khẩu | Quyền hạn chính |
| :--- | :---: | :--- | :---: | :--- |
| **ADMIN** *(Quản trị viên)* | `admin` *(hoặc `tamminh`)* | `admin@eduflow.vn` | `123456` | Toàn quyền quản trị hệ thống, nhân sự, cấu hình, báo cáo & nhật ký Audit |
| **SALES** *(Tư vấn tuyển sinh)* | `sale` *(hoặc `longpham`)* | `lananh.sale@eduflow.vn` | `123456` | Quản lý phễu Lead Kanban, nhật ký tư vấn, đặt lịch Test, ghi danh & thu học phí |
| **ACADEMIC** *(Giáo vụ đào tạo)* | `academic` *(hoặc `phongpham`)* | `minhtuan.academic@eduflow.vn` | `123456` | Quản lý lịch thi, chấm điểm Placement Test, điều phối khóa học & xếp lớp |
| **TEACHER** *(Giảng viên)* | `teacher` *(hoặc `david_tran`)* | `emily.teacher@eduflow.vn` | `123456` | Xem lịch giảng dạy, danh sách học viên lớp phụ trách & chấm điểm khảo thí |

---

## 🧪 8. Tài Liệu RESTful API & Kiểm Thử Tự Động

### 8.1. Tổng quan các nhóm Endpoints chính (`/api`)
Chi tiết tham số đầu vào/đầu ra và thử nghiệm trực tiếp có sẵn trên **Swagger UI** tại `http://localhost:5000/api/docs`:

| Nhóm phân hệ | Base Endpoint | Các thao tác chính |
| :--- | :--- | :--- |
| **Health & Docs** | `/api/health`, `/api/docs` | Kiểm tra kết nối PostgreSQL, độ trễ Pool và tài liệu OpenAPI 3.0 |
| **Authentication** | `/api/auth` | Đăng nhập, đăng ký, làm mới Token (`/refresh`), quên/đổi mật khẩu, thông tin cá nhân (`/me`) |
| **Leads & Pipeline** | `/api/leads` | CRUD Lead, lấy dữ liệu bảng `/kanban`, chuyển trạng thái phễu, phân công Sales, nhật ký tư vấn (`/consultations`) |
| **Placement Tests** | `/api/placement-tests` | Đặt lịch thi (`/book`), kiểm tra phòng trống (`/availability`), điểm danh, chấm điểm 4 kỹ năng (`/score`), gợi ý khóa học |
| **Courses & Classes** | `/api/courses`, `/api/classes` | Quản lý danh mục khóa học, lớp học, giảng viên phụ trách và kiểm tra sĩ số trống |
| **Enrollments & Billing** | `/api/enrollments` | Ghi danh xếp lớp, thu học phí nhiều đợt (`/payments`), xuất biên lai (`/receipts`), chuyển lớp (`/transfer`) |
| **Staff & Teachers** | `/api/staff` | Quản lý nhân sự nội bộ, danh sách giảng viên (`/teachers`), khóa/mở tài khoản, cấp lại mật khẩu |
| **Analytics & Audit** | `/api/analytics`, `/api/audit-logs` | Báo cáo KPI tổng quan, phễu chuyển đổi, doanh thu, ROI kênh, tỷ lệ lấp đầy lớp, xuất CSV/JSON và tra cứu nhật ký |

### 8.2. Bộ kịch bản kiểm thử tự động (Automated Integration & E2E Tests)
Tại thư mục `backend/`, dự án cung cấp bộ scripts kiểm thử tự động toàn diện cho từng phân hệ và toàn luồng nghiệp vụ:

```bash
cd backend

# 1. Kiểm tra kết nối cơ sở dữ liệu PostgreSQL
npm run db:test

# 2. Kiểm thử xác thực JWT, phân quyền RBAC & khôi phục mật khẩu
npm run test:auth
npm run test:password

# 3. Kiểm thử luồng Quản lý Phễu Tuyển sinh & Lead Kanban (UC-01)
npm run test:leads

# 4. Kiểm thử luồng Đặt lịch & Chấm điểm Placement Test 4 kỹ năng (UC-02)
npm run test:tests

# 5. Kiểm thử luồng Khóa học, Lớp học, Ghi danh & Thu học phí (UC-03)
npm run test:academic

# 6. Kiểm thử Quản lý Nhân sự & Giảng viên
npm run test:staff

# 7. Kiểm thử Dashboard Analytics & Xuất báo cáo
npm run test:analytics

# 8. Chạy kiểm thử tích hợp toàn trình (End-to-End Integration Test Suite)
npm run test:e2e
```

---

## 🌿 9. Quy Trình Làm Việc Nhóm & Chuẩn Git

Nhóm áp dụng quy trình quản lý mã nguồn nghiêm ngặt theo mô hình **Feature Branch Workflow** kết hợp **Pull Request Review**:

1. **Quy tắc phân nhánh (Branching Strategy):**
   * Nhánh `main` luôn ở trạng thái ổn định (Production-ready). Tuyệt đối không commit hoặc push trực tiếp vào `main`.
   * Mọi công việc phát triển tính năng, sửa lỗi hoặc biên soạn tài liệu đều được thực hiện trên nhánh riêng:
     * Tính năng mới: `feat/<module-name>` (ví dụ: `feat/lead-kanban-board`)
     * Sửa lỗi: `fix/<issue-description>` (ví dụ: `fix/class-capacity-validation`)
     * Tài liệu: `docs/<document-code>` (ví dụ: `docs/project-readme`)

2. **Quy ước thông điệp Commit (Conventional Commits):**
   * Toàn bộ thông điệp commit được viết bằng tiếng Anh rõ ràng, chuẩn mực:
     * `feat: add placement test 4-skill scoring and course recommendation`
     * `fix: prevent class over-enrollment using database transaction lock`
     * `docs: complete software project charter and WBS schedule`
     * `refactor: optimize dashboard analytics SQL aggregation queries`

3. **Quy trình nghiệm thu (Code Review & Merge):**
   * Thành viên hoàn thành task tại nhánh riêng $\rightarrow$ chạy toàn bộ bộ kiểm thử (`npm run build`, `npm run test:e2e`) $\rightarrow$ tạo Pull Request trên GitHub $\rightarrow$ Project Manager kiểm tra chéo và thực hiện Merge vào `main`.

---

## 👨‍💻 10. Đội Ngũ Thực Hiện (Nhóm 8 - PTIT)

Dự án được thực hiện trong khuôn khổ học phần **Quản lý Dự án Phần mềm (Software Project Management)** tại **Khoa Công nghệ Thông tin — Học viện Công nghệ Bưu chính Viễn thông (PTIT)**:

| STT | Họ và Tên | Tài khoản GitHub | Vai trò trong dự án (Project Role) | Trách nhiệm chính |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Phong Phạm** | [`@phongg2905`](https://github.com/phongg2905) | **Project Manager (Leader) & Full-stack Engineer** | Điều phối tiến độ dự án (Charter, WBS, Risk), quản trị cấu hình Git/Trello, phát triển Backend RESTful API & tích hợp hệ thống |
| **2** | **Long Phạm** | [`@longphm11`](https://github.com/longphm11) | **Business Analyst (BA) & QA Lead** | Khảo sát nghiệp vụ (`BA-01`, `BA-02`), đặc tả yêu cầu (`SRS-01`, `UML-01`, `UML-02`), xây dựng kịch bản kiểm thử tích hợp & E2E (`TEST-01`) |
| **3** | **Minh Tâm** | [`@tamminh6`](https://github.com/tamminh6) | **Technical Architect, Database & Frontend Lead** | Thiết kế CSDL chuẩn 3NF (`DB-01`, `DB-02`, `schema.sql`), xây dựng Design System (`DES-01`) & phát triển giao diện React SPA |

---

<p align="center">
  <b>© 2026 Nhóm 8 — Học viện Công nghệ Bưu chính Viễn thông (PTIT). All Rights Reserved.</b>
</p>
