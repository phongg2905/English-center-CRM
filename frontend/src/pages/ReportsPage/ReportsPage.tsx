/**
 * DỰ ÁN: ENGLISH CENTER CRM (EduFlow CRM)
 * MÀN HÌNH: BÁO CÁO & THỐNG KÊ QUẢN TRỊ
 * TÁC GIẢ: Long Phạm (@longphm11) - Frontend Developer
 */

import React, { useState, useEffect, useRef } from 'react';
import { AnalyticsService } from '../../services/analytics.service';
import type {

  FunnelData,
  RevenueData,
  RevenueReceiptsByPeriod,
  SalesConsultant,
  MarketingChannel,
  MarketingChannelSummary,
  MarketingChannelCode,
  MarketingCostItem,
  CapacityData,
  ExportReportType,
} from '../../types/analytics';
import {

  CircleDollarSign,
  GraduationCap,
  Building,
  Award,
  Download,
  RefreshCw,
  Target,
  Calendar,
  Layers,
  ChevronDown,
  AlertCircle,
  FileSpreadsheet,
  CheckCircle2,
  Wallet,
  Info,
  X,
  Save,
  Edit3,
  Search,
  Receipt,
} from 'lucide-react';
import { Skeleton, TableSkeleton } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { hasRequiredRole, ACTION_PERMISSIONS } from '../../config/rbac.config';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { LeadPipelineStage, LeadSourceChannel } from '../../types/lead';
import { DashboardDrilldownModal } from '../DashboardPage/DashboardDrilldownModal';
import { useDrilldown } from '../DashboardPage/useDrilldown';
import '../DashboardPage/DashboardPage.css';
import './ReportsPage.css';

