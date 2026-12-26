import { Router } from 'express';
import { EnrollmentController } from '../controllers/enrollment.controller.js';
import { EnrollmentRequestController } from '../controllers/enrollment-request.controller.js';
import { verifyToken, authorizeRoles } from '../middlewares/auth.middleware.js';

const router = Router();

// Yêu cầu xác thực JWT cho tất cả routes
router.use(verifyToken);

/**
 * @route POST /api/enrollments
 * @desc  Xếp lớp học viên trực tiếp (chỉ ADMIN & Giáo vụ — SALES gửi yêu cầu qua /requests)
 */
router.post(
  '/',
  authorizeRoles('ADMIN', 'ACADEMIC'),
  EnrollmentController.enrollStudent
);

/**
 * Luồng Đăng ký nhập học & Chờ Giáo vụ duyệt xếp lớp
 */
router.get(
  '/requests',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC'),
  EnrollmentRequestController.listRequests
);
router.post(
  '/requests',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC'),
  EnrollmentRequestController.submitRequest
);
router.post(
  '/requests/:id/approve',
  authorizeRoles('ADMIN', 'ACADEMIC'),
  EnrollmentRequestController.approveRequest
);
router.post(
  '/requests/:id/reject',
  authorizeRoles('ADMIN', 'ACADEMIC'),
  EnrollmentRequestController.rejectRequest
);

/**
 * @route GET /api/enrollments
 * @desc  Lấy danh sách các hồ sơ ghi danh / xếp lớp
 */
router.get(
  '/',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC', 'TEACHER'), // TEACHER: chỉ xem (lọc theo lớp phụ trách, ẩn học phí)
  EnrollmentController.getEnrollments
);

/**
 * @route GET /api/enrollments/:id
 * @desc  Lấy chi tiết một hồ sơ ghi danh
 */
router.get(
  '/:id',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC', 'TEACHER'), // TEACHER: chỉ xem (lọc theo lớp phụ trách, ẩn học phí)
  EnrollmentController.getEnrollmentById
);

/**
 * @route POST /api/enrollments/:id/payments
 * @desc  Ghi nhận thu học phí & cấp biên lai (REC-xxx)
 */
router.post(
  '/:id/payments',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC'),
  EnrollmentController.recordPayment
);

/**
 * @route GET /api/enrollments/:id/receipts
 * @desc  Lấy danh sách biên lai thu học phí của hồ sơ ghi danh
 */
router.get(
  '/:id/receipts',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC'),
  EnrollmentController.getPaymentReceipts
);

/**
 * @route POST /api/enrollments/:id/transfer
 * @desc  Chuyển lớp học cho học viên
 */
router.post(
  '/:id/transfer',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC'),
  EnrollmentController.transferClass
);

/**
 * @route PUT /api/enrollments/student/:studentId
 * @desc  Cập nhật hồ sơ học viên & thông tin liên hệ khẩn cấp phụ huynh (FR-CLASS-06)
 */
router.put(
  '/student/:studentId',
  authorizeRoles('ADMIN', 'SALES', 'ACADEMIC'),
  EnrollmentController.updateStudentProfile
);

/**
 * @route PATCH /api/enrollments/:id/status
 * @desc  Cập nhật trạng thái đào tạo của học viên (ENROLLED | TRANSFERRED | DROPPED | COMPLETED)
 */
router.patch(
  '/:id/status',
  authorizeRoles('ADMIN', 'ACADEMIC'),
  EnrollmentController.updateStatus
);

export default router;
