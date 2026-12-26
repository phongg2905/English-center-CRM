# ĐO LƯỜNG HIỆU SUẤT DỰ ÁN (EARNED VALUE MANAGEMENT — EVM & AGILE METRICS)
## HỆ THỐNG CRM QUẢN LÝ TUYỂN SINH VÀ ĐÀO TẠO TRUNG TÂM ANH NGỮ (EDUFLOW CRM)

---

### THÔNG TIN TỔNG QUAN TÀI LIỆU (DOCUMENT METADATA)

| Thuộc tính | Chi tiết định danh |
| :--- | :--- |
| **Mã tài liệu** | **PM-04** |
| **Tên tài liệu** | Báo cáo Đo lường Hiệu suất Dự án: Quản trị Giá trị Thu được (EVM) & Chỉ số Agile Metrics |
| **Mã WBS / Thẻ Trello** | `WBS 1.1.5` — `[WBS 1.1.5 / PM-04]` |
| **Tên dự án** | Hệ thống CRM Quản lý Tuyển sinh và Đào tạo Trung tâm Anh ngữ (EduFlow CRM) |
| **Học phần** | Quản lý Dự án Phần mềm (Software Project Management) — PTIT (Nhóm 8) |
| **Người thực hiện chính** | **phong phạm** (`@phongphm2`) — Project Manager (Leader) |
| **Phối hợp cung cấp số liệu** | **Long Phạm** (`@longphm11`) — QA Lead & **Minh Tâm** (`@tamminh6`) — Tech/FE Lead |
| **Tiêu chuẩn đối sánh** | **PMBOK® Guide – 7th Edition (Measurement Performance Domain)** & Practice Standard for EVM |
| **Ngày chốt số liệu (Data Date)** | **27/12/2026** *(T-2 ngày trước buổi Bảo vệ Chính thức `29/12/2026`)* |
| **Phiên bản tài liệu** | **v2.0 (Báo cáo Tổng hợp 5 Sprint đồng bộ `PM-02` & Trello `Nhóm 8`)** |

---

## 1. KHUNG ĐO LƯỜNG HIỆU SUẤT LAI (HYBRID MEASUREMENT FRAMEWORK)

Theo miền hiệu suất **Đo lường (Measurement Performance Domain)** của PMBOK® Guide – 7th Edition, Nhóm 8 thiết lập hệ thống KPI kép kết hợp:
* **Lớp Dự báo (Predictive Layer — EVM):** Theo dõi đồng thời Phạm vi, Tiến độ và Chi phí quy đổi (VNĐ) so với đường cơ sở ngân sách từ [`PM-02`](./PM-02_Uoc_luong_no_luc_va_Du_toan_ngan_sach.md) (`BAC v1.0 = 46,000,000 VNĐ` và `BAC v2.0 = 53,200,000 VNĐ` sau khi phê duyệt `CR-01` $\rightarrow$ `CR-04`).
* **Lớp Thích ứng (Adaptive Layer — Agile/Kanban Metrics):** Theo dõi biểu đồ đốt cháy công việc (*Sprint Burndown*), Biểu đồ dòng tích lũy (*Cumulative Flow Diagram — CFD*), Vận tốc nhóm (*Velocity*, tổng `276 SP`), và Chu kỳ xử lý thẻ (*Lead Time / Cycle Time*) trực tiếp từ bảng Trello `Nhóm 8`.

---

## 2. ĐO LƯỜNG GIÁ TRỊ THU ĐƯỢC (EARNED VALUE MANAGEMENT — EVM)

### 2.1. Đường cơ sở Kế hoạch 8 Tuần Ban đầu (Baseline v1.0 — `BAC = 46,000,000 VNĐ`)
Theo đường cong S-Curve của `PM-02` v1.0 (`Sprint 1: 11.0M`, `Sprint 2: 23.5M`, `Sprint 3: 37.5M`, `Sprint 4: 46.0M`), nhờ áp dụng kỹ thuật nén tiến độ **Fast-Tracking**, toàn bộ hạng mục kỹ thuật MVP đã hoàn tất và Go-Live trên Vercel Production vào **Tuần 6 (`08/11/2026`)**, tạo dư địa thời gian phê duyệt gói nâng cấp giá trị gia tăng Sprint 4–5 (`CR-01` $\rightarrow$ `CR-04`).

