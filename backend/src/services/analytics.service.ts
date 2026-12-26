/**
 * DỰ ÁN: ENGLISH CENTER CRM (EduFlow CRM)
 * MODULE: ANALYTICS & REPORTING (UC-04, TASK BE-06)
 * TÁC GIẢ: Long Phạm (@longphm11) - Backend Developer
 */

import { AnalyticsRepository, MARKETING_CHANNELS } from '../repositories/analytics.repository.js';
import {
  DateRangeFilter,
  FunnelAnalyticsResponse,
  RevenueAnalyticsResponse,
  RevenuePeriod,
  RevenueReceiptsByPeriodResponse,
  SalesConsultantPerformance,
  MarketingChannelROI,
  MarketingChannelROISummary,
  MarketingCostItem,
  UpsertMarketingCostInput,
  CapacityAnalyticsResponse,
  ExecutiveOverviewResponse,
  ExportFilterQuery,
} from '../types/analytics.types.js';
import { AppError } from '../utils/AppError.js';

export class AnalyticsService {
  /**
   * Lấy thống kê tỷ lệ chuyển đổi phễu tuyển sinh
   */
  static async getFunnel(filter: DateRangeFilter & {
    sourceChannel?: string;
    assignedSalesId?: number;
  }): Promise<FunnelAnalyticsResponse> {
    this.validateDateRange(filter.startDate, filter.endDate);
    return AnalyticsRepository.getFunnelAnalytics(filter);
  }

  /**
   * Lấy báo cáo doanh thu theo chu kỳ (ngày / tuần / tháng / quý / năm)
   */
  static async getRevenue(filter: DateRangeFilter & {
    period?: RevenuePeriod;
    paymentMethod?: string;
  }): Promise<RevenueAnalyticsResponse> {
    this.validateDateRange(filter.startDate, filter.endDate);
    return AnalyticsRepository.getRevenueAnalytics(filter);
  }

  /**
   * Lấy danh sách biên lai thanh toán chi tiết của một chu kỳ doanh thu (drilldown từ cột biểu đồ)
   */
  static async getRevenueReceiptsByPeriod(filter: DateRangeFilter & {
    period?: RevenuePeriod;
    periodLabel?: string;
    paymentMethod?: string;
  }): Promise<RevenueReceiptsByPeriodResponse> {
    this.validateDateRange(filter.startDate, filter.endDate);

    const validPeriods: RevenuePeriod[] = ['day', 'week', 'month', 'quarter', 'year'];
    const period: RevenuePeriod = filter.period || 'month';
    if (!validPeriods.includes(period)) {
      throw new AppError(
        `Chu kỳ '${period}' không hợp lệ. Chỉ chấp nhận: ${validPeriods.join(', ')}`,
        400
      );
    }

    const periodLabel = filter.periodLabel ? String(filter.periodLabel).trim() : undefined;

    return AnalyticsRepository.getRevenueReceiptsByPeriod({
      startDate: filter.startDate,
      endDate: filter.endDate,
      paymentMethod: filter.paymentMethod,
      period,
      periodLabel: periodLabel || undefined,
    });
  }

  /**
   * Lấy bảng xếp hạng hiệu suất tư vấn viên
   */
  static async getLeaderboard(filter: DateRangeFilter & {
    limit?: number;
  }): Promise<SalesConsultantPerformance[]> {
    this.validateDateRange(filter.startDate, filter.endDate);
    return AnalyticsRepository.getSalesLeaderboard(filter);
  }

  /**
   * Lấy báo cáo hiệu quả và ROI từng kênh Marketing
   */
  static async getChannelROI(filter: DateRangeFilter): Promise<MarketingChannelROI[]> {
    this.validateDateRange(filter.startDate, filter.endDate);
    return AnalyticsRepository.getMarketingChannelROI(filter);
  }

  /**
   * Tính các chỉ số tổng hợp cho báo cáo Hiệu quả & ROI kênh Marketing
   * (ROI/CPL/CAC tổng chỉ tính trên 5 kênh Marketing, tách riêng nhóm học viên DIRECT)
   */
  static buildChannelROISummary(channels: MarketingChannelROI[]): MarketingChannelROISummary {
    const marketingChannels = channels.filter((c) => !c.isDirect);
    const directChannel = channels.find((c) => c.isDirect);

    const marketingLeads = marketingChannels.reduce((sum, c) => sum + c.totalLeads, 0);
    const marketingEnrolled = marketingChannels.reduce((sum, c) => sum + c.enrolledCount, 0);
    const marketingRevenue = marketingChannels.reduce((sum, c) => sum + c.totalRevenue, 0);
    const totalCost = marketingChannels.reduce((sum, c) => sum + c.totalCost, 0);
    const directEnrolled = directChannel?.enrolledCount || 0;
    const directRevenue = directChannel?.totalRevenue || 0;
    const totalRevenue = marketingRevenue + directRevenue;
    const netProfit = marketingRevenue - totalCost;

    return {
      marketingLeads,
      marketingEnrolled,
      marketingRevenue,
      directEnrolled,
      directRevenue,
      totalRevenue,
      totalCost,
      netProfit,
      overallRoiPercentage:
        totalCost > 0 ? Number((((marketingRevenue - totalCost) / totalCost) * 100).toFixed(1)) : null,
      overallCpl: totalCost > 0 && marketingLeads > 0 ? Math.round(totalCost / marketingLeads) : null,
      overallCac: totalCost > 0 && marketingEnrolled > 0 ? Math.round(totalCost / marketingEnrolled) : null,
      hasCostData: totalCost > 0,
    };
  }