export const ReportsPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { drilldown, setDrilldown, closeDrilldown, drillRetryRef,
    openLeadsDrilldown, openReceiptsDrilldown, openClassRosterDrilldown } = useDrilldown();
  const { user } = useAuth();
  const canViewRevenue = hasRequiredRole(user?.role, ACTION_PERMISSIONS.REVENUE_REPORT);
  const canViewSalesPerf = hasRequiredRole(user?.role, ACTION_PERMISSIONS.SALES_PERFORMANCE_REPORT);
  const canManageMarketingCost = hasRequiredRole(user?.role, ACTION_PERMISSIONS.MARKETING_COST_MANAGE);
  const canExport = hasRequiredRole(user?.role, ACTION_PERMISSIONS.EXPORT_REPORT);
  const isAcademic = (user?.role || '').toUpperCase() === 'ACADEMIC';
  // Tabs: 'funnel' | 'revenue' | 'leaderboard' | 'channels' | 'occupancy'
  // Giáo vụ mặc định vào tab Sĩ số & Phòng học (nghiệp vụ chính của bộ phận đào tạo)
  const [activeTab, setActiveTab] = useState<'funnel' | 'revenue' | 'leaderboard' | 'channels' | 'occupancy'>(
    params.get('tab') === 'revenue' && canViewRevenue ? 'revenue'
      : params.get('tab') === 'leaderboard' && canViewSalesPerf ? 'leaderboard'
      : isAcademic ? 'occupancy' : 'funnel'
  );

  const formatLocalDate = (date: Date): string => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getCurrentLocalMonth = (): string => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  };

  // Filter States
  const [revenuePeriod, setRevenuePeriod] = useState<'day' | 'week' | 'month' | 'quarter' | 'year'>('month');
  const [dateFilter, setDateFilter] = useState<'all' | 'this_month' | 'this_quarter' | 'this_year'>('all');
  const [exportOpen, setExportOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Data States
  const [loading, setLoading] = useState(true);
  const analyticsRequest = useRef(0);
  const [funnel, setFunnel] = useState<FunnelData | null>(null);
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [leaderboard, setLeaderboard] = useState<SalesConsultant[]>([]);
  const [channels, setChannels] = useState<MarketingChannel[]>([]);
  const [channelSummary, setChannelSummary] = useState<MarketingChannelSummary | null>(null);
  const [channelAttributionNote, setChannelAttributionNote] = useState<string>('');
  const [channelsError, setChannelsError] = useState<string | null>(null);
  const [capacity, setCapacity] = useState<CapacityData | null>(null);

  // Marketing Cost Editor Modal States (ADMIN only)
  const [isCostModalOpen, setIsCostModalOpen] = useState(false);
  const [costMonth, setCostMonth] = useState<string>(() => getCurrentLocalMonth());
  const [costItems, setCostItems] = useState<MarketingCostItem[]>([]);
  const [costDraft, setCostDraft] = useState<Record<string, { amount: string; notes: string }>>({});
  const [costLoading, setCostLoading] = useState(false);
  const [costSaving, setCostSaving] = useState(false);
  const [costError, setCostError] = useState<string | null>(null);

  // Revenue Bar Drilldown States
  const [selectedRevenuePeriod, setSelectedRevenuePeriod] = useState<string | null>(null);
  const [periodReceipts, setPeriodReceipts] = useState<RevenueReceiptsByPeriod | null>(null);
  const [receiptsLoading, setReceiptsLoading] = useState(false);
  const [receiptsError, setReceiptsError] = useState<string | null>(null);
  const [receiptSearch, setReceiptSearch] = useState('');
  const latestReceiptReqRef = useRef(0);



  const getDateRange = (filterType: string): { startDate?: string; endDate?: string } => {
    const now = new Date();
    const today = formatLocalDate(now);
    if (filterType === 'this_month') {
      const start = formatLocalDate(new Date(now.getFullYear(), now.getMonth(), 1));
      return { startDate: start, endDate: today };
    }
    if (filterType === 'this_quarter') {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      const start = formatLocalDate(new Date(now.getFullYear(), qMonth, 1));
      return { startDate: start, endDate: today };
    }
    if (filterType === 'this_year') {
      const start = formatLocalDate(new Date(now.getFullYear(), 0, 1));
      return { startDate: start, endDate: today };
    }
    return {};
  };

  const loadAllAnalytics = async (forceRefresh = false) => {
    const id = ++analyticsRequest.current;
    setLoading(true);
    const range = getDateRange(dateFilter);
    setChannelsError(null);

    try {
      const [fnData, rvData, lbData, chResult, cpData] = await Promise.all([
        AnalyticsService.getFunnel(range, { forceRefresh }).catch(() => null),
        canViewRevenue
          ? AnalyticsService.getRevenue({ ...range, period: revenuePeriod }, { forceRefresh }).catch(() => null)
          : Promise.resolve(null),
        canViewSalesPerf
          ? AnalyticsService.getLeaderboard(range, { forceRefresh }).catch(() => [])
          : Promise.resolve([]),
        canViewSalesPerf
          ? AnalyticsService.getChannelROIWithMeta(range, { forceRefresh }).catch((err: any) => ({
              error:
                err?.response?.data?.message ||
                err?.message ||
                'Không thể tải báo cáo hiệu quả kênh Marketing từ máy chủ.',
            }))
          : Promise.resolve(null),
        AnalyticsService.getClassOccupancy({}, { forceRefresh }).catch(() => null),
      ]);

      if (id !== analyticsRequest.current) return;
      setFunnel(fnData);
      setRevenue(rvData);
      setLeaderboard(lbData || []);
      if (chResult && 'error' in chResult) {
        setChannels([]);
        setChannelSummary(null);
        setChannelsError(chResult.error);
      } else if (chResult) {
        setChannels(chResult.channels || []);
        setChannelSummary(chResult.summary || null);
        setChannelAttributionNote(chResult.attributionNote || '');
        setChannelsError(null);
      } else {
        setChannels([]);
        setChannelSummary(null);
      }
      setCapacity(cpData);
    } catch (err) {
      console.error('Lỗi khi tải dữ liệu báo cáo:', err);
    } finally {
      if (id === analyticsRequest.current) setLoading(false);
    }
  };

  const loadMarketingCostsForMonth = async (month: string) => {
    setCostLoading(true);
    setCostError(null);
    try {
      const items = await AnalyticsService.getMarketingCosts(month);
      setCostItems(items);
      const nextDraft: Record<string, { amount: string; notes: string }> = {};
      for (const item of items) {
        nextDraft[item.channel] = {
          amount: item.amount > 0 ? String(item.amount) : '',
          notes: item.notes || '',
        };
      }
      setCostDraft(nextDraft);
    } catch (err: any) {
      setCostError(
        err?.response?.data?.message || err?.message || 'Không thể tải chi phí quảng cáo tháng đã chọn.'
      );
    } finally {
      setCostLoading(false);
    }
  };

  const openCostModal = () => {
    const initialMonth = getCurrentLocalMonth();
    setCostMonth(initialMonth);
    setCostError(null);
    setIsCostModalOpen(true);
    loadMarketingCostsForMonth(initialMonth);
  };

  const handleCostMonthChange = (newMonth: string) => {
    setCostMonth(newMonth);
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(newMonth)) {
      loadMarketingCostsForMonth(newMonth);
    }
  };

  const handleSaveCosts = async (e: React.FormEvent) => {
    e.preventDefault();
    setCostError(null);

    const payloadItems: Array<{ channel: MarketingChannelCode; amount: number; notes?: string }> = [];
    for (const item of costItems) {
      const raw = costDraft[item.channel]?.amount ?? '';
      const cleaned = raw.replace(/[.,\s]/g, '');
      const amount = cleaned === '' ? 0 : Number(cleaned);
      if (!Number.isFinite(amount) || amount < 0) {
        setCostError(`Chi phí kênh ${item.channelName} phải là số không âm hợp lệ.`);
        return;
      }
      payloadItems.push({
        channel: item.channel,
        amount,
        notes: costDraft[item.channel]?.notes?.trim() || '',
      });
    }

    setCostSaving(true);
    try {
      await AnalyticsService.saveMarketingCosts({
        periodMonth: costMonth,
        items: payloadItems,
      });
      setIsCostModalOpen(false);
      showToast(`Đã lưu chi phí quảng cáo tháng ${costMonth} và cập nhật ROI!`);
      await loadAllAnalytics(true);
    } catch (err: any) {
      setCostError(
        err?.response?.data?.message || err?.message || 'Không thể lưu chi phí marketing.'
      );
    } finally {
      setCostSaving(false);
    }
  };

  const totalDraftCost = costItems.reduce((sum, item) => {
    const raw = (costDraft[item.channel]?.amount ?? '').replace(/[.,\s]/g, '');
    const n = raw === '' ? 0 : Number(raw);
    return Number.isFinite(n) && n >= 0 ? sum + n : sum;
  }, 0);

  const lastCostUpdated = costItems.reduce<MarketingCostItem | null>((latest, cur) => {
    if (!cur.updatedAt) return latest;
    if (!latest || !latest.updatedAt) return cur;
    return cur.updatedAt > latest.updatedAt ? cur : latest;
  }, null);

  const clearRevenueDrilldown = () => {
    latestReceiptReqRef.current += 1;
    setSelectedRevenuePeriod(null);
    setPeriodReceipts(null);
    setReceiptsError(null);
    setReceiptsLoading(false);
    setReceiptSearch('');
  };

  const fetchReceiptsForPeriod = async (periodLabel: string) => {
    const reqId = ++latestReceiptReqRef.current;
    setSelectedRevenuePeriod(periodLabel);
    setReceiptsLoading(true);
    setReceiptsError(null);
    setReceiptSearch('');

    try {
      const range = getDateRange(dateFilter);
      const result = await AnalyticsService.getRevenueReceiptsByPeriod({
        period: revenuePeriod,
        periodLabel,
        ...range,
      });
      if (reqId !== latestReceiptReqRef.current) return;
      setPeriodReceipts(result);
    } catch (err: any) {
      if (reqId !== latestReceiptReqRef.current) return;
      setPeriodReceipts(null);
      setReceiptsError(
        err?.response?.data?.message ||
          err?.message ||
          'Không thể tải danh sách biên lai của kỳ này.'
      );
    } finally {
      if (reqId === latestReceiptReqRef.current) {
        setReceiptsLoading(false);
      }
    }
  };

  const handleBarClick = (periodLabel: string) => {
    if (selectedRevenuePeriod === periodLabel) {
      clearRevenueDrilldown();
      return;
    }
    fetchReceiptsForPeriod(periodLabel);
  };

  const filteredReceipts = (periodReceipts?.receipts || []).filter((r) => {
    const q = receiptSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      r.receiptCode.toLowerCase().includes(q) ||
      r.studentName.toLowerCase().includes(q) ||
      r.studentCode.toLowerCase().includes(q) ||
      r.studentPhone.toLowerCase().includes(q) ||
      r.className.toLowerCase().includes(q) ||
      r.courseCode.toLowerCase().includes(q) ||
      (r.transactionReference || '').toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    clearRevenueDrilldown();
    loadAllAnalytics();
  }, [dateFilter, revenuePeriod]);

  // Tự động chuyển khỏi các tab tài chính nếu vai trò hiện tại không được phép
  useEffect(() => {
    const fallbackTab = isAcademic ? 'occupancy' : 'funnel';
    if (!canViewRevenue && activeTab === 'revenue') {
      setActiveTab(fallbackTab);
    }
    if (!canViewSalesPerf && (activeTab === 'leaderboard' || activeTab === 'channels')) {
      setActiveTab(fallbackTab);
    }
  }, [canViewRevenue, canViewSalesPerf, isAcademic, activeTab]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleExport = async (type: ExportReportType) => {
    setIsExporting(true);
    setExportOpen(false);
    try {
      const range = getDateRange(dateFilter);
      await AnalyticsService.exportReport({
        type,
        format: 'csv',
        ...range,
      });
      showToast(`Đã xuất file báo cáo ${type.toUpperCase()} thành công!`);
    } catch (err: any) {
      alert('Không thể xuất file: ' + (err.message || 'Lỗi kết nối'));
    } finally {
      setIsExporting(false);
    }
  };

  const formatVND = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const range = getDateRange(dateFilter);
  const periodText = range.startDate ? range.startDate + ' – ' + range.endDate : 'Toàn thời gian';
  const activeClasses = capacity?.classes.filter(c => !['COMPLETED', 'CANCELLED'].includes(c.status)) ?? [];
  const showClasses = (active: boolean) => setDrilldown({
    kind: 'CLASSES', title: active ? 'Lớp đang hoạt động' : 'Sĩ số tất cả lớp',
    subtitle: active ? 'Không gồm lớp đã kết thúc hoặc bị hủy' : 'Số liệu hiện tại, gồm cả lớp đã kết thúc và bị hủy',
    items: active ? activeClasses : capacity?.classes ?? [],
    actionTo: '/classes', actionLabel: 'Quản lý lớp',
  });
  const showLeads = (title: string, pipelineStage?: LeadPipelineStage) =>
    openLeadsDrilldown({ title, pipelineStage, subtitle: periodText, ...range });
  const cards = [
    canViewRevenue ? {
      tone: 'revenue', label: 'Thực thu', icon: CircleDollarSign,
      value: revenue && formatVND(revenue.totalRevenue),
      hint: (revenue?.totalTransactions ?? 0) + ' giao dịch',
      open: () => openReceiptsDrilldown({ title: 'Biên lai học phí', subtitle: periodText, ...range, actionTo: '' }),
    } : {
      tone: 'revenue', label: 'Lớp đang hoạt động', icon: Layers,
      value: capacity && activeClasses.length, hint: 'Hiện tại', open: () => showClasses(true),
    },
    {
      tone: 'leads', label: 'Lead tiếp nhận', icon: Target,
      value: funnel?.totalLeads, hint: 'Theo ngày tạo lead', open: () => showLeads('Lead tiếp nhận'),
    },
    {
      tone: 'conversion', label: 'Đã nhập học', icon: GraduationCap,
      value: funnel?.stages.find(stage => stage.stage === 'ENROLLED')?.count,
      hint: 'Tỷ lệ chốt ' + funnel?.overallConversionRate + '%',
      open: () => showLeads('Lead đã nhập học', 'ENROLLED'),
    },
    {
      tone: 'capacity', label: 'Lấp đầy tất cả lớp', icon: Building,
      value: capacity && capacity.overallOccupancyRate + '%',
      hint: capacity?.totalEnrolled + '/' + capacity?.totalCapacity + ' chỗ hiện tại',
      open: () => showClasses(false),
    },
  ];

  return (
    <div className="reports-container">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="reports-toast">
          <CheckCircle2 size={18} color="#10b981" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <div className="reports-header-section">
        <div className="reports-header-text">
          <h1 className="reports-title">
            {isAcademic ? 'Báo Cáo Sĩ Số & Học Vụ' : 'Báo Cáo & Thống Kê Tuyển Sinh'}
          </h1>
        </div>

        <div className="reports-actions">
          {/* Date Filter Pills */}
          <div className="reports-date-filter-group">
            <Calendar size={15} className="reports-filter-icon" />
            <button
              className={`date-pill ${dateFilter === 'all' ? 'active' : ''}`}
              onClick={() => setDateFilter('all')}
            >
              Tất cả
            </button>
            <button
              className={`date-pill ${dateFilter === 'this_month' ? 'active' : ''}`}
              onClick={() => setDateFilter('this_month')}
            >
              Tháng này
            </button>
            <button
              className={`date-pill ${dateFilter === 'this_quarter' ? 'active' : ''}`}
              onClick={() => setDateFilter('this_quarter')}
            >
              Quý này
            </button>
            <button
              className={`date-pill ${dateFilter === 'this_year' ? 'active' : ''}`}
              onClick={() => setDateFilter('this_year')}
            >
              Năm nay
            </button>
          </div>

          {/* Refresh Button */}
          <button
            className={`reports-btn secondary ${loading ? 'spinning' : ''}`}
            onClick={() => { AnalyticsService.invalidateCache(); loadAllAnalytics(true); }}
            title="Làm mới số liệu"
            disabled={loading}
          >
            <RefreshCw size={16} />
          </button>

          {/* Export Dropdown (FR-DASH-05) - Chỉ hiển thị cho Admin & Academic */}
          {canExport && (
            <div className="reports-export-dropdown-wrapper">
              <button
                className="reports-btn primary"
                onClick={() => setExportOpen(!exportOpen)}
                disabled={isExporting}
              >
                <Download size={16} />
                <span>{isExporting ? 'Đang xuất file...' : 'Xuất Excel / CSV'}</span>
                <ChevronDown size={14} />
              </button>

              {exportOpen && (
                <div className="reports-export-menu">
                  <div className="export-menu-header">Chọn mẫu dữ liệu xuất:</div>
                  {canViewRevenue && (
                  <button className="export-menu-item" onClick={() => handleExport('leads')}>
                    <FileSpreadsheet size={15} color="#3b82f6" />
                    <div>
                      <div className="item-title">Danh sách Khách hàng (Leads)</div>
                      <div className="item-sub">Toàn bộ pipeline, kênh nguồn và lý do hủy</div>
                    </div>
                  </button>
                  )}
                  {canViewRevenue && (
                    <button className="export-menu-item" onClick={() => handleExport('revenue')}>
                      <FileSpreadsheet size={15} color="#10b981" />
                      <div>
                        <div className="item-title">Báo cáo Doanh thu (Receipts)</div>
                        <div className="item-sub">Chi tiết biên lai thu, số tiền, ngày thu</div>
                      </div>
                    </button>
                  )}
                  {canViewSalesPerf && (
                  <>
                  <button className="export-menu-item" onClick={() => handleExport('sales-leaderboard')}>
                    <FileSpreadsheet size={15} color="#f59e0b" />
                    <div>
                      <div className="item-title">Bảng xếp hạng Tư vấn viên</div>
                      <div className="item-sub">Số đơn chốt, Win rate % và tổng doanh số</div>
                    </div>
                  </button>
                  <button className="export-menu-item" onClick={() => handleExport('channel-roi')}>
                    <FileSpreadsheet size={15} color="#8b5cf6" />
                    <div>
                      <div className="item-title">Hiệu quả Kênh Marketing (ROI)</div>
                      <div className="item-sub">Tỷ trọng lead, chuyển đổi và doanh thu kênh</div>
                    </div>
                  </button>
                  </>
                  )}
                  <button className="export-menu-item" onClick={() => handleExport('occupancy')}>
                    <FileSpreadsheet size={15} color="#ec4899" />
                    <div>
                      <div className="item-title">Tỷ lệ Lấp đầy Phòng học</div>
                      <div className="item-sub">Sĩ số tối đa, hiện tại và tỷ lệ lấp đầy</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="reports-kpi-grid" aria-busy={loading}>
        {cards.map(({ tone, label, icon: Icon, value, hint, open }) => (
          <button key={tone} type="button" className="reports-kpi-card"
            disabled={loading || value == null} onClick={open}>
            <span className="kpi-header">
              <span className="kpi-label">{label}</span>
              <span className={'kpi-icon-circle ' + tone}><Icon size={16} /></span>
            </span>
            <span className="kpi-value">{loading ? '…' : value ?? '—'}</span>
            <span className="kpi-footer">{loading ? 'Đang tải' : value == null ? 'Chưa có dữ liệu' : hint}</span>
          </button>
        ))}
      </div>

      {/* Main Tabs Navigation */}
      <div className="reports-tab-nav">
        <button
          className={`tab-btn ${activeTab === 'funnel' ? 'active' : ''}`}
          onClick={() => setActiveTab('funnel')}
        >
          <Target size={16} />
          <span>Phễu tuyển sinh</span>
        </button>

        {canViewRevenue && (
          <button
            className={`tab-btn ${activeTab === 'revenue' ? 'active' : ''}`}
            onClick={() => setActiveTab('revenue')}
          >
            <CircleDollarSign size={16} />
            <span>Doanh thu</span>
          </button>
        )}

        {canViewSalesPerf && (
        <button
          className={`tab-btn ${activeTab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('leaderboard')}
        >
          <Award size={16} />
          <span>Tư vấn viên</span>
        </button>
        )}

        {canViewSalesPerf && (
        <button
          className={`tab-btn ${activeTab === 'channels' ? 'active' : ''}`}
          onClick={() => setActiveTab('channels')}
        >
          <Layers size={16} />
          <span>Kênh marketing</span>
        </button>
        )}

        <button
          className={`tab-btn ${activeTab === 'occupancy' ? 'active' : ''}`}
          onClick={() => setActiveTab('occupancy')}
        >
          <Building size={16} />
          <span>Sĩ số lớp</span>
        </button>
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : (
        <>
          {/* TAB CONTENT 1: FUNNEL */}
          {activeTab === 'funnel' && (
        <div className="reports-tab-pane">
          <div className="funnel-layout-grid">
            {/* Left: Interactive Funnel Visualization */}
            <div className="reports-card funnel-card">
              <div className="card-header-row">
                <div>
                  <h3 className="card-title">Phễu tuyển sinh</h3>
                  <p className="card-desc">Chọn một giai đoạn để xem danh sách lead</p>
                </div>
                <div className="funnel-rates-badge">
                  <span>Tỷ lệ chốt tổng: <strong>{funnel?.overallConversionRate}%</strong></span>
                  <span className="divider">•</span>
                  <span>Thi → nhập học: <strong>{funnel?.testToEnrollmentRate}%</strong></span>
                </div>
              </div>

              <div className="funnel-steps-container">
                {funnel?.stages.map((stage, idx) => {
                  const isLost = stage.stage === 'LOST';
                  const stageColors: Record<string, string> = {
                    NEW: '#6366f1',
                    CONTACTING: '#3b82f6',
                    TEST_SCHEDULED: '#f59e0b',
                    ENROLLED: '#10b981',
                    LOST: '#ef4444',
                  };
                  const color = stageColors[stage.stage] || '#6366f1';

                  return (
                    <button type="button" onClick={() => showLeads(stage.stageName, stage.stage as LeadPipelineStage)} key={stage.stage} className={`funnel-step-row ${isLost ? 'lost-row' : ''}`}>
                      <div className="step-info">
                        <div className="step-badge" style={{ backgroundColor: `${color}15`, color }}>
                          #{idx + 1} {stage.stageName}
                        </div>
                        <div className="step-metrics">
                          <span className="step-count">{stage.count} Lead</span>
                          <span className="step-percent">({stage.percentageOfTotal}% tổng số)</span>
                        </div>
                      </div>

                      <div className="step-bar-wrapper">
                        <div
                          className="step-bar"
                          style={{
                            width: `${stage.percentageOfTotal}%`,
                            backgroundColor: color,
                          }}
                        >
                          <span className="bar-label">{stage.percentageOfTotal}%</span>
                        </div>
                      </div>

                      {stage.stage !== 'NEW' && !isLost && (
                        <div className="step-conversion-hint">
                          Từ bước trước: <strong>{stage.conversionFromPrevious}%</strong>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Lost Reasons Breakdown */}
            <div className="reports-card lost-reasons-card">
              <div className="card-header-row">
                <div>
                  <h3 className="card-title">Lý do ngưng theo dõi</h3>
                  <p className="card-desc">Nguyên nhân khiến Lead không chuyển đổi thành học viên</p>
                </div>
                <div className="lost-rate-chip">
                  <AlertCircle size={14} />
                  <span>Ngưng theo dõi: {funnel?.dropOffRate}%</span>
                </div>
              </div>

              {funnel && funnel.lostReasons.length > 0 ? (
                <div className="lost-reasons-list">
                  {funnel.lostReasons.map((item, index) => (
                    <button type="button" key={index} className="lost-reason-item"
                      onClick={() => openLeadsDrilldown({ ...range, title: item.reason, subtitle: periodText, pipelineStage: 'LOST', lostReason: item.reason })}>
                      <div className="reason-top">
                        <span className="reason-name">{item.reason}</span>
                        <span className="reason-count">{item.count} lượt ({item.percentage}%)</span>
                      </div>
                      <div className="reason-bar-bg">
                        <div className="reason-bar-fill" style={{ width: `${item.percentage}%` }} />
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-lost-state">
                  <CheckCircle2 size={36} color="#10b981" />
                  <p>Chưa có Lead nào bị đánh dấu thất bại trong giai đoạn này.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: REVENUE */}
      {activeTab === 'revenue' && (
        <div className="reports-tab-pane">
          {/* Revenue Period Selector & Summary */}
          <div className="reports-card revenue-main-card">
            {/* Header */}
            <div className="card-header-row">
              <div>
                <h3 className="card-title">Diễn Biến Doanh Thu Thực Thu</h3>
                <p className="card-desc">
                  Dữ liệu tổng hợp từ các biên lai thanh toán học phí đã xác nhận • Nhấn vào từng cột để xem danh sách biên lai chi tiết
                </p>
              </div>

              <div className="period-pills-group">
                <button
                  className={`period-btn ${revenuePeriod === 'day' ? 'active' : ''}`}
                  onClick={() => setRevenuePeriod('day')}
                >
                  Theo ngày
                </button>
                <button
                  className={`period-btn ${revenuePeriod === 'week' ? 'active' : ''}`}
                  onClick={() => setRevenuePeriod('week')}
                >
                  Theo tuần
                </button>
                <button
                  className={`period-btn ${revenuePeriod === 'month' ? 'active' : ''}`}
                  onClick={() => setRevenuePeriod('month')}
                >
                  Theo tháng
                </button>
                <button
                  className={`period-btn ${revenuePeriod === 'quarter' ? 'active' : ''}`}
                  onClick={() => setRevenuePeriod('quarter')}
                >
                  Theo quý
                </button>
              </div>
            </div>

            {/* Visual Bar Chart (Tremor Style - Clickable Drilldown) */}
            <div className="revenue-chart-container">
              {revenue && revenue.periods.length > 0 ? (
                <div className="revenue-bars-chart">
                  {(() => {
                    const maxRev = Math.max(...revenue.periods.map((p) => p.revenue), 1);
                    return revenue.periods.map((item) => {
                      const heightPercent = Math.max(Math.round((item.revenue / maxRev) * 100), 8);
                      const isSelected = selectedRevenuePeriod === item.period;
                      return (
                        <button
                          key={item.period}
                          type="button"
                          className={`chart-bar-column clickable ${isSelected ? 'is-selected' : ''}`}
                          onClick={() => handleBarClick(item.period)}
                          aria-pressed={isSelected}
                          title={`Xem ${item.transactionCount} biên lai kỳ ${item.period} (${formatVND(item.revenue)})`}
                        >
                          <div className="bar-tooltip">
                            <div className="tooltip-period">{item.period}</div>
                            <div className="tooltip-amount">{formatVND(item.revenue)}</div>
                            <div className="tooltip-tx">({item.transactionCount} biên lai • nhấn để xem)</div>
                          </div>
                          <div className="chart-bar-track">
                            <div
                              className="chart-bar-fill"
                              style={{ height: `${heightPercent}%` }}
                            />
                          </div>
                          <span className="chart-bar-label">{item.period}</span>
                        </button>
                      );
                    });
                  })()}
                </div>
              ) : (
                <div className="empty-chart">Chưa có giao dịch thanh toán trong chu kỳ này</div>
              )}
            </div>

            {/* Drilldown Panel: Danh sách biên lai của cột đang chọn */}
            {selectedRevenuePeriod && (
              <div className="revenue-drilldown-panel">
                <div className="drilldown-header">
                  <div className="drilldown-title-wrap">
                    <div className="drilldown-icon-box">
                      <Receipt size={18} />
                    </div>
                    <div>
                      <h4 className="drilldown-title">
                        Danh sách biên lai kỳ <span className="drilldown-period-pill">{selectedRevenuePeriod}</span>
                      </h4>
                      <p className="drilldown-subtitle">
                        {periodReceipts
                          ? `${periodReceipts.transactionCount} biên lai • Tổng thực thu: ${formatVND(periodReceipts.totalAmount)}`
                          : 'Đang tải danh sách giao dịch...'}
                      </p>
                    </div>
                  </div>

                  <div className="drilldown-actions">
                    <div className="drilldown-search-box">
                      <Search size={14} />
                      <input
                        type="text"
                        placeholder="Tìm mã biên lai, học viên, SĐT, lớp..."
                        value={receiptSearch}
                        onChange={(e) => setReceiptSearch(e.target.value)}
                      />
                    </div>
                    <button
                      type="button"
                      className="drilldown-close-btn"
                      onClick={clearRevenueDrilldown}
                      aria-label="Đóng danh sách biên lai"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>

                {receiptsLoading ? (
                  <div className="drilldown-loading">
                    <Skeleton variant="rounded" width="100%" height={38} />
                    <Skeleton variant="rounded" width="100%" height={38} />
                    <Skeleton variant="rounded" width="100%" height={38} />
                  </div>
                ) : receiptsError ? (
                  <div className="channel-error-box">
                    <AlertCircle size={18} />
                    <div>
                      <strong>Không tải được danh sách biên lai</strong>
                      <p>{receiptsError}</p>
                    </div>
                    <button
                      type="button"
                      className="reports-btn secondary"
                      onClick={() => fetchReceiptsForPeriod(selectedRevenuePeriod)}
                    >
                      <RefreshCw size={14} /> Thử lại
                    </button>
                  </div>
                ) : filteredReceipts.length === 0 ? (
                  <div className="drilldown-empty">
                    {receiptSearch.trim()
                      ? 'Không tìm thấy biên lai phù hợp với từ khóa.'
                      : 'Không có biên lai nào trong kỳ này.'}
                  </div>
                ) : (
                  <div className="drilldown-table-wrap">
                    <table className="drilldown-table">
                      <thead>
                        <tr>
                          <th>Mã biên lai</th>
                          <th>Ngày thu</th>
                          <th>Học viên</th>
                          <th>Khóa học / Lớp</th>
                          <th>Phương thức</th>
                          <th>Người thu</th>
                          <th style={{ textAlign: 'right' }}>Số tiền</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredReceipts.map((r) => (
                          <tr key={r.id}>
                            <td>
                              <span className="receipt-code-pill">{r.receiptCode}</span>
                            </td>
                            <td className="receipt-date-cell">
                              {r.paidAt
                                ? new Date(r.paidAt).toLocaleString('vi-VN', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })
                                : '—'}
                            </td>
                            <td>
                              <div className="receipt-student-name">{r.studentName}</div>
                              <div className="receipt-student-meta">
                                <span>{r.studentCode}</span> • <span>{r.studentPhone}</span>
                                {r.sourceChannel === 'DIRECT' ? (
                                  <span className="receipt-channel-tag direct">DIRECT</span>
                                ) : (
                                  <span className="receipt-channel-tag">{r.sourceChannel}</span>
                                )}
                              </div>
                            </td>
                            <td>
                              <div className="receipt-course-row">
                                <span className="course-badge">{r.courseCode}</span>
                                <span className="receipt-class-name">{r.className}</span>
                              </div>
                            </td>
                            <td>
                              <span
                                className={`receipt-method-badge ${
                                  r.paymentMethod === 'BANK_TRANSFER' ? 'bank' : 'cash'
                                }`}
                              >
                                {r.paymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản' : 'Tiền mặt'}
                              </span>
                              {r.transactionReference && (
                                <div className="receipt-ref-text">Ref: {r.transactionReference}</div>
                              )}
                            </td>
                            <td className="receipt-receiver-cell">{r.receiverName || '—'}</td>
                            <td className="receipt-amount-cell">{formatVND(r.amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Bottom Breakdown Grids */}
            <div className="revenue-sub-grid">
              {/* Payment Methods */}
              <div className="sub-box">
                <h4 className="sub-title">Cơ Cấu Phương Thức Thanh Toán</h4>
                <div className="methods-list">
                  {revenue?.byPaymentMethod.map((pm, idx) => (
                    <button type="button" onClick={() => openReceiptsDrilldown({ ...range, title: pm.methodName, paymentMethod: pm.paymentMethod, subtitle: periodText, actionTo: '' })} key={idx} className="method-item">
                      <div className="method-info">
                        <span className="method-name">{pm.methodName}</span>
                        <span className="method-amount">{formatVND(pm.amount)} ({pm.percentage}%)</span>
                      </div>
                      <div className="method-progress-bg">
                        <div
                          className="method-progress-fill"
                          style={{
                            width: `${pm.percentage}%`,
                            backgroundColor: pm.paymentMethod === 'BANK_TRANSFER' ? '#3b82f6' : '#10b981',
                          }}
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Courses Breakdown */}
              <div className="sub-box">
                <h4 className="sub-title">Doanh Thu Theo Khóa Học</h4>
                <div className="courses-rev-list">
                  {revenue?.byCourse.map((c, idx) => (
                    <button type="button" key={idx} className="course-rev-row"
                      onClick={() => openReceiptsDrilldown({ ...range, title: c.courseName, subtitle: periodText, courseCode: c.courseCode, actionTo: '' })}>
                      <div className="course-tag-col">
                        <span className="course-badge">{c.courseCode}</span>
                        <span className="course-name-text">{c.courseName}</span>
                      </div>
                      <div className="course-stat-col">
                        <span className="c-rev">{formatVND(c.revenue)}</span>
                        <span className="c-students">{c.studentCount} học viên</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: SALES LEADERBOARD */}
      {activeTab === 'leaderboard' && (
        <div className="reports-tab-pane">
          <div className="reports-card leaderboard-card">
            <div className="card-header-row">
              <div>
                <h3 className="card-title">Bảng Xếp Hạng Thi Đua Tư Vấn Viên Tuyển Sinh</h3>
                <p className="card-desc">Thống kê số lượng Lead chốt thành công, Win Rate % và tổng doanh thu thu về</p>
              </div>
            </div>

            <div className="leaderboard-table-responsive">
              <table className="leaderboard-table">
                <thead>
                  <tr>
                    <th>Hạng</th>
                    <th>Tư vấn viên</th>
                    <th>Email</th>
                    <th>Lead phụ trách</th>
                    <th>Chốt (Enrolled)</th>
                    <th>Thất bại (Lost)</th>
                    <th>Tỷ lệ chốt (Win Rate)</th>
                    <th>Doanh số đem về</th>
                    <th>AOV / Học viên</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboard.length > 0 ? (
                    leaderboard.map((consultant) => {
                      const medal =
                        consultant.rank === 1 ? '🥇' : consultant.rank === 2 ? '🥈' : consultant.rank === 3 ? '🥉' : `#${consultant.rank}`;
                      const isTop1 = consultant.rank === 1;

                      return (
                        <tr key={consultant.consultantId} className={isTop1 ? 'top-performer-row' : ''}>
                          <td className="rank-cell">
                            <span className={`rank-badge rank-${consultant.rank}`}>{medal}</span>
                          </td>
                          <td className="name-cell">
                            <div className="consultant-avatar">
                              {consultant.consultantName.charAt(0)}
                            </div>
                            <button type="button" className="consultant-full-name" onClick={() =>
                              openLeadsDrilldown({ ...range, assignedSalesId: consultant.consultantId,
                                title: consultant.consultantName, subtitle: periodText, consultant })}>
                              {consultant.consultantName}
                            </button>
                          </td>
                          <td className="email-cell">{consultant.consultantEmail}</td>
                          <td className="center-cell">{consultant.totalLeadsAssigned}</td>
                          <td className="center-cell highlight-enrolled">{consultant.leadsEnrolled}</td>
                          <td className="center-cell text-muted">{consultant.leadsLost}</td>
                          <td className="center-cell">
                            <span className={`winrate-pill ${consultant.conversionRate >= 20 ? 'high' : 'normal'}`}>
                              {consultant.conversionRate}%
                            </span>
                          </td>
                          <td className="revenue-cell">{formatVND(consultant.totalRevenueGenerated)}</td>
                          <td className="center-cell text-muted">{formatVND(consultant.averageDealValue)}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} className="empty-cell">Chưa có dữ liệu tư vấn viên</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: CHANNELS */}
      {activeTab === 'channels' && (
        <div className="reports-tab-pane">
          <div className="reports-card channels-card">
            <div className="card-header-row">
              <div>
                <h3 className="card-title">Hiệu Quả & ROI Từng Kênh Marketing</h3>
                <p className="card-desc">
                  Theo dõi Lead, tỷ lệ chốt, chi phí quảng cáo, CPL, CAC và ROI thực tế từng kênh
                </p>
              </div>
              {canManageMarketingCost && (
                <button className="reports-btn primary" onClick={openCostModal}>
                  <Wallet size={15} />
                  <span>Nhập chi phí quảng cáo</span>
                </button>
              )}
            </div>

            {/* Banner giải thích cách ghi nhận dữ liệu (Cohort vs Direct) */}
            <div className="channel-info-banner">
              <Info size={16} className="channel-info-icon" />
              <div className="channel-info-text">
                <span>
                  {channelAttributionNote ||
                    'Các kênh Marketing tính theo ngày tạo Lead (Cohort) để khớp chi phí quảng cáo & tỷ lệ chuyển đổi. Học viên trực tiếp (DIRECT) chưa gắn Lead được tách riêng và tính theo ngày ghi danh / ngày thu tiền.'}
                </span>
                {channelSummary && !channelSummary.hasCostData && (
                  <div className="channel-cost-hint">
                    Chưa có chi phí quảng cáo được nhập cho kỳ này nên chưa tính ROI / CPL / CAC.
                    {canManageMarketingCost && (
                      <button type="button" className="channel-inline-link" onClick={openCostModal}>
                        <Edit3 size={13} /> Nhập chi phí ngay
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {channelsError ? (
              <div className="channel-error-box">
                <AlertCircle size={18} />
                <div>
                  <strong>Không tải được dữ liệu kênh Marketing</strong>
                  <p>{channelsError}</p>
                </div>
                <button className="reports-btn secondary" onClick={() => loadAllAnalytics(true)}>
                  <RefreshCw size={14} /> Thử lại
                </button>
              </div>
            ) : (
              <>
                {/* Dải KPI tổng hợp tab kênh */}
                {channelSummary && (
                  <div className="channel-summary-strip">
                    <div className="ch-sum-card">
                      <span className="ch-sum-label">Doanh thu kênh Marketing</span>
                      <span className="ch-sum-val success">{formatVND(channelSummary.marketingRevenue)}</span>
                      <span className="ch-sum-sub">
                        {channelSummary.marketingLeads} Lead • {channelSummary.marketingEnrolled} học viên chốt
                      </span>
                    </div>

                    <div className="ch-sum-card">
                      <span className="ch-sum-label">Chi phí Marketing</span>
                      <span className="ch-sum-val">
                        {channelSummary.hasCostData ? formatVND(channelSummary.totalCost) : 'Chưa nhập'}
                      </span>
                      <span className="ch-sum-sub">
                        {channelSummary.hasCostData
                          ? `Lợi nhuận gộp: ${formatVND(channelSummary.netProfit)}`
                          : 'Tổng hợp từ bảng marketing_costs'}
                      </span>
                    </div>

                    <div className="ch-sum-card">
                      <span className="ch-sum-label">ROI Tổng (Marketing)</span>
                      <span
                        className={`ch-sum-val ${
                          channelSummary.overallRoiPercentage === null
                            ? 'muted'
                            : channelSummary.overallRoiPercentage >= 0
                              ? 'success'
                              : 'danger'
                        }`}
                      >
                        {channelSummary.overallRoiPercentage !== null
                          ? `${channelSummary.overallRoiPercentage >= 0 ? '+' : ''}${channelSummary.overallRoiPercentage}%`
                          : '—'}
                      </span>
                      <span className="ch-sum-sub">
                        CPL: {channelSummary.overallCpl !== null ? formatVND(channelSummary.overallCpl) : '—'} • CAC:{' '}
                        {channelSummary.overallCac !== null ? formatVND(channelSummary.overallCac) : '—'}
                      </span>
                    </div>

                    <div className="ch-sum-card direct">
                      <span className="ch-sum-label">Học viên trực tiếp (DIRECT)</span>
                      <span className="ch-sum-val">{formatVND(channelSummary.directRevenue)}</span>
                      <span className="ch-sum-sub">
                        {channelSummary.directEnrolled} học viên chưa gắn Lead
                      </span>
                    </div>
                  </div>
                )}

                <div className="channels-grid">
                  {channels.map((ch) => {
                    const roiBadgeClass = ch.isDirect
                      ? 'direct'
                      : ch.roiPercentage === null
                        ? 'neutral'
                        : ch.roiPercentage >= 0
                          ? 'positive'
                          : 'negative';

                    const roiBadgeText = ch.isDirect
                      ? 'Không qua Lead'
                      : ch.roiPercentage === null
                        ? 'Chưa nhập chi phí'
                        : `ROI ${ch.roiPercentage >= 0 ? '+' : ''}${ch.roiPercentage}%`;

                    return (
                      <div
                        key={ch.channel}
                        className={`channel-box-card ${ch.isDirect ? 'direct-card' : ''}`}
                      >
                        <div className="ch-box-top">
                          <div>
                            <span className={`ch-code-pill ${ch.isDirect ? 'direct' : ''}`}>
                              {ch.channel}
                            </span>
                            <h4 className="ch-name">{ch.channelName}</h4>
                          </div>
                          <span className={`ch-roi-badge ${roiBadgeClass}`}>{roiBadgeText}</span>
                        </div>

                        <div className="ch-finance-row">
                          <div className="ch-fin-item">
                            <span className="ch-fin-label">Doanh thu</span>
                            <span className="ch-fin-val success">{formatVND(ch.totalRevenue)}</span>
                          </div>
                          {!ch.isDirect && (
                            <>
                              <div className="ch-fin-item">
                                <span className="ch-fin-label">Chi phí</span>
                                <span className="ch-fin-val">
                                  {ch.totalCost > 0 ? formatVND(ch.totalCost) : '0 ₫'}
                                </span>
                              </div>
                              <div className="ch-fin-item">
                                <span className="ch-fin-label">Lợi nhuận</span>
                                <span className={`ch-fin-val ${ch.netRevenue >= 0 ? 'indigo' : 'danger'}`}>
                                  {formatVND(ch.netRevenue)}
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        <div className="ch-metrics-grid">
                          <button type="button" className="ch-metric-box" disabled={ch.isDirect}
                            onClick={() => openLeadsDrilldown({ ...range, title: ch.channelName,
                              subtitle: periodText, sourceChannel: ch.channel as LeadSourceChannel })}>
                            <span className="ch-stat-label">Số Lead</span>
                            <span className="ch-stat-val">
                              {ch.isDirect ? '—' : `${ch.totalLeads} (${ch.percentageOfLeads}%)`}
                            </span>
                          </button>
                          <div className="ch-metric-box">
                            <span className="ch-stat-label">Đã nhập học</span>
                            <span className="ch-stat-val success">{ch.enrolledCount} HV</span>
                          </div>
                          <div className="ch-metric-box">
                            <span className="ch-stat-label">Tỷ lệ chốt</span>
                            <span className="ch-stat-val purple">
                              {ch.conversionRate !== null ? `${ch.conversionRate}%` : '—'}
                            </span>
                          </div>
                          <div className="ch-metric-box">
                            <span className="ch-stat-label">Học phí TB / HV</span>
                            <span className="ch-stat-val">
                              {ch.averageTuitionPerEnrollment > 0
                                ? formatVND(ch.averageTuitionPerEnrollment)
                                : '—'}
                            </span>
                          </div>
                          {!ch.isDirect && (
                            <>
                              <div className="ch-metric-box">
                                <span className="ch-stat-label">CPL (Chi phí/Lead)</span>
                                <span className="ch-stat-val">
                                  {ch.costPerLead !== null ? formatVND(ch.costPerLead) : '—'}
                                </span>
                              </div>
                              <div className="ch-metric-box">
                                <span className="ch-stat-label">CAC (Chi phí/HV)</span>
                                <span className="ch-stat-val">
                                  {ch.costPerEnrollment !== null ? formatVND(ch.costPerEnrollment) : '—'}
                                </span>
                              </div>
                            </>
                          )}
                        </div>

                        {!ch.isDirect ? (
                          <div className="ch-progress-bar" title={`Tỷ trọng Lead: ${ch.percentageOfLeads}%`}>
                            <div className="ch-progress-fill" style={{ width: `${ch.percentageOfLeads}%` }} />
                          </div>
                        ) : (
                          <p className="ch-direct-note">
                            Học viên tạo trực tiếp không gắn Lead nên tách khỏi công thức tính ROI / CPL / CAC quảng cáo.
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT 5: OCCUPANCY */}
      {activeTab === 'occupancy' && (
        <div className="reports-tab-pane">
          <div className="reports-card occupancy-card">
            <div className="card-header-row">
              <div>
                <h3 className="card-title">Sĩ số lớp hiện tại</h3>
                <p className="card-desc">Giám sát công suất hoạt động tránh tình trạng quá tải hoặc lớp học vắng</p>
              </div>
              <div className="capacity-summary-pill">
                Toàn hệ thống: <strong>{capacity?.totalEnrolled} / {capacity?.totalCapacity}</strong> chỗ ({capacity?.overallOccupancyRate}%)
              </div>
            </div>

            <div className="occupancy-classes-grid">
              {capacity?.classes.map((cls) => {
                const isFull = cls.occupancyRate >= 100 || cls.status === 'FULL';
                const isHigh = cls.occupancyRate >= 70;
                const statusColor = isFull ? 'danger' : isHigh ? 'warning' : 'safe';

                return (
                  <button type="button" onClick={() => openClassRosterDrilldown(cls)} key={cls.classId} className={`occupancy-box-card ${statusColor}`}>
                    <div className="occ-card-top">
                      <div>
                        <span className="occ-code">{cls.classCode}</span>
                        <h4 className="occ-name">{cls.className}</h4>
                      </div>
                      <span className={`occ-status-chip ${cls.status.toLowerCase()}`}>{cls.status}</span>
                    </div>

                    <div className="occ-course-tag">{cls.courseName} • Phòng: <strong>{cls.room}</strong></div>

                    <div className="occ-progress-section">
                      <div className="occ-counts-row">
                        <span>Đã ghi danh: <strong>{cls.currentEnrolled}</strong> / {cls.maxCapacity}</span>
                        <span className="occ-percent">{cls.occupancyRate}%</span>
                      </div>
                      <div className="occ-progress-track">
                        <div
                          className={`occ-progress-fill ${statusColor}`}
                          style={{ width: `${Math.min(cls.occupancyRate, 100)}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        )}
        </>
      )}

      <DashboardDrilldownModal state={drilldown} onClose={closeDrilldown}
        onNavigate={navigate} onRetry={() => drillRetryRef.current?.()} />

      {/* MODAL QUẢN LÝ CHI PHÍ QUẢNG CÁO MARKETING (ADMIN ONLY) */}
      {isCostModalOpen && (
        <div
          className="mkt-cost-modal-overlay"
          onClick={() => {
            if (!costSaving) setIsCostModalOpen(false);
          }}
        >
          <div className="mkt-cost-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mkt-cost-modal-header">
              <div>
                <h3>Quản lý chi phí quảng cáo Marketing</h3>
                <p>Nhập ngân sách thực chi theo từng kênh và tháng để tính ROI, CPL, CAC chính xác.</p>
              </div>
              <button
                type="button"
                className="mkt-cost-close-btn"
                onClick={() => setIsCostModalOpen(false)}
                disabled={costSaving}
                aria-label="Đóng"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveCosts} className="mkt-cost-form">
              <div className="mkt-cost-toolbar">
                <label className="mkt-cost-month-label">
                  <span>Tháng hạch toán:</span>
                  <input
                    type="month"
                    value={costMonth}
                    onChange={(e) => handleCostMonthChange(e.target.value)}
                    disabled={costSaving}
                    required
                  />
                </label>
                {lastCostUpdated?.updatedAt && (
                  <span className="mkt-cost-updated-meta">
                    Cập nhật bởi <strong>{lastCostUpdated.updatedByName || 'Admin'}</strong> •{' '}
                    {new Date(lastCostUpdated.updatedAt).toLocaleString('vi-VN')}
                  </span>
                )}
              </div>

              {costError && (
                <div className="mkt-cost-error">
                  <AlertCircle size={15} />
                  <span>{costError}</span>
                </div>
              )}

              {costLoading ? (
                <div className="mkt-cost-loading">
                  <Skeleton variant="rounded" width="100%" height={42} />
                  <Skeleton variant="rounded" width="100%" height={42} />
                  <Skeleton variant="rounded" width="100%" height={42} />
                </div>
              ) : (
                <div className="mkt-cost-list">
                  {costItems.map((item) => {
                    const draft = costDraft[item.channel] || { amount: '', notes: '' };
                    return (
                      <div key={item.channel} className="mkt-cost-row">
                        <div className="mkt-cost-channel-info">
                          <span className="ch-code-pill">{item.channel}</span>
                          <span className="mkt-cost-channel-name">{item.channelName}</span>
                        </div>
                        <div className="mkt-cost-input-wrap">
                          <input
                            type="number"
                            min={0}
                            step={1}
                            placeholder="0"
                            value={draft.amount}
                            onChange={(e) =>
                              setCostDraft((prev) => ({
                                ...prev,
                                [item.channel]: { ...draft, amount: e.target.value },
                              }))
                            }
                            disabled={costSaving}
                          />
                          <span className="mkt-cost-unit">VND</span>
                        </div>
                        <input
                          type="text"
                          className="mkt-cost-note-input"
                          placeholder="Ghi chú chiến dịch (tùy chọn)"
                          maxLength={500}
                          value={draft.notes}
                          onChange={(e) =>
                            setCostDraft((prev) => ({
                              ...prev,
                              [item.channel]: { ...draft, notes: e.target.value },
                            }))
                          }
                          disabled={costSaving}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mkt-cost-footer">
                <div className="mkt-cost-total">
                  <span>Tổng chi phí tháng {costMonth}:</span>
                  <strong>{formatVND(totalDraftCost)}</strong>
                </div>
                <div className="mkt-cost-footer-actions">
                  <button
                    type="button"
                    className="reports-btn secondary"
                    onClick={() => setIsCostModalOpen(false)}
                    disabled={costSaving}
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="reports-btn primary"
                    disabled={costLoading || costSaving}
                  >
                    <Save size={15} />
                    <span>{costSaving ? 'Đang lưu...' : 'Lưu chi phí'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
