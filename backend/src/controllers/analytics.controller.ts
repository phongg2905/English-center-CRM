/**
 * DỰ ÁN: ENGLISH CENTER CRM (EduFlow CRM)
 * MODULE: ANALYTICS & REPORTING (UC-04, TASK BE-06)
 * TÁC GIẢ: Long Phạm (@longphm11) - Backend Developer
 */

import { Request, Response, NextFunction } from 'express';
import { AnalyticsService } from '../services/analytics.service.js';
import { AuditLogService } from '../services/audit-log.service.js';
import { ApiResponse } from '../utils/response.js';
import { RevenuePeriod, ExportReportType, ExportFormat } from '../types/analytics.types.js';
import { AppError } from '../utils/AppError.js';

/**
 * Ma trận loại báo cáo được phép xuất theo vai trò (RBAC - SRS-01)
 * - ADMIN: toàn quyền
 * - SALES: dữ liệu tuyển sinh & hiệu suất tư vấn (không gồm doanh thu tài chính tổng)
 * - ACADEMIC: chỉ báo cáo sĩ số / tỷ lệ lấp đầy lớp học
 */
const EXPORT_PERMISSIONS: Record<string, string[]> = {
  SALES: ['leads', 'sales-leaderboard', 'channel-roi', 'occupancy'],
  ACADEMIC: ['occupancy'],
};

export class AnalyticsController {
  /**
   * @route GET /api/analytics/overview
   * @desc  Lấy tổng quan các chỉ số KPI điều hành cốt lõi
   */
  static async getOverview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data: any = await AnalyticsService.getOverview();
      const role = String((req as any).user?.role || '').toUpperCase();

      // Ẩn số liệu tài chính đối với các vai trò không phải Quản lý trung tâm
      if (role !== 'ADMIN' && data && typeof data === 'object') {
        delete data.totalRevenue;
        delete data.totalTransactions;
      }

      // Tư vấn viên xuất sắc (kèm doanh số) thuộc nhóm báo cáo hiệu suất Sales - chỉ ADMIN, SALES
      if (role !== 'ADMIN' && role !== 'SALES' && data && typeof data === 'object') {
        delete data.topPerformingConsultant;
      }