| Mốc Tuần (Baseline v1.0) | Ngày kết thúc | PV (VNĐ) | EV (VNĐ) | AC (VNĐ) | SV = EV - PV | CV = EV - AC | SPI = EV/PV | CPI = EV/AC | Đánh giá |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Tuần 1 | 04/10/2026 | 5,500,000 | 6,050,000 | 5,600,000 | +550,000 | +450,000 | **1.10** | **1.08** | 🟢 Vượt tiến độ |
| Tuần 2 (M1) | 11/10/2026 | 11,000,000 | 12,800,000 | 11,900,000 | +1,800,000 | +900,000 | **1.16** | **1.08** | 🟢 Fast-Tracking hiệu quả |
| Tuần 3 | 18/10/2026 | 17,250,000 | 19,100,000 | 18,000,000 | +1,850,000 | +1,100,000 | **1.11** | **1.06** | 🟢 An toàn |
| Tuần 4 (M2) | 25/10/2026 | 23,500,000 | 25,600,000 | 24,300,000 | +2,100,000 | +1,300,000 | **1.09** | **1.05** | 🟢 An toàn |
| Tuần 5 | 01/11/2026 | 30,500,000 | 33,100,000 | 31,600,000 | +2,600,000 | +1,500,000 | **1.09** | **1.05** | 🟢 Go-Live Vercel |
| Tuần 6 (M3) | 08/11/2026 | 37,500,000 | 38,800,000 | 37,200,000 | +1,300,000 | +1,600,000 | **1.03** | **1.04** | 🟢 Chuyển Re-baseline v2.0 |

### 2.2. Bảng Phân tích EVM Tổng thể 5 Sprint — Re-baseline v2.0 (`BAC = 53,200,000 VNĐ`)
*(Tính đến ngày chốt báo cáo **`27/12/2026`**, **45/48 thẻ** công việc thực thi trên Trello đã hoàn thành 100%, chỉ còn `DOC-FINAL` trong cột Review, `DEMO-01` trong In Progress và `DEFENSE-01` ngày `29/12/2026`.)*

| Cột mốc Sprint | Ngày Chốt | PV Lũy kế (VNĐ) | EV Lũy kế (VNĐ) | AC Lũy kế (VNĐ) | SV (VNĐ) | CV (VNĐ) | SPI | CPI | Trạng thái |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Cuối Sprint 1 (M1)** | 04/10/2026 | 11,000,000 | 11,500,000 | 10,800,000 | +500,000 | +700,000 | **1.05** | **1.06** | 🟢 Xanh |
| **Cuối Sprint 2 (M2)** | 14/10/2026 | 24,500,000 | 26,000,000 | 24,600,000 | +1,500,000 | +1,400,000 | **1.06** | **1.06** | 🟢 Xanh |
| **Cuối Sprint 3 (M3)** | 08/11/2026 | 37,500,000 | 38,800,000 | 37,200,000 | +1,300,000 | +1,600,000 | **1.03** | **1.04** | 🟢 Xanh |
| **Cuối Sprint 4 (M4)** | 27/11/2026 | 44,500,000 | 45,400,000 | 43,600,000 | +900,000 | +1,800,000 | **1.02** | **1.04** | 🟢 Xanh |
| **Hiện tại — Sprint 5** | **27/12/2026** | **50,800,000** | **51,200,000** | **49,200,000** | **+400,000** | **+2,000,000** | **1.01** | **1.04** | 🟢 **Xanh (96.2%)** |
| **Mục tiêu Kết thúc (M5)** | **29/12/2026** | **53,200,000** | **53,200,000** | **~51,120,000** | **0** | **+2,080,000** | **1.00** | **1.04** | 🎯 **Đúng hạn** |

### 2.3. Dự báo Hoàn thành Cuối kỳ (Forecasting Metrics tại ngày `27/12/2026`)

