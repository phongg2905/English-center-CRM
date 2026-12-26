import type { UserRole } from '../types/auth';

/**
 * Ma trận phân quyền theo tuyến đường (Route Permissions Matrix)
 * Định nghĩa danh sách các vai trò được phép truy cập từng màn hình trong ứng dụng.
 */
export const ROUTE_PERMISSIONS: Record<string, UserRole[]> = {
  // Bảng điều khiển tổng quan
  dashboard: ['ADMIN', 'SALES', 'ACADEMIC', 'TEACHER'],

  // Quản lý Khách hàng tiềm năng & Tuyển sinh
  leads: ['ADMIN', 'SALES', 'ACADEMIC'],

  // Khảo thí & Lịch thi Placement Test
  // (TEACHER chỉ xem & chấm điểm các thí sinh được Giáo vụ phân công phụ trách)
  tests: ['ADMIN', 'SALES', 'ACADEMIC', 'TEACHER'],

  // Quản lý Học viên & Ghi danh
  students: ['ADMIN', 'SALES', 'ACADEMIC', 'TEACHER'],

  // Quản lý Lớp học & Khóa học đào tạo
  classes: ['ADMIN', 'SALES', 'ACADEMIC', 'TEACHER'],

  // Báo cáo & Thống kê số liệu (Admin xem toàn bộ; Sales xem Phễu/Leaderboard; Giáo vụ xem Sĩ số/Phễu theo SRS-01)
  reports: ['ADMIN', 'SALES', 'ACADEMIC'],

  // Quản lý Tài khoản Nhân sự & Giảng viên (Admin Only)
  staff: ['ADMIN'],
  auditLogs: ['ADMIN'],

  // Cấu hình trung tâm & Thiết lập hệ thống (Admin Only)
  settings: ['ADMIN'],

  // Hồ sơ cá nhân người dùng (All Authenticated Staff)
  profile: ['ADMIN', 'SALES', 'ACADEMIC', 'TEACHER'],
};

/**
 * Ma trận phân quyền theo hành động cụ thể (Action Permissions Matrix)
 * Kiểm soát quyền thao tác trên từng nút bấm, modal và tính năng nhạy cảm.
 */
export const ACTION_PERMISSIONS = {
  // Khảo thí
  TEST_BOOK: ['ADMIN', 'SALES', 'ACADEMIC'] as UserRole[],
  TEST_ASSIGN_EXAMINER: ['ADMIN', 'ACADEMIC'] as UserRole[],
  TEST_SCORE: ['ADMIN', 'ACADEMIC', 'TEACHER'] as UserRole[],
  TEST_CANCEL_SHIFT: ['ADMIN', 'ACADEMIC'] as UserRole[],
  TEST_DELETE_CANDIDATE: ['ADMIN', 'ACADEMIC'] as UserRole[],

  // Khóa học & Lớp học
  COURSE_CREATE: ['ADMIN', 'ACADEMIC'] as UserRole[],
  COURSE_EDIT: ['ADMIN', 'ACADEMIC'] as UserRole[],
  COURSE_DELETE: ['ADMIN', 'ACADEMIC'] as UserRole[],
  CLASS_CREATE: ['ADMIN', 'ACADEMIC'] as UserRole[],
  CLASS_EDIT: ['ADMIN', 'ACADEMIC'] as UserRole[],
  CLASS_DELETE: ['ADMIN', 'ACADEMIC'] as UserRole[],
  // Đồng bộ với Backend: POST /api/enrollments/:id/transfer cho phép ADMIN, SALES, ACADEMIC
  CLASS_TRANSFER: ['ADMIN', 'SALES', 'ACADEMIC'] as UserRole[],

  // Ghi danh & Học phí
  // Chính thức duyệt / xếp học viên vào lớp: chỉ ADMIN và Giáo vụ (ACADEMIC)
  ENROLL_STUDENT: ['ADMIN', 'ACADEMIC'] as UserRole[],
  // Gửi yêu cầu đăng ký nhập học (chọn lớp đề xuất hoặc chờ xếp lớp + thu cọc trước)
  ENROLL_REQUEST_SUBMIT: ['ADMIN', 'SALES', 'ACADEMIC'] as UserRole[],
  // Duyệt / đổi lớp / từ chối yêu cầu đăng ký nhập học
  ENROLL_REQUEST_REVIEW: ['ADMIN', 'ACADEMIC'] as UserRole[],
  RECORD_PAYMENT: ['ADMIN', 'SALES', 'ACADEMIC'] as UserRole[],
  // Xem học phí, công nợ, trạng thái thanh toán (Giảng viên chỉ xem danh sách lớp/học viên - không xem tài chính)
  VIEW_TUITION: ['ADMIN', 'SALES', 'ACADEMIC'] as UserRole[],

  // Tuyển sinh & Lead
  LEAD_CREATE: ['ADMIN', 'SALES'] as UserRole[],
  LEAD_EDIT: ['ADMIN', 'SALES'] as UserRole[],
  LEAD_ASSIGN: ['ADMIN', 'SALES'] as UserRole[],
  LEAD_DELETE: ['ADMIN'] as UserRole[],

  // Báo cáo & Tài chính
  // Doanh thu thực thu là dữ liệu tài chính nhạy cảm - chỉ Quản lý trung tâm (SRS-01)
  REVENUE_REPORT: ['ADMIN'] as UserRole[],
  // Bảng xếp hạng tư vấn viên & hiệu quả kênh (chứa doanh số) - Giáo vụ không xem
  SALES_PERFORMANCE_REPORT: ['ADMIN', 'SALES'] as UserRole[],
  // Quản lý / nhập chi phí quảng cáo marketing để tính ROI thật
  MARKETING_COST_MANAGE: ['ADMIN'] as UserRole[],
  // Xuất báo cáo CSV (Loại báo cáo được xuất tự động lọc theo vai trò)
  EXPORT_REPORT: ['ADMIN', 'SALES', 'ACADEMIC'] as UserRole[],

  // Quản trị Nhân sự
  STAFF_MANAGE: ['ADMIN'] as UserRole[],
  STAFF_RESET_PASSWORD: ['ADMIN'] as UserRole[],
  STAFF_UPDATE_STATUS: ['ADMIN'] as UserRole[],
};

export type ActionPermissionKey = keyof typeof ACTION_PERMISSIONS;

/**
 * Kiểm tra xem vai trò hiện tại của người dùng có thuộc danh sách vai trò cho phép hay không
 */
export function hasRequiredRole(
  userRole?: UserRole | string | null,
  allowedRoles?: (UserRole | string)[]
): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  if (!userRole) return false;

  const normalizedUserRole = userRole.toUpperCase();
  return allowedRoles.some((r) => r.toUpperCase() === normalizedUserRole);
}

/**
 * Kiểm tra xem vai trò hiện tại có được phép thực hiện hành động nghiệp vụ hay không
 */
export function canPerformAction(
  userRole?: UserRole | string | null,
  action?: ActionPermissionKey
): boolean {
  if (!action || !ACTION_PERMISSIONS[action]) return true;
  return hasRequiredRole(userRole, ACTION_PERMISSIONS[action]);
}
