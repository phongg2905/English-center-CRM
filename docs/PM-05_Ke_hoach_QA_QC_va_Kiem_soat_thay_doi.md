# KẾ HOẠCH ĐẢM BẢO CHẤT LƯỢNG (QA/QC) & QUY TRÌNH KIỂM SOÁT THAY ĐỔI (CHANGE CONTROL)
## HỆ THỐNG CRM QUẢN LÝ TUYỂN SINH VÀ ĐÀO TẠO TRUNG TÂM ANH NGỮ (EDUFLOW CRM)

---

### THÔNG TIN TỔNG QUAN TÀI LIỆU (DOCUMENT METADATA)

| Thuộc tính | Chi tiết định danh |
| :--- | :--- |
| **Mã tài liệu** | **PM-05** |
| **Tên tài liệu** | Kế hoạch Đảm bảo Chất lượng (QA/QC, CoQ, DoR/DoD) & Quy trình Kiểm soát Thay đổi (Change Control) |
| **Mã WBS / Thẻ Trello** | `WBS 1.1.6` — `[WBS 1.1.6 / PM-05]` |
| **Tên dự án** | Hệ thống CRM Quản lý Tuyển sinh và Đào tạo Trung tâm Anh ngữ (EduFlow CRM) |
| **Học phần** | Quản lý Dự án Phần mềm (Software Project Management) — PTIT (Nhóm 8) |
| **Người thực hiện chính** | **Minh Tâm** (`@tamminh6`) — Technical Architect & Frontend Lead |
| **Phối hợp & Phê duyệt** | **phong phạm** (`@phongphm2`) — Project Manager & **Long Phạm** (`@longphm11`) — QA Lead |
| **Tiêu chuẩn đối sánh** | **PMBOK® Guide – 7th Edition (Delivery & Quality)**, ISO/IEC 25010 & Scrum Guide 2020 |
| **Phiên bản & Ngày cập nhật** | **v2.0** (Ban hành v1.0 ngày `22/10/2026`; cập nhật Change Log CR-01..CR-04 ngày `27/12/2026`) |

---

## 1. PHÂN TÍCH CHI PHÍ CHẤT LƯỢNG (COST OF QUALITY — CoQ)

Theo nguyên lý *Phòng ngừa tốt hơn Kiểm tra (Prevention over Inspection)* của PMBOK® Guide – 7th Edition, Nhóm 8 phân bổ ngân sách chất lượng tập trung vào **Chi phí Tuân thủ (Cost of Conformance)** để triệt tiêu tối đa **Chi phí Không tuân thủ (Cost of Non-Conformance)** khi hệ thống vận hành.

### 1.1. Bảng Định lượng Chi phí Chất lượng Thực tế (Trên tổng 728 giờ công thực tế / `43.68M` Labor trong `49.2M` AC)