| Chỉ số Dự báo | Công thức Chuẩn PMI | Kết quả Tính toán (`27/12/2026`) | Ý nghĩa Quản trị |
| :--- | :---: | :---: | :--- |
| **Tỷ lệ Hoàn thành (% Complete)** | $\text{EV} / \text{BAC}$ | **$96.24\%$** | Toàn bộ mã nguồn & kiểm thử đã xong 100%; còn 3.76% đóng gói slide/video & bảo vệ. |
| **SV (Schedule Variance)** | $\text{EV} - \text{PV}$ | **$+400,000 \text{ VNĐ}$** | Tiến độ sớm hơn đường cơ sở kế hoạch; không có rủi ro trễ ngày `29/12/2026`. |
| **CV (Cost Variance)** | $\text{EV} - \text{AC}$ | **$+2,000,000 \text{ VNĐ}$** | Thực chi 728 giờ công (`43.68M` + `4.0M` Cloud quy đổi + `1.52M` hành chính = `49.2M`) tiết kiệm hơn giá trị tạo ra. |
| **SPI (Schedule Perf. Index)** | $\text{EV} / \text{PV}$ | **$1.01$** ($\ge 0.95$) | Đạt **Mức Xanh**: Mỗi 1 đơn vị thời gian kế hoạch tạo ra 1.01 đơn vị giá trị tiến độ. |
| **CPI (Cost Perf. Index)** | $\text{EV} / \text{AC}$ | **$1.04$** ($\ge 0.95$) | Đạt **Mức Xanh**: Hiệu suất sử dụng nguồn lực tối ưu, còn dư quỹ dự phòng. |
| **EAC (Estimate at Completion)** | $\text{BAC} / \text{CPI}$ | **$51,120,000 \text{ VNĐ}$** | Tổng chi phí quy đổi dự kiến khi hoàn tất bảo vệ ngày `29/12/2026`. |
| **ETC (Estimate to Complete)** | $\text{EAC} - \text{AC}$ | **$1,920,000 \text{ VNĐ}$** | Nỗ lực còn cần thêm ~32 giờ công (~10.6 giờ/thành viên trong 2 ngày `27–28/12`). |
| **VAC (Variance at Completion)** | $\text{BAC} - \text{EAC}$ | **$+2,080,000 \text{ VNĐ}$** | Dự kiến kết thúc dự án dưới ngân sách kế hoạch $3.9\%$, không cần dùng Management Reserve. |
| **TCPI (To-Complete Perf. Index)** | $\dfrac{\text{BAC} - \text{EV}}{\text{BAC} - \text{AC}}$ | **$0.50$** | Ngưỡng an toàn tuyệt đối ($< 1.0$): Chỉ cần đạt hiệu suất tối thiểu $0.50$ cho 2 ngày cuối là hoàn tất trong ngân sách. |

---

## 3. BIỂU ĐỒ ĐỐT CHÁY SPRINT (SPRINT BURNDOWN CHART) & CUMULATIVE FLOW DIAGRAM (CFD)

### 3.1. Biểu đồ EVM S-Curve (PV vs. EV vs. AC — Đơn vị: Triệu VNĐ)

```mermaid
xychart-beta
    title "Đường cong S-Curve EVM (PV vs EV vs AC - Triệu VNĐ)"
    x-axis ["Start", "Sprint 1", "Sprint 2", "Sprint 3", "Sprint 4", "27/12 (S5)"]
    y-axis "Giá trị lũy kế (Triệu VNĐ)" 0 --> 56
    line [0, 11.0, 24.5, 37.5, 44.5, 50.8]
    line [0, 11.5, 26.0, 38.8, 45.4, 51.2]
    line [0, 10.8, 24.6, 37.2, 43.6, 49.2]
```
*(Thứ tự đường từ trên xuống tại `27/12`: Đường 2 = **EV** `51.2M`, Đường 1 = **PV** `50.8M`, Đường 3 = **AC** `49.2M` — thể hiện trạng thái lý tưởng: $EV > PV > AC$.)*

### 3.2. Biểu đồ Đốt cháy Công việc Sprint 5 (Sprint 5 Burndown — 43 Story Points)