      ApiResponse.success(res, data, 'Lấy tổng quan chỉ số điều hành thành công');
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/funnel
   * @desc  Lấy báo cáo tỷ lệ chuyển đổi phễu tuyển sinh (Lead -> Test -> Enrolled)
   */
  static async getFunnel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate, sourceChannel, assignedSalesId } = req.query;

      const data = await AnalyticsService.getFunnel({
        startDate: startDate as string | undefined,
        endDate: endDate as string | undefined,
        sourceChannel: sourceChannel as string | undefined,
        assignedSalesId: assignedSalesId ? Number(assignedSalesId) : undefined,
      });

      ApiResponse.success(res, data, 'Lấy báo cáo phễu chuyển đổi thành công');
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/revenue
   * @desc  Lấy báo cáo doanh thu thực thu theo tuần/tháng/quý/năm
   */
  static async getRevenue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate, period, paymentMethod } = req.query;

      const data = await AnalyticsService.getRevenue({
        startDate: startDate as string | undefined,
        endDate: endDate as string | undefined,
        period: period as RevenuePeriod | undefined,
        paymentMethod: paymentMethod as string | undefined,
      });

      ApiResponse.success(res, data, 'Lấy báo cáo doanh thu thành công');
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/revenue/receipts
   * @desc  Lấy danh sách biên lai chi tiết khi nhấn vào một cột trong biểu đồ doanh thu
   */
  static async getRevenueReceiptsByPeriod(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate, period, periodLabel, paymentMethod } = req.query;

      const data = await AnalyticsService.getRevenueReceiptsByPeriod({
        startDate: startDate as string | undefined,
        endDate: endDate as string | undefined,
        period: period as RevenuePeriod | undefined,
        periodLabel: periodLabel as string | undefined,
        paymentMethod: paymentMethod as string | undefined,
      });

      ApiResponse.success(
        res,
        data,
        `Lấy danh sách biên lai kỳ ${data.periodLabel} thành công`
      );
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/sales-leaderboard
   * @desc  Lấy bảng xếp hạng hiệu suất tư vấn viên (Lead chốt, Win rate, Doanh số)
   */
  static async getLeaderboard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate, limit } = req.query;

      const data = await AnalyticsService.getLeaderboard({
        startDate: startDate as string | undefined,
        endDate: endDate as string | undefined,
        limit: limit ? Number(limit) : undefined,
      });

      ApiResponse.success(res, data, 'Lấy bảng xếp hạng tư vấn viên thành công', 200, {
        totalConsultants: data.length,
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/channel-roi
   * @desc  Lấy thống kê hiệu quả & ROI từng kênh Marketing (kèm nhóm học viên DIRECT)
   */
  static async getChannelROI(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { startDate, endDate } = req.query;

      const data = await AnalyticsService.getChannelROI({
        startDate: startDate as string | undefined,
        endDate: endDate as string | undefined,
      });

      const summary = AnalyticsService.buildChannelROISummary(data);
      ApiResponse.success(res, data, 'Lấy báo cáo hiệu quả & ROI kênh tuyển sinh thành công', 200, {
        summary,
        attributionNote:
          'Kênh marketing tính theo ngày tạo Lead (Cohort) để khớp chi phí quảng cáo. Nhóm DIRECT tính theo ngày ghi danh & ngày thu tiền.',
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/marketing-costs
   * @desc  Lấy chi phí marketing theo từng kênh trong một tháng (YYYY-MM)
   */
  static async getMarketingCosts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { periodMonth } = req.query;
      const data = await AnalyticsService.getMarketingCosts(periodMonth as string | undefined);
      ApiResponse.success(res, data, 'Lấy chi phí marketing thành công');
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route PUT /api/analytics/marketing-costs
   * @desc  Cập nhật chi phí quảng cáo theo từng kênh của một tháng (chỉ ADMIN)
   */
  static async saveMarketingCosts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { periodMonth, items } = req.body || {};
      const user = (req as any).user;
      const userId = user?.userId ?? user?.id ?? null;

      const data = await AnalyticsService.saveMarketingCosts(periodMonth, items, userId);

      const totalAmount = data.reduce((sum, item) => sum + item.amount, 0);
      await AuditLogService.log({
        userId,
        username: user?.username ?? 'system',
        userRole: user?.role ?? 'SYSTEM',
        ipAddress: req.ip ?? null,
        module: 'SETTINGS',
        action: 'UPDATE',
        targetId: String(periodMonth),
        targetLabel: `Chi phí Marketing ${periodMonth}`,
        description: `Cập nhật chi phí marketing tháng ${periodMonth} (tổng ${totalAmount.toLocaleString('vi-VN')} VND)`,
        metadata: {
          periodMonth,
          totalAmount,
          channels: data.map((d) => ({ channel: d.channel, amount: d.amount })),
        },
      });

      ApiResponse.success(res, data, `Đã lưu chi phí marketing tháng ${periodMonth}`);
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/class-occupancy
   * @desc  Lấy thống kê tỷ lệ lấp đầy phòng học và danh sách lớp
   */
  static async getClassOccupancy(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { courseId, status } = req.query;

      const data = await AnalyticsService.getClassOccupancy({
        courseId: courseId ? Number(courseId) : undefined,
        status: status as string | undefined,
      });

      ApiResponse.success(res, data, 'Lấy thống kê tỷ lệ lấp đầy phòng học thành công');
    } catch (error) {
      next(error);
    }
  }

  /**
   * @route GET /api/analytics/export
   * @desc  Xuất dữ liệu thô phục vụ báo cáo định dạng JSON hoặc CSV
   */
  static async exportData(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { type, format, startDate, endDate } = req.query;
      const role = String((req as any).user?.role || '').toUpperCase();

      if (role !== 'ADMIN') {
        const allowedTypes = EXPORT_PERMISSIONS[role] || [];
        if (!allowedTypes.includes(String(type))) {
          throw AppError.forbidden(
            `Vai trò [${role}] không có quyền xuất báo cáo loại [${type}]. Loại được phép: [${allowedTypes.join(', ') || 'không có'}]`
          );
        }
      }

      const result = await AnalyticsService.exportData({
        type: type as ExportReportType,
        format: format as ExportFormat | undefined,
        startDate: startDate as string | undefined,
        endDate: endDate as string | undefined,
      });

      if (result.format === 'csv') {
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
        res.status(200).send(result.data);
        return;
      }

      ApiResponse.success(res, result.data, 'Xuất dữ liệu báo cáo JSON thành công', 200, {
        filename: result.filename,
        count: Array.isArray(result.data) ? result.data.length : 1,
      });
    } catch (error) {
      next(error);
    }
  }
}