| Nhóm Chi phí CoQ | Danh mục Hoạt động Thực tế trong EduFlow CRM | Giờ công Thực tế | Chi phí Quy đổi ($60\text{k/h}$) | Tỷ trọng trên CoQ |
| :--- | :--- | :---: | :---: | :---: |
| **1. Chi phí Phòng ngừa**<br>*(Prevention Costs — Tuân thủ)* | Thiết lập TypeScript Strict Mode, ESLint/Prettier, chuẩn hóa Design System (`DES-01`), thiết kế ràng buộc CSDL 3NF/CHECK/UNIQUE (`DB-02`), đào tạo chéo & viết tài liệu Swagger OpenAPI. | **48.0 giờ** | **2,880,000 VNĐ** | **40.0%** |
| **2. Chi phí Đánh giá**<br>*(Appraisal Costs — Tuân thủ)* | Review Pull Request chéo trên GitHub (38+ PR), xây dựng & chạy **08 bộ script kiểm thử tự động** (`88 assertions`, `TEST-01`), kiểm thử bảo mật RBAC & kiểm tra build `tsc -b && vite build`. | **46.0 giờ** | **2,760,000 VNĐ** | **38.3%** |
| **3. Chi phí Thất bại Nội bộ**<br>*(Internal Failure — Không tuân thủ)* | Sửa lỗi logic/UI phát hiện trước khi merge: sửa lỗi Drawer hiển thị (PR #33), chuẩn hóa bcrypt (PR #34), xử lý lỗi fallback mock khi cold-start doanh thu, sửa tràn CSS dọc (`DashboardPage`/`ReportsPage`), giải quyết merge conflict. | **22.0 giờ** | **1,320,000 VNĐ** | **18.3%** |
| **4. Chi phí Thất bại Ngoại bộ**<br>*(External Failure — Không tuân thủ)* | Hotfix sau khi đẩy lên Vercel Production: cấu hình lại Swagger UI qua CDN & định tuyến serverless `/api/*` (PR #35–#37). Không phát sinh lỗi mất dữ liệu khách hàng. | **4.0 giờ** | **240,000 VNĐ** | **3.4%** |
| **TỔNG CHI PHÍ CHẤT LƯỢNG (CoQ)** | **Tỷ lệ Tuân thủ / Không tuân thủ = $78.3\% \;:\; 21.7\%$** | **120.0 giờ** *(16.5% Labor)* | **7,200,000 VNĐ** | **100.0%** |

* **Nhận định chuyên môn:** Tỷ trọng Chi phí Phòng ngừa & Đánh giá đạt **$78.3\%$** giúp giảm thiểu lỗi lọt ra môi trường Production xuống mức cực thấp ($3.4\%$), bảo vệ tuyệt đối chỉ số $CPI = 1.04$ (`PM-04`).

---

## 2. QUY CHUẨN KỸ THUẬT & CODING CONVENTIONS

### 2.1. Quy chuẩn TypeScript, ESLint & Cấu trúc Mã nguồn
1. **TypeScript Strict Types:** Bắt buộc bật `"strict": true`, `"noUnusedLocals": true` trong `tsconfig.json`; cấm sử dụng `any` không có lý do; mọi DTO Request/Response và Entity CSDL đều khai báo `interface`/`type` tường minh tại `src/types/` và `src/api/`.
2. **Kiến trúc Phân tầng Backend (3-Tier Clean Architecture):**
   * `routes/` (định tuyến + gắn middleware `verifyToken`, `authorizeRoles`) $\rightarrow$ `controllers/` (parse request, trả response) $\rightarrow$ `services/` (logic nghiệp vụ & transaction) $\rightarrow$ `repositories/` (SQL parameterized queries chống SQL Injection `$1, $2...`).
3. **Quy ước Đặt tên (Naming Convention):**
   * File React Component: `PascalCase.tsx` (`EnrollmentRequestsPanel.tsx`, `DashboardDrilldownModal.tsx`).
   * File Backend & Utility: `kebab-case.ts` (`enrollment.service.ts`, `placement-test.repository.ts`).
   * Biến & Hàm: `camelCase`; Hằng số & Enum trạng thái: `UPPER_SNAKE_CASE` (`TEST_SCHEDULED`, `PENDING`, `APPROVED`); Cột CSDL PostgreSQL: `snake_case`.
4. **Quy ước Git Branch & Commit (Conventional Commits):**
   * Nhánh: `feat/<ma-task>-<mo-ta>`, `fix/<mo-ta>`, `docs/<ma-tai-lieu>`.
   * Commit message: `feat(enrollments): add academic approval workflow`, `fix(analytics): remove cold-start mock fallback`, `docs(pmbok): sync PM-01..05`.

### 2.2. Quy chuẩn Thiết kế RESTful API
* **Định danh tài nguyên:** Danh từ số nhiều, chữ thường (`/api/leads`, `/api/placement-tests`, `/api/enrollments/requests`, `/api/analytics/marketing-costs`).
* **Chuẩn HTTP Status Code:** `200 OK`, `201 Created`, `400 Bad Request` (lỗi validate dữ liệu / `BR-02`), `401 Unauthorized` (thiếu/hết hạn JWT), `403 Forbidden` (sai vai trò RBAC), `404 Not Found`, `409 Conflict` (trùng SĐT `BR-01`, trùng lịch thi/giám khảo `BR-03`, đầy sĩ số lớp `BR-04`), `500 Internal Server Error`.
* **Cấu trúc JSON thống nhất:**
  ```json
  { "success": true, "message": "Mô tả kết quả tiếng Việt rõ ràng", "data": {} }
  ```

---

## 3. TIÊU CHÍ SẴN SÀNG (DoR) & TIÊU CHÍ HOÀN THÀNH (DoD)

### 3.1. Definition of Ready (DoR) — Điều kiện Đưa Thẻ Trello vào Sprint
Một thẻ công việc chỉ được kéo từ `Backlog` sang `Todo` / `In Progress` khi thỏa mãn đủ 5 tiêu chí:
- [x] Có mã định danh chuẩn (`[BE-xx]`, `[FE-xx]`, `[PM-xx]`, `[INFRA-xx]`) và gắn nhãn chuyên môn + nhãn Sprint.
- [x] Mô tả rõ **Mục tiêu (Objective)** và **Tiêu chí Chấp nhận (Acceptance Criteria)** hoặc checklist công việc cụ thể.
- [x] Đã ước lượng Story Points (Planning Poker) và xác định rõ **Người phụ trách (Member)** cùng ngày `Start / Due`.
- [x] Mọi phụ thuộc tiền nhiệm (ví dụ Schema SQL hoặc hợp đồng Swagger API) đã sẵn sàng hoặc có mock rõ ràng.
- [x] Không vượt quá giới hạn công việc đang mở (**WIP Limit $\le 2$ thẻ/thành viên**).

### 3.2. Definition of Done (DoD) — Điều kiện Nghiệm thu Kéo Thẻ sang `Done`

| Loại Sản phẩm Bàn giao | Bộ Tiêu chuẩn Nghiệm thu Bắt buộc (Definition of Done) |
| :--- | :--- |
| **A. Module Backend API (`BE-*`, `INFRA-*`)** | 1. Mã nguồn biên dịch TypeScript `npx tsc --noEmit` đạt **0 lỗi**.<br>2. Áp dụng đầy đủ `verifyToken` + `authorizeRoles` đúng ma trận RBAC 4 vai trò.<br>3. Mọi câu lệnh SQL dùng tham số hóa (`$1, $2`), thao tác ghi nhiều bảng bọc trong `BEGIN ... COMMIT` ACID Transaction.<br>4. Cập nhật tài liệu Swagger (`/api/docs`) và vượt qua script test tự động tương ứng (`npm run test:*`).<br>5. Pull Request được ít nhất 01 thành viên khác review và merge sạch vào `main`. |
| **B. Module Frontend UI (`FE-*`)** | 1. Build sản xuất `npm run build` (`tsc -b && vite build`) thành công **0 lỗi / 0 warning nghiêm trọng**.<br>2. Tích hợp dữ liệu thực từ Backend API, xử lý đầy đủ trạng thái Loading, Empty State và Error Toast.<br>3. Hiển thị gọn gàng, không tràn bố cục dọc/ngang trên độ phân giải `1366×768` và `1920×1080`.<br>4. Kiểm tra thực tế bằng các tài khoản mẫu tương ứng (`ADMIN`, `SALES`, `ACADEMIC`, `TEACHER`). |
| **C. Tài liệu Quản trị & Phân tích (`PM-*`, `BA-*`, `SRS-*`, `TEST-*`)** | 1. Tuân thủ mẫu chuẩn PTIT & PMBOK 7 / IEEE 830, đầy đủ bảng Metadata và sơ đồ trực quan.<br>2. Số liệu khớp chéo 100% giữa các tài liệu liên quan (`CHARTER-01`, `PM-01` $\rightarrow$ `PM-05`, `TEST-01`) và mã nguồn thực tế.<br>3. Được Project Manager (`phong phạm`) duyệt và đánh dấu `dueComplete: true` trên Trello. |

---

## 4. QUY TRÌNH 5 BƯỚC KIỂM SOÁT THAY ĐỔI (CHANGE CONTROL PROCESS)

Mọi đề xuất bổ sung tính năng, thay đổi quy trình nghiệp vụ hoặc điều chỉnh mốc tiến độ sau khi đã chốt đường cơ sở đều bắt buộc đi qua **Hội đồng Kiểm soát Thay đổi (Change Control Board — CCB)** gồm Project Manager (`phong phạm`) và 2 Tech/QA Leads (`Long Phạm`, `Minh Tâm`).

```mermaid
flowchart LR
    B1["Bước 1: Đề xuất CR<br/>Lập Phiếu Change Request<br/>mô tả nhu cầu & phạm vi"] --> B2["Bước 2: Đánh giá Tác động<br/>Phân tích ảnh hưởng Phạm vi,<br/>Tiến độ CPM, Chi phí & Rủi ro"]
    B2 --> B3{"Bước 3: CCB Phê duyệt<br/>(PM + Tech/QA Leads)"}
    B3 -->|"Từ chối / Hoãn"| REJ["Ghi nhận Future Scope<br/>(Out-of-Scope Backlog)"]
    B3 -->|"Phê duyệt"| B4["Bước 4: Cập nhật Baseline<br/>Tạo thẻ Trello, cập nhật<br/>PM-01/02/04 & Triển khai"]
    B4 --> B5["Bước 5: Kiểm thử & Đóng CR<br/>QA xác minh DoD, cập nhật<br/>Change Log & thông báo nhóm"]

    style B3 fill:#fef3c7,stroke:#d97706,color:#000
    style B4 fill:#dcfce7,stroke:#16a34a,color:#000
    style REJ fill:#fee2e2,stroke:#dc2626,color:#000
```

---

## 5. MẪU PHIẾU ĐỀ XUẤT THAY ĐỔI (CHANGE REQUEST FORM) & NHẬT KÝ THAY ĐỔI THỰC TẾ

### 5.1. Mẫu Phiếu Đề xuất Thay đổi Chuẩn (Change Request Form Template)

```markdown
========================================================================
              PHIẾU ĐỀ XUẤT THAY ĐỔI (CHANGE REQUEST FORM)
========================================================================
Mã CR:           CR-XX                  Ngày lập:    DD/MM/YYYY
Người đề xuất:   [Họ tên / Vai trò]     Mức ưu tiên: [Khẩn cấp / Cao / TB]
Phân hệ ảnh hưởng: [ ] Backend  [ ] Frontend  [ ] Database  [ ] Tài liệu PMBOK

1. MÔ TẢ THAY ĐỔI & LÝ DO KINH DOANH:
   - Hiện trạng (As-Is): ...
   - Đề xuất mới (To-Be): ...
   - Giá trị mang lại cho người dùng / Hội đồng bảo vệ: ...

2. PHÂN TÍCH TÁC ĐỘNG (IMPACT ANALYSIS):
   - Tác động Phạm vi (Scope):        +... Story Points / Bảng DB mới: ...
   - Tác động Tiến độ (Schedule):     Có ảnh hưởng ngày bảo vệ 29/12? [Có/Không]
   - Tác động Chi phí (Cost/Effort):  +... giờ công (~... VNĐ quy đổi)
   - Tác động Rủi ro & QA:            Rủi ro mới & Test Cases bổ sung

3. QUYẾT ĐỊNH CỦA HỘI ĐỒNG KIỂM SOÁT THAY ĐỔI (CCB DECISION):
   [ ] Phê duyệt (Approved)   [ ] Từ chối (Rejected)   [ ] Hoãn (Deferred)
   Ý kiến chỉ đạo của PM: ..............................................
   Ký duyệt: phong phạm (PM) | Long Phạm (SA/QA) | Minh Tâm (Tech Lead)
========================================================================
```

### 5.2. Nhật ký Kiểm soát Thay đổi Thực tế (Approved Change Log — Sprint 4 & Sprint 5)

Nhờ hoàn thành MVP sớm ở Sprint 3 (`08/11/2026`), CCB đã phê duyệt **04 phiếu CR giá trị cao** (và từ chối 02 đề xuất ngoài phạm vi: *Cổng thanh toán VNPay thực* và *App Mobile iOS/Android* để tránh Scope Creep `RSK-04`):

| Mã CR | Ngày duyệt | Nội dung Thay đổi được Phê duyệt | Tác động Nỗ lực | Thẻ Trello Triển khai | Trạng thái |
| :---: | :---: | :--- | :---: | :---: | :---: |
| **CR-01** | 09/11/2026 | Bổ sung **System Settings**, **Audit Logs** (`audit_logs`), **Frontend RBAC 4 vai trò** và **Tái thiết kế giao diện SaaS + Master-Detail Lớp học** giúp tra cứu mượt khi trung tâm mở rộng. | +36 giờ (14 SP) | `[BE-08]`, `[FE-08]` | ✅ Đã đóng (`21/11`) |
| **CR-02** | 22/11/2026 | Ràng buộc chỉ xếp lớp học viên ở trạng thái `ENROLLED`; bổ sung **Phân công Giám khảo chấm Placement Test kèm thuật toán cảnh báo/chặn trùng lịch giảng dạy** và **Dashboard riêng cho 4 vai trò**. | +28 giờ (11 SP) | `[BE-08]`, `[FE-09]` | ✅ Đã đóng (`27/11`) |
| **CR-03** | 10/12/2026 | Bổ sung bảng `marketing_costs` đo **Marketing ROI thực tế**, **Modal Drilldown chi tiết** khi bấm biểu đồ Doanh thu/Phễu tuyển sinh, **Đặt lịch Test ngay trong hồ sơ Lead**, và **Luồng Yêu cầu Nhập học – Giáo vụ Duyệt xếp lớp** (`enrollment_requests` kèm tự động chuyển tiền cọc sang `payment_receipts`). | +44 giờ (17 SP) | `[BE-09]`, `[FE-09]` | ✅ Đã đóng (`20/12`) |
| **CR-04** | 21/12/2026 | **Re-baseline v2.0** đồng bộ toàn bộ bảng Trello (`Nhóm 8`) và bộ tài liệu `PM-01` $\rightarrow$ `PM-05` theo chu kỳ 5 Sprint thực tế và lịch Bảo vệ Chính thức **29/12/2026**. | +12 giờ (4 SP) | `[PM-01..05]`, `[DEFENSE-01]` | ✅ Đã đóng (`27/12`) |

---

## 6. KỊCH BẢN HỌP RÚT KINH NGHIỆM SPRINT (SPRINT RETROSPECTIVE GUIDE & LOG)

### 6.1. Kịch bản Điều phối Cuộc họp Retrospective (45 phút cuối mỗi Sprint)
1. **Khởi động & Thu thập Dữ liệu (10 phút):** Đối chiếu bảng Trello, chỉ số Velocity, tỷ lệ Pass test và các lỗi phát sinh trong Sprint.
2. **Thảo luận theo khung *Start – Stop – Continue* (20 phút):**
   * 🟢 **Continue (Tiếp tục phát huy):** Thực hành tốt giúp tăng tốc độ hoặc chất lượng.
   * 🔴 **Stop (Ngừng ngay):** Thói quen gây xung đột code, trễ review hoặc tràn giao diện.
   * 🔵 **Start (Bắt đầu áp dụng):** Cải tiến cụ thể cho Sprint kế tiếp.
3. **Chốt Hành động Cải tiến — Action Items (15 phút):** Chọn tối đa 2–3 hành động khả thi, gán chủ sở hữu và kiểm chứng lại ở Sprint sau.

### 6.2. Tóm tắt Bài học Kinh nghiệm Thực tế qua 5 Sprint (Lessons Learned Log)

| Sprint | Điểm làm tốt (Continue) | Điểm cần khắc phục (Stop / Issue) | Cải tiến đã áp dụng (Start / Action Taken) |
| :---: | :--- | :--- | :--- |
| **Sprint 1** | Hoàn thành nhanh bộ tài liệu BA/SRS/UML & ERD đồng nhất trong 1 tuần. | Một số tài liệu viết song song bị lệch tên vai trò (`Consultant` vs `Sales`). | Chuẩn hóa bảng thuật ngữ chung (`ADMIN`, `SALES`, `ACADEMIC`, `TEACHER`) ngay đầu Sprint 2. |
| **Sprint 2** | Fast-Tracking giúp hoàn thành trọn bộ `UC-01..UC-05` vượt tiến độ. | Xung đột merge tại `AppRoutes.tsx` và `routes/index.ts` (`RSK-01`). | Bắt buộc `git pull origin main` trước khi mở PR và tách nhỏ thẻ FE (`FE-04A/B`, `FE-05A/B`). |
| **Sprint 3** | 88/88 Assertions kiểm thử tự động Pass, triển khai Vercel thành công. | Swagger UI lỗi tải tĩnh trên serverless; thiếu kiểm tra che mờ SĐT. | Chuyển Swagger UI sang CDN (PR #35–#37), bổ sung Phone Masking & DB Constraints (PR #38). |
| **Sprint 4** | Giao diện SaaS & Master-Detail Lớp học gọn gàng; chặn trùng lịch dạy giám khảo hiệu quả. | Một số thẻ KPI ở Dashboard bị tràn chiều cao trên màn hình nhỏ. | Siết chặt quy chuẩn CSS flex/grid overflow và thêm kiểm tra trực quan ở `1366×768`. |
| **Sprint 5** | Luồng Yêu cầu Nhập học tách bạch quyền `SALES` – `ACADEMIC` rất sát thực tế trung tâm. | Phát hiện một số thẻ Trello cũ quên đặt hạn chót và thiếu nhãn Sprint. | Đồng bộ toàn bộ 11 nhãn, ngày `Start/Due`, cột Trello và hoàn thiện đủ `PM-01` $\rightarrow$ `PM-05` trước ngày bảo vệ `29/12/2026`. |

---

## 7. PHÊ DUYỆT TÀI LIỆU (DOCUMENT SIGNOFF)

| NGƯỜI SOẠN THẢO (TECH / FRONTEND LEAD) | NGƯỜI KIỂM DUYỆT (QA LEAD) | NGƯỜI PHÊ DUYỆT (PROJECT MANAGER) |
| :---: | :---: | :---: |
| *(Đã ký duyệt)* | *(Đã ký duyệt)* | *(Đã ký duyệt)* |
| **Minh Tâm** (`@tamminh6`) | **Long Phạm** (`@longphm11`) | **phong phạm** (`@phongphm2`) |
| Cập nhật v2.0: 27/12/2026 | Cập nhật v2.0: 27/12/2026 | Cập nhật v2.0: 27/12/2026 |