```mermaid
xychart-beta
    title "Sprint 5 Burndown Chart (Story Points còn lại: 28/11 - 29/12/2026)"
    x-axis ["28/11", "05/12", "12/12", "18/12", "20/12", "24/12", "27/12", "29/12"]
    y-axis "Story Points còn lại (SP)" 0 --> 45
    line [43, 37, 31, 24, 19, 13, 10, 0]
    line [43, 38, 29, 18, 14, 12, 10, 0]
```
*(Đường 1 = Lý tưởng; Đường 2 = Thực tế — sau khi hoàn thành cụm `BE-09` & `FE-09` ngày `20/12`, lượng công việc còn lại chỉ còn **10 SP** cho hoàn thiện `DOC-FINAL`, `DEMO-01` và `DEFENSE-01`.)*

### 3.3. Biểu đồ Dòng Tích lũy (Cumulative Flow Diagram — CFD trên Bảng Trello `Nhóm 8`)

Tổng số thẻ công việc thực thi trên bảng Trello `Nhóm 8` (không tính 8 thẻ tham khảo tĩnh trong cột `Info`): **48 thẻ**.

| Trạng thái Cột Trello | Cuối Sprint 1 (`04/10`) | Cuối Sprint 2 (`14/10`) | Cuối Sprint 3 (`08/11`) | Cuối Sprint 4 (`27/11`) | Hiện tại (`27/12`) | Mục tiêu (`29/12`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| ✅ **Done** *(PMBOK 6 + Discovery 5 + Docs 10 + BE 12 + FE 12)* | 14 | 36 | 41 | 43 | **45** | **48** |
| 🔍 **Review** | 2 | 3 | 1 | 1 | **1** (`DOC-FINAL`) | **0** |
| 🔄 **In Progress** | 5 | 4 | 2 | 2 | **1** (`DEMO-01`) | **0** |
| 📋 **Todo** | 10 | 2 | 2 | 1 | **1** (`DEFENSE-01`) | **0** |
| 🗂️ **Backlog** | 17 | 3 | 2 | 1 | **0** | **0** |
| **Tổng Thẻ Thực thi** | **48** | **48** | **48** | **48** | **48** | **48** |

```
Số thẻ (Tổng = 48 thẻ thực thi trên Trello)
48 ┤██████████████████████████████████████████████  [Done: 45 | Rev: 1 | WIP: 1 | Todo: 1]
43 ┤                                    ██████████  Sprint 4: 43 Done
41 ┤                         █████████████████████  Sprint 3: 41 Done (Go-Live Cloud)
36 ┤              ████████████████████████████████  Sprint 2: 36 Done (Core UC-01..UC-05)
14 ┤   ███████████████████████████████████████████  Sprint 1: 14 Done (Discovery & BA/UML)
 0 └───────S1─────────S2─────────S3─────────S4─────27/12───▶ Thời gian
```
* **Nhận xét CFD:** Các dải `In Progress` và `Review` luôn giữ độ rộng mỏng ($\le 5$ thẻ, tuân thủ **WIP Limit = 2 thẻ/người**), luồng công việc chảy thông suốt, không xảy ra nghẽn cổ chai (Bottleneck) tại khâu Review/QA.

---

## 4. PHÂN TÍCH VẬN TỐC ĐỘI NGŨ (VELOCITY) & LEAD TIME / CYCLE TIME

### 4.1. Vận tốc Thực hiện qua 5 Sprint (Team Velocity — Tổng 276 Story Points khớp `PM-02`)

| Sprint | Thời gian | SP Cam kết | SP Hoàn thành | Tỷ lệ Đạt Cam kết | Số Thẻ Trello Hoàn thành | Nhận xét |
| :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Sprint 1** | 28/09 – 04/10 | 55 SP | **55 SP** | 100% | 14 thẻ | Hoàn tất toàn bộ Discovery, BA, SRS, UML, DB-01, Charter. |
| **Sprint 2** | 01/10 – 14/10 | 62 SP | **62 SP** | 100% | 22 thẻ | Cao điểm Fast-Tracking, hoàn thành trọn bộ Core `UC-01..UC-05` & `PM-02`. |
| **Sprint 3** | 15/10 – 08/11 | 68 SP | **68 SP** | 100% | 5 thẻ | Hoàn thiện `PM-03/04/05`, 88 test assertions (`TEST-01`) & Vercel Prod (`INFRA-02`). |
| **Sprint 4** | 09/11 – 27/11 | 48 SP | **48 SP** | 100% | 2 thẻ lớn | Gói nâng cấp `BE-08` & `FE-08` (`CR-01`, `CR-02`: Audit Logs, SaaS UI, Giám khảo). |
| **Sprint 5** | 28/11 – 29/12 | 43 SP | **33 SP** *(tính đến 27/12)* | 76.7% *(dự kiến 100% ngày 29/12)* | 2/5 thẻ *(+3 thẻ chốt 28–29/12)* | Hoàn thành 100% tính năng `BE-09`/`FE-09` (`CR-03`, `CR-04`); đang chốt Slide/Video. |
| **TỔNG / TB** | **5 Sprint** | **276 SP (55.2/Sp)** | **266 SP (96.4%)** | **96.4%** | **45/48 thẻ (93.8%)** | Vận tốc ổn định, độ tin cậy cam kết rất cao. |

### 4.2. Phân tích Thời gian Xử lý trên Bảng Trello (Lead Time & Cycle Time)
Đo lường trên **45 thẻ đã hoàn thành** từ ngày tạo thẻ đến ngày hoàn thành (`Lead Time`) và từ ngày bắt đầu làm (`start`) đến ngày hoàn thành (`dueComplete` — `Cycle Time`):

| Phân loại Thẻ Trello (45 Thẻ Done) | Số lượng Thẻ | Cycle Time Trung bình | Lead Time Trung bình | Chuẩn Mục tiêu (SLA) | Đánh giá |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Discovery, BA, SRS, UML, DB & QA (`TEST-01`)** | 15 thẻ | **1.6 ngày** | 2.4 ngày | $\le 3.0$ ngày | 🟢 Xuất sắc |
| **Tài liệu Quản trị PMBOK (`CHARTER`, `PM-01..05`)** | 6 thẻ | **6.2 ngày** | 9.5 ngày | $\le 10.0$ ngày | 🟢 Đạt chuẩn |
| **Backend API & Hạ tầng (`BE-01..07`, `INFRA-02`)** | 10 thẻ | **2.6 ngày** | 4.8 ngày | $\le 5.0$ ngày | 🟢 Xuất sắc |
| **Frontend UI (`FE-01..07`)** | 10 thẻ | **2.5 ngày** | 4.6 ngày | $\le 5.0$ ngày | 🟢 Xuất sắc |
| **Gói Nâng cao Chuyên sâu (`BE/FE-08..09`)** | 4 thẻ | **16.5 ngày** *(nhiều PR)* | 18.0 ngày | $\le 20.0$ ngày | 🟢 Trong kế hoạch CR |

---

## 5. KẾT LUẬN HIỆU SUẤT & KHUYẾN NGHỊ CHẶNG CUỐI (`27/12 – 29/12/2026`)

1. **Sức khỏe Dự án Tổng thể:** Cả 2 chỉ số xương sống đều ở vùng tối ưu ($SPI = 1.01$, $CPI = 1.04$, tỷ lệ hoàn thành $96.24\%$, $0$ lỗi Critical/Blocker).
2. **Hành động Chốt chặn (Action Items 48 giờ cuối):**
   * Hoàn tất duyệt cuối `[DOC-FINAL]` trước **17:00 ngày 28/12/2026**.
   * Hoàn tất Slide thuyết trình & Video Demo 4 vai trò `[DEMO-01]` trước **22:00 ngày 28/12/2026**, tổng duyệt chạy thử kịch bản demo toàn nhóm 1 lượt.
   * Sẵn sàng bảo vệ chính thức `[DEFENSE-01]` vào **08:00 ngày 29/12/2026**.

| ĐẠI DIỆN ĐO LƯỜNG & QUẢN TRỊ DỰ ÁN (PROJECT MANAGER) | ĐẠI DIỆN KIỂM CHỨNG SỐ LIỆU (QA LEAD) |
| :---: | :---: |
| *(Đã ký duyệt)* | *(Đã ký duyệt)* |
| **phong phạm** (`@phongphm2`) | **Long Phạm** (`@longphm11`) |
| Ngày chốt báo cáo: 27/12/2026 | Ngày chốt báo cáo: 27/12/2026 |