  /**
   * Lấy chi phí marketing theo từng kênh của một tháng (YYYY-MM)
   */
  static async getMarketingCosts(periodMonth?: string): Promise<MarketingCostItem[]> {
    const targetMonth = periodMonth || this.getCurrentVietnamMonth();
    this.validatePeriodMonth(targetMonth);
    return AnalyticsRepository.getMarketingCosts(targetMonth);
  }

  /**
   * Lưu / cập nhật chi phí marketing theo từng kênh của một tháng
   */
  static async saveMarketingCosts(
    periodMonth: string,
    items: UpsertMarketingCostInput[],
    updatedBy: number | null
  ): Promise<MarketingCostItem[]> {
    this.validatePeriodMonth(periodMonth);

    if (!Array.isArray(items) || items.length === 0) {
      throw new AppError('Danh sách chi phí marketing không được để trống', 400);
    }

    const sanitized: UpsertMarketingCostInput[] = items.map((item) => {
      if (!item || !MARKETING_CHANNELS.includes(item.channel)) {
        throw new AppError(
          `Kênh marketing '${item?.channel}' không hợp lệ. Chỉ chấp nhận: ${MARKETING_CHANNELS.join(', ')}`,
          400
        );
      }
      const amount = Number(item.amount);
      if (!Number.isFinite(amount) || amount < 0) {
        throw new AppError(`Chi phí của kênh ${item.channel} phải là số không âm hợp lệ`, 400);
      }
      return {
        channel: item.channel,
        amount: Math.round(amount * 100) / 100,
        notes: typeof item.notes === 'string' ? item.notes.slice(0, 500) : undefined,
      };
    });

    return AnalyticsRepository.upsertMarketingCosts(periodMonth, sanitized, updatedBy);
  }

  /**
   * Lấy thống kê tỷ lệ lấp đầy phòng học và danh sách lớp học
   */
  static async getClassOccupancy(filter: {
    courseId?: number;
    status?: string;
  }): Promise<CapacityAnalyticsResponse> {
    return AnalyticsRepository.getClassOccupancy(filter);
  }

  /**
   * Lấy tổng quan các chỉ số điều hành chính (Executive Overview)
   */
  static async getOverview(): Promise<ExecutiveOverviewResponse> {
    return AnalyticsRepository.getExecutiveOverview();
  }

  /**
   * Xuất báo cáo dữ liệu thô (JSON hoặc CSV)
   */
  static async exportData(query: ExportFilterQuery): Promise<{
    format: 'json' | 'csv';
    filename: string;
    data: any;
  }> {
    const { type, format = 'json', startDate, endDate } = query;
    this.validateDateRange(startDate, endDate);

    const validTypes = ['leads', 'revenue', 'sales-leaderboard', 'channel-roi', 'occupancy'];
    if (!validTypes.includes(type)) {
      throw new AppError(`Loại báo cáo '${type}' không hợp lệ. Các loại hỗ trợ: ${validTypes.join(', ')}`, 400);
    }

    const rawData = await AnalyticsRepository.getRawExportData(type, { startDate, endDate });
    const timestamp = new Date().toISOString().slice(0, 10);
    const filename = `report_${type}_${timestamp}.${format}`;

    if (format === 'csv') {
      const csvString = this.convertToCSV(rawData);
      return { format: 'csv', filename, data: csvString };
    }

    return { format: 'json', filename, data: rawData };
  }

  /**
   * Helper: Chuyển mảng JSON object thành chuỗi CSV chuẩn RFC 4180 có UTF-8 BOM
   */
  private static convertToCSV(items: Record<string, any>[]): string {
    if (!items || items.length === 0) {
      return '\uFEFF';
    }

    const headers = Object.keys(items[0]);
    const escapeField = (val: any): string => {
      if (val === null || val === undefined) return '""';
      const str = String(val).replace(/"/g, '""');
      return `"${str}"`;
    };

    const headerRow = headers.map(escapeField).join(',');
    const dataRows = items.map((row) =>
      headers.map((h) => escapeField(row[h])).join(',')
    );

    // Ký tự \uFEFF là UTF-8 Byte Order Mark giúp Microsoft Excel tự động nhận diện tiếng Việt có dấu
    return '\uFEFF' + [headerRow, ...dataRows].join('\r\n');
  }

  /**
   * Helper: Kiểm tra định dạng tháng YYYY-MM
   */
  private static validatePeriodMonth(periodMonth: string): void {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(periodMonth)) {
      throw new AppError('Kỳ tháng (periodMonth) phải đúng định dạng YYYY-MM (ví dụ: 2026-12)', 400);
    }
  }

  /**
   * Helper: Lấy tháng hiện tại theo múi giờ Việt Nam (Asia/Ho_Chi_Minh)
   */
  private static getCurrentVietnamMonth(): string {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value;
    const month = parts.find((p) => p.type === 'month')?.value;
    return `${year}-${month}`;
  }

  /**
   * Helper: Kiểm tra tính hợp lệ của khoảng ngày
   */
  private static validateDateRange(startDate?: string, endDate?: string): void {
    if (startDate && isNaN(Date.parse(startDate))) {
      throw new AppError('Ngày bắt đầu (startDate) không đúng định dạng YYYY-MM-DD', 400);
    }
    if (endDate && isNaN(Date.parse(endDate))) {
      throw new AppError('Ngày kết thúc (endDate) không đúng định dạng YYYY-MM-DD', 400);
    }
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      throw new AppError('Ngày bắt đầu không được lớn hơn ngày kết thúc', 400);
    }
  }
}
