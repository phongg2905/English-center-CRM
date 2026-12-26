import { Request, Response, NextFunction } from 'express';
import { EnrollmentRequestService } from '../services/enrollment-request.service.js';
import { AuditLogService } from '../services/audit-log.service.js';
import { ApiResponse } from '../utils/response.js';

export class EnrollmentRequestController {
  /**
   * @route GET /api/enrollments/requests
   */
  static async listRequests(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const role = String(user?.role || '').toUpperCase();
      const userId = user?.userId ?? user?.id;

      const { status, requestedClassId, consultantId, search } = req.query;
      const effectiveConsultantId =
        role === 'SALES' ? Number(userId) : consultantId ? Number(consultantId) : undefined;

      const result = await EnrollmentRequestService.listRequests({
        status: status as string | undefined,
        requestedClassId: requestedClassId ? Number(requestedClassId) : undefined,
        consultantId: effectiveConsultantId,
        search: search as string | undefined,
      });

      ApiResponse.success(
        res,
        result.requests,
        'Lấy danh sách yêu cầu đăng ký nhập học thành công',
        200,
        { summary: result.summary }
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route POST /api/enrollments/requests
   */
  static async submitRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = (req as any).user;
      const consultantId = Number(user?.userId ?? user?.id ?? 1);

      const created = await EnrollmentRequestService.submitRequest(req.body, consultantId);

      await AuditLogService.log({
        userId: consultantId,
        username: user?.username ?? 'system',
        userRole: user?.role ?? 'SYSTEM',
        ipAddress: req.ip ?? null,
        module: 'STUDENTS',
        action: 'CREATE',
        targetId: String(created.id),
        targetLabel: `${created.studentCode} - ${created.studentName}`,
        description: created.requestedClassCode
          ? `Gửi yêu cầu đăng ký nhập học lớp [${created.requestedClassCode}] cho ${created.studentName}`
          : `Chuyển ${created.studentName} sang mục Đăng ký nhập học (chờ Giáo vụ xếp lớp)`,
        metadata: {
          status: created.status,
          requestedClassId: created.requestedClassId,
          depositAmount: created.depositAmount,
        },
      });

      ApiResponse.created(
        res,
        created,
        created.requestedClassCode
          ? `Đã gửi yêu cầu xếp lớp [${created.requestedClassCode}] chờ Giáo vụ duyệt`
          : 'Đã chuyển học viên sang danh sách chờ Giáo vụ xếp lớp'
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route POST /api/enrollments/requests/:id/approve
   */
  static async approveRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const requestId = parseInt(req.params.id, 10);
      const user = (req as any).user;
      const reviewerId = Number(user?.userId ?? user?.id ?? 1);

      const result = await EnrollmentRequestService.approveRequest(
        requestId,
        req.body || {},
        reviewerId
      );

      await AuditLogService.log({
        userId: reviewerId,
        username: user?.username ?? 'system',
        userRole: user?.role ?? 'SYSTEM',
        ipAddress: req.ip ?? null,
        module: 'STUDENTS',
        action: 'ENROLL',
        targetId: String(result.enrollment.id),
        targetLabel: `${result.enrollment.studentCode} -> ${result.enrollment.classCode}`,
        description: `Giáo vụ duyệt đăng ký nhập học & xếp ${result.enrollment.fullName} vào lớp ${result.enrollment.classCode}${result.receipt ? ` (tự động xuất biên lai ${result.receipt.receiptCode})` : ''}`,
        metadata: {
          requestId,
          enrollmentId: result.enrollment.id,
          receiptCode: result.receipt?.receiptCode || null,
        },
      });

      ApiResponse.success(
        res,
        result,
        result.receipt
          ? `Đã duyệt vào lớp ${result.enrollment.classCode} và phát hành biên lai ${result.receipt.receiptCode}`
          : `Đã duyệt học viên vào lớp ${result.enrollment.classCode}`
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route POST /api/enrollments/requests/:id/reject
   */
  static async rejectRequest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const requestId = parseInt(req.params.id, 10);
      const user = (req as any).user;
      const reviewerId = Number(user?.userId ?? user?.id ?? 1);

      const updated = await EnrollmentRequestService.rejectRequest(
        requestId,
        req.body?.reason,
        reviewerId
      );

      await AuditLogService.log({
        userId: reviewerId,
        username: user?.username ?? 'system',
        userRole: user?.role ?? 'SYSTEM',
        ipAddress: req.ip ?? null,
        module: 'STUDENTS',
        action: 'UPDATE',
        targetId: String(requestId),
        targetLabel: `${updated.studentCode} - ${updated.studentName}`,
        description: `Giáo vụ từ chối yêu cầu đăng ký nhập học của ${updated.studentName}: ${updated.rejectionReason}`,
      });

      ApiResponse.success(
        res,
        updated,
        updated.depositAmount > 0
          ? 'Đã từ chối yêu cầu. Vui lòng kiểm tra xử lý hoàn/chuyển tiền đặt cọc cho học viên.'
          : 'Đã từ chối yêu cầu đăng ký nhập học'
      );
    } catch (error) {
      next(error);
    }
  }
}
