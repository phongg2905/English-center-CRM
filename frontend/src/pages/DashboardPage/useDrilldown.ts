import { useCallback, useRef, useState } from 'react';
import { collectPages } from '../../utils/collectPages';
import { LeadService } from '../../services/lead.service';
import { AcademicService } from '../../services/academic.service';
import { AnalyticsService } from '../../services/analytics.service';
import type { ClassOccupancy, SalesConsultant } from '../../types/analytics';
import type { LeadPipelineStage, LeadSourceChannel } from '../../types/lead';
import type { DashboardDrilldownState } from './DashboardDrilldownModal';

type Range = { startDate?: string; endDate?: string };
type Detail = { title: string; subtitle?: string; actionTo?: string; actionLabel?: string };
type LeadOptions = Detail & Range & {
  pipelineStage?: LeadPipelineStage;
  sourceChannel?: LeadSourceChannel;
  lostReason?: string;
  assignedSalesId?: number;
  consultant?: SalesConsultant;
  totalCountHint?: number;
};
type ReceiptOptions = Detail & Range & { periodLabel?: string; paymentMethod?: string; courseCode?: string };

export function useDrilldown() {
  const [drilldown, setDrilldown] = useState<DashboardDrilldownState | null>(null);
  const request = useRef(0);
  const drillRetryRef = useRef<(() => void) | null>(null);
  const closeDrilldown = useCallback(() => {
    request.current++;
    drillRetryRef.current = null;
    setDrilldown(null);
  }, []);

  const load = useCallback(async function run(
    initial: DashboardDrilldownState,
    fetchDetail: (current: () => boolean) => Promise<DashboardDrilldownState>
  ) {
    const id = ++request.current;
    const current = () => id === request.current;
    drillRetryRef.current = () => void run(initial, fetchDetail);
    setDrilldown(initial);
    try {
      const result = await fetchDetail(current);
      if (current()) setDrilldown(result);
    } catch (err) {
      if (current()) setDrilldown({
        ...initial, loading: false,
        error: err instanceof Error ? err.message : 'Không tải được chi tiết.',
      } as DashboardDrilldownState);
    }
  }, []);

  const openLeadsDrilldown = useCallback((opts: LeadOptions) => {
    const { pipelineStage, assignedSalesId, sourceChannel, lostReason, startDate, endDate, ...detail } = opts;
    const base = { kind: 'LEADS' as const, actionTo: '/leads', actionLabel: 'Mở trang Leads', ...detail };
    return load({ ...base, items: [], loading: true }, async (current) => {
      const items = await collectPages(async (page) => {
        const result = await LeadService.getLeads({
          pipelineStage, assignedSalesId, sourceChannel, startDate, endDate, page, limit: 100,
          sortBy: 'created_at', sortOrder: 'DESC',
        }, { forceRefresh: true });
        return { items: result.leads, totalPages: result.totalPages };
      }, current);
      const leads = lostReason === undefined ? items :
        items.filter(lead => (lead.lostReason ?? 'Chưa rõ lý do') === lostReason);
      return { ...base, items: leads, totalCountHint: leads.length };
    });
  }, [load]);

  const openReceiptsDrilldown = useCallback((opts: ReceiptOptions) => {
    const { periodLabel, paymentMethod, courseCode, startDate, endDate, ...detail } = opts;
    const base = { kind: 'RECEIPTS' as const, actionTo: '/reports?tab=revenue', actionLabel: 'Mở báo cáo', ...detail };
    return load({ ...base, data: null, loading: true }, async () => {
      const data = await AnalyticsService.getRevenueReceiptsByPeriod({
        period: 'month', periodLabel, paymentMethod, startDate, endDate,
      });
      if (!courseCode) return { ...base, data };
      const receipts = data.receipts.filter(item => item.courseCode === courseCode);
      const totalAmount = receipts.reduce((sum, item) => sum + item.amount, 0);
      return { ...base, data: { ...data, receipts, transactionCount: receipts.length, totalAmount } };
    });
  }, [load]);

  const openClassRosterDrilldown = useCallback((cls: ClassOccupancy) => {
    const base = {
      kind: 'CLASS_ROSTER' as const, title: 'Sĩ số lớp ' + cls.classCode,
      subtitle: cls.className, classInfo: cls,
      actionTo: '/classes?classId=' + cls.classId + '&tab=ROSTER',
      actionLabel: 'Mở quản lý lớp học',
    };
    return load({ ...base, items: [], loading: true }, async () => {
      const items = await AcademicService.getEnrollments({ classId: cls.classId });
      return { ...base, items: items.filter((item) => item.status === 'ENROLLED') };
    });
  }, [load]);

  return { drilldown, setDrilldown, closeDrilldown, drillRetryRef,
    openLeadsDrilldown, openReceiptsDrilldown, openClassRosterDrilldown };
}
