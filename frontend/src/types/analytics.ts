/**
 * DỰ ÁN: ENGLISH CENTER CRM (EduFlow CRM)
 * MODULE: BÁO CÁO & THỐNG KÊ (FE-06 / UC-04)
 * TÁC GIẢ: Long Phạm (@longphm11) - Frontend Developer
 */

export interface ExecutiveOverview {
  totalLeads: number;
  newLeadsThisMonth: number;
  totalEnrolled: number;
  conversionRate: number;
  totalRevenue: number;
  totalTransactions: number;
  activeClassesCount: number;
  averageOccupancyRate: number;
  topPerformingConsultant?: {
    id: number;
    name: string;
    revenue: number;
    enrolledCount: number;
  } | null;
}

export interface FunnelStage {
  stage: string;
  stageName: string;
  count: number;
  percentageOfTotal: number;
  conversionFromPrevious: number;
}

export interface LostReason {
  reason: string;
  count: number;
  percentage: number;
}

export interface FunnelData {
  totalLeads: number;
  stages: FunnelStage[];
  overallConversionRate: number;
  testToEnrollmentRate: number;
  dropOffRate: number;
  lostReasons: LostReason[];
}

export interface RevenuePeriodStat {
  period: string;
  revenue: number;
  transactionCount: number;
}

export interface RevenueByMethod {
  paymentMethod: string;
  methodName: string;
  amount: number;
  transactionCount: number;
  percentage: number;
}

export interface RevenueByCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  revenue: number;
  studentCount: number;
}

export interface RevenueData {
  totalRevenue: number;
  totalTransactions: number;
  averageOrderValue: number;
  period: 'day' | 'week' | 'month' | 'quarter' | 'year';
  periods: RevenuePeriodStat[];
  byPaymentMethod: RevenueByMethod[];
  byCourse: RevenueByCourse[];
}

export interface RevenueReceiptItem {
  id: number;
  receiptCode: string;
  amount: number;
  paymentMethod: string;
  methodName: string;
  transactionReference: string | null;
  paidAt: string;
  notes: string | null;
  studentId: number;
  studentCode: string;
  studentName: string;
  studentPhone: string;
  sourceChannel: string;
  classCode: string;
  className: string;
  courseCode: string;
  courseName: string;
  receiverName: string | null;
  consultantName: string | null;
}

export interface RevenueReceiptsByPeriod {
  period: 'day' | 'week' | 'month' | 'quarter' | 'year';
  periodLabel: string;
  totalAmount: number;
  transactionCount: number;
  receipts: RevenueReceiptItem[];
}

export interface SalesConsultant {
  rank: number;
  consultantId: number;
  consultantName: string;
  consultantEmail: string;
  totalLeadsAssigned: number;
  leadsEnrolled: number;
  leadsLost: number;
  conversionRate: number;
  totalRevenueGenerated: number;
  averageDealValue: number;
}

export type MarketingChannelCode = 'FB_ADS' | 'WEBSITE' | 'HOTLINE' | 'WALK_IN' | 'REFERRAL';

export interface MarketingChannel {
  channel: MarketingChannelCode | 'DIRECT' | string;
  channelName: string;
  isDirect: boolean;
  totalLeads: number;
  percentageOfLeads: number;
  enrolledCount: number;
  conversionRate: number | null;
  totalRevenue: number;
  totalCost: number;
  netRevenue: number;
  roiPercentage: number | null;
  costPerLead: number | null;
  costPerEnrollment: number | null;
  averageTuitionPerEnrollment: number;
}

export interface MarketingChannelSummary {
  marketingLeads: number;
  marketingEnrolled: number;
  marketingRevenue: number;
  directEnrolled: number;
  directRevenue: number;
  totalRevenue: number;
  totalCost: number;
  netProfit: number;
  overallRoiPercentage: number | null;
  overallCpl: number | null;
  overallCac: number | null;
  hasCostData: boolean;
}

export interface MarketingCostItem {
  channel: MarketingChannelCode;
  channelName: string;
  periodMonth: string;
  amount: number;
  notes: string;
  updatedBy: number | null;
  updatedByName: string | null;
  updatedAt: string | null;
}

export interface UpsertMarketingCostsPayload {
  periodMonth: string;
  items: Array<{
    channel: MarketingChannelCode;
    amount: number;
    notes?: string;
  }>;
}

export interface ClassOccupancy {
  timeSlot?: string;
  classId: number;
  classCode: string;
  className: string;
  courseName: string;
  room: string;
  maxCapacity: number;
  currentEnrolled: number;
  occupancyRate: number;
  status: string;
}

export interface CapacityData {
  overallOccupancyRate: number;
  totalCapacity: number;
  totalEnrolled: number;
  totalClasses: number;
  classesAtCapacityCount: number;
  classes: ClassOccupancy[];
}

export type ExportReportType = 'leads' | 'revenue' | 'sales-leaderboard' | 'channel-roi' | 'occupancy';
export type ExportFormat = 'json' | 'csv';
