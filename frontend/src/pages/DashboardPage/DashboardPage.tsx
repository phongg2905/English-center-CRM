import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  CreditCard,
  Flame,
  GraduationCap,
  MapPin,
  PhoneCall,
  Plus,
  RefreshCw,
  School,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  BarChart3,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { hasRequiredRole, ACTION_PERMISSIONS, ROUTE_PERMISSIONS } from '../../config/rbac.config';
import { AnalyticsService } from '../../services/analytics.service';
import { LeadService } from '../../services/lead.service';
import { PlacementTestService } from '../../services/placement-test.service';
import { AcademicService } from '../../services/academic.service';
import type {
  ExecutiveOverview,
  CapacityData,
  RevenueData,
  SalesConsultant,
} from '../../types/analytics';
import type { LeadStatsResponse, LeadWithDetails, LeadPipelineStage } from '../../types/lead';
import type { PlacementTestWithDetails } from '../../types/placement-test';
import type { ClassItem, ClassEnrollmentItem, ScheduleDays } from '../../types/academic';
import './DashboardPage.css';

/* =========================================================
   HẰNG SỐ & HÀM TIỆN ÍCH
   ========================================================= */

const STAGE_META: Record<LeadPipelineStage, { label: string; short: string; color: string; bg: string }> = {
  NEW: { label: 'Lead mới', short: 'Mới', color: '#4f46e5', bg: '#eef2ff' },
  CONTACTING: { label: 'Đang tư vấn', short: 'Tư vấn', color: '#0284c7', bg: '#f0f9ff' },
  TEST_SCHEDULED: { label: 'Đã hẹn test', short: 'Hẹn test', color: '#d97706', bg: '#fffbeb' },
  ENROLLED: { label: 'Đã nhập học', short: 'Nhập học', color: '#059669', bg: '#ecfdf5' },
  LOST: { label: 'Ngưng theo dõi', short: 'Ngưng', color: '#94a3b8', bg: '#f1f5f9' },
};
const STAGE_ORDER: LeadPipelineStage[] = ['NEW', 'CONTACTING', 'TEST_SCHEDULED', 'ENROLLED', 'LOST'];

const CLASS_STATUS_LABELS: Record<string, string> = {
  PLANNING: 'Dự kiến mở',
  OPEN: 'Đang tuyển sinh',
  IN_PROGRESS: 'Đang học',
  FULL: 'Đã đầy',
  COMPLETED: 'Đã kết thúc',
  CANCELLED: 'Đã hủy',
};

const SCHEDULE_WEEKDAYS: Record<ScheduleDays, number[]> = {
  MON_WED_FRI: [1, 3, 5],
  TUE_THU_SAT: [2, 4, 6],
  WEEKEND: [6, 0],
};

const SCHEDULE_LABELS: Record<ScheduleDays, string> = {
  MON_WED_FRI: 'Thứ 2 - 4 - 6',
  TUE_THU_SAT: 'Thứ 3 - 5 - 7',
  WEEKEND: 'Thứ 7 - CN',
};

const WEEKDAY_COLUMNS = [
  { day: 1, short: 'T2', label: 'Thứ 2' },
  { day: 2, short: 'T3', label: 'Thứ 3' },
  { day: 3, short: 'T4', label: 'Thứ 4' },
  { day: 4, short: 'T5', label: 'Thứ 5' },
  { day: 5, short: 'T6', label: 'Thứ 6' },
  { day: 6, short: 'T7', label: 'Thứ 7' },
  { day: 0, short: 'CN', label: 'Chủ nhật' },
];

const NEAR_FULL_THRESHOLD = 80;
const INACTIVE_CLASS_STATUSES = ['COMPLETED', 'CANCELLED'];

const toLocalISODate = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const formatShortDate = (iso?: string | null): string => {
  if (!iso) return '—';
  const [y, m, d] = iso.split('T')[0].split('-');
  return `${d}/${m}/${y}`;
};

const formatVnd = (n?: number | null): string => `${Number(n || 0).toLocaleString('vi-VN')} đ`;

const formatCompactVnd = (n?: number | null): string => {
  const val = Number(n || 0);
  if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(1)} tỷ`;
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)} tr`;
  if (val >= 1_000) return `${Math.round(val / 1_000)}k`;
  return `${val} đ`;
};

const formatPeriodLabel = (period: string): string => {
  if (!period) return '';
  if (/^\d{4}-\d{2}$/.test(period)) {
    const [y, m] = period.split('-');
    return `T${Number(m)}/${y.slice(2)}`;
  }
  return period;
};

const daysSince = (iso?: string | null): number | null => {
  if (!iso) return null;
  const diff = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(diff / 86400000));
};

const getGreeting = (): string => {
  const h = new Date().getHours();
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
};

const ROLE_CONFIG: Record<string, { label: string; subtitle: string; theme: string }> = {
  ADMIN: {
    label: 'Quản trị viên',
    subtitle: 'Bức tranh điều hành tuyển sinh, tài chính và vận hành toàn trung tâm.',
    theme: 'theme-admin',
  },
  SALES: {
    label: 'Tư vấn tuyển sinh',
    subtitle: 'Ưu tiên chăm sóc Lead, theo sát lịch Placement Test và lớp còn chỗ.',
    theme: 'theme-sales',
  },
  ACADEMIC: {
    label: 'Nhân viên Giáo vụ',
    subtitle: 'Điều phối khảo thí đầu vào, chấm điểm và kiểm soát sĩ số lớp học.',
    theme: 'theme-academic',
  },
  TEACHER: {
    label: 'Giảng viên',
    subtitle: 'Lịch giảng dạy trong tuần và tình hình các lớp bạn đang phụ trách.',
    theme: 'theme-teacher',
  },
};

/* =========================================================
   COMPONENT CON DÙNG CHUNG
   ========================================================= */

type Tone = 'indigo' | 'sky' | 'amber' | 'emerald' | 'rose' | 'violet';

interface KpiCardProps {
  id: string;
  label: string;
  value: string | number;
  hint?: string;
  icon: React.ReactNode;
  tone: Tone;
  onClick?: () => void;
}

const KpiCard: React.FC<KpiCardProps> = ({ id, label, value, hint, icon, tone, onClick }) => (
  <button
    type="button"
    id={id}
    className={`dash-kpi tone-${tone} ${onClick ? 'clickable' : ''}`}
    onClick={onClick}
    disabled={!onClick}
  >
    <div className="dash-kpi-top">
      <span className="dash-kpi-label">{label}</span>
      <span className="dash-kpi-icon">{icon}</span>
    </div>
    <div className="dash-kpi-value">{value}</div>
    <div className="dash-kpi-foot">
      {hint && <span className="dash-kpi-hint">{hint}</span>}
      {onClick && <ArrowUpRight size={13} className="dash-kpi-arrow" />}
    </div>
  </button>
);

const Panel: React.FC<{
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  action?: { label: string; onClick: () => void };
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, subtitle, icon, action, headerExtra, children, className = '' }) => (
  <section className={`dash-panel ${className}`}>
    <header className="dash-panel-header">
      <div className="dash-panel-heading">
        <h2 className="dash-panel-title">
          <span className="dash-panel-icon">{icon}</span>
          <span>{title}</span>
        </h2>
        {subtitle && <p className="dash-panel-sub">{subtitle}</p>}
      </div>
      <div className="dash-panel-header-right">
        {headerExtra}
        {action && (
          <button type="button" className="dash-panel-link" onClick={action.onClick}>
            <span>{action.label}</span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>
    </header>
    <div className="dash-panel-body">{children}</div>
  </section>
);

const ProgressRow: React.FC<{
  label: string;
  sub?: string;
  value: number;
  max: number;
  color: string;
  right: string;
  onClick?: () => void;
}> = ({ label, sub, value, max, color, right, onClick }) => {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={`dash-progress-row ${onClick ? 'clickable' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="dash-progress-head">
        <span className="dash-progress-label">
          {label}
          {sub && <span className="dash-progress-sub">{sub}</span>}
        </span>
        <span className="dash-progress-right">{right}</span>
      </div>
      <div className="dash-progress-track">
        <div className="dash-progress-bar" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
};

/* =========================================================
   TRANG TỔNG QUAN THEO VAI TRÒ (ADMIN / SALES / ACADEMIC / TEACHER)
   ========================================================= */

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const role = String(user?.role || '').toUpperCase();
  const isAdmin = role === 'ADMIN';
  const isSales = role === 'SALES';
  const isAcademic = role === 'ACADEMIC';
  const isTeacher = role === 'TEACHER';

  const canCreateLead = hasRequiredRole(role, ACTION_PERMISSIONS.LEAD_CREATE);
  const canOpenTests = hasRequiredRole(role, ROUTE_PERMISSIONS.tests);
  const canCreateClass = hasRequiredRole(role, ACTION_PERMISSIONS.CLASS_CREATE);
  const canOpenReports = hasRequiredRole(role, ROUTE_PERMISSIONS.reports);
  const canViewRevenue = hasRequiredRole(role, ACTION_PERMISSIONS.REVENUE_REPORT);

  const [isLoading, setIsLoading] = useState(
    () => !AnalyticsService.peekOverview() && !AcademicService.peekClasses()
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Dữ liệu thật theo role
  const [overview, setOverview] = useState<Partial<ExecutiveOverview> | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueData | null>(null);
  const [leaderboard, setLeaderboard] = useState<SalesConsultant[]>([]);
  const [leadStats, setLeadStats] = useState<LeadStatsResponse | null>(null);
  const [myLeads, setMyLeads] = useState<LeadWithDetails[]>([]);
  const [tests, setTests] = useState<PlacementTestWithDetails[]>([]);
  const [capacity, setCapacity] = useState<CapacityData | null>(null);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [enrollments, setEnrollments] = useState<ClassEnrollmentItem[]>([]);

  // Interactive tabs cho từng role
  const [salesQueueTab, setSalesQueueTab] = useState<'ALL' | 'NEW' | 'CONTACTING'>('ALL');
  const [academicExamTab, setAcademicExamTab] = useState<'PENDING_SCORE' | 'OVERDUE' | 'UPCOMING'>('PENDING_SCORE');
  const [hasInitAcademicTab, setHasInitAcademicTab] = useState(false);

  const todayISO = toLocalISODate(new Date());
  const todayWeekday = new Date().getDay();

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (!user) return;
      if (forceRefresh) {
        setIsRefreshing(true);
      } else if (!AnalyticsService.peekOverview() && !AcademicService.peekClasses()) {
        setIsLoading(true);
      }
      setLoadError(null);

      const jobs: Promise<unknown>[] = [];
      if (isTeacher) {
        jobs.push(AcademicService.getClasses(undefined, { forceRefresh }).then(setClasses));
        jobs.push(AcademicService.getEnrollments(undefined, { forceRefresh }).then(setEnrollments));
        jobs.push(
          PlacementTestService.getTests(
            { limit: 100, sortBy: 'test_date', sortOrder: 'ASC' },
            { forceRefresh }
          ).then((r) => setTests(r.tests))
        );
      } else {
        jobs.push(AnalyticsService.getOverview({ forceRefresh }).then(setOverview));
        jobs.push(AnalyticsService.getClassOccupancy(undefined, { forceRefresh }).then(setCapacity));
        jobs.push(
          PlacementTestService.getTests({ limit: 100, sortBy: 'test_date', sortOrder: 'ASC' }).then(
            (r) => setTests(r.tests)
          )
        );

        if (isAdmin) {
          jobs.push(LeadService.getStats().then(setLeadStats));
          jobs.push(AnalyticsService.getRevenue({ period: 'month' }, { forceRefresh }).then(setRevenueData));
          jobs.push(AnalyticsService.getLeaderboard({ limit: 5 }, { forceRefresh }).then(setLeaderboard));
        } else if (isSales) {
          jobs.push(
            LeadService.getLeads(
              { assignedSalesId: user.id, limit: 100, sortBy: 'updated_at', sortOrder: 'ASC' },
              { forceRefresh }
            ).then((r) => setMyLeads(r.leads))
          );
          jobs.push(AnalyticsService.getLeaderboard({ limit: 5 }, { forceRefresh }).then(setLeaderboard));
        } else if (isAcademic) {
          jobs.push(LeadService.getStats().then(setLeadStats));
        }
      }

      const results = await Promise.allSettled(jobs);
      if (results.some((r) => r.status === 'rejected')) {
        setLoadError('Một số số liệu chưa tải được từ máy chủ. Bấm "Làm mới" để thử lại.');
      }
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user, isTeacher, isAdmin, isSales, isAcademic]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  /* ---------- Số liệu dẫn xuất ---------- */
  const relevantTests = useMemo(
    () => (isSales ? tests.filter((t) => t.assignedSalesId === user?.id) : tests),
    [tests, isSales, user?.id]
  );

  const upcomingTests = useMemo(
    () =>
      relevantTests
        .filter((t) => t.attendanceStatus === 'SCHEDULED' && t.testDate.split('T')[0] >= todayISO)
        .sort((a, b) => (a.testDate + a.timeSlot).localeCompare(b.testDate + b.timeSlot)),
    [relevantTests, todayISO]
  );

  const overdueTests = useMemo(
    () =>
      relevantTests
        .filter((t) => t.attendanceStatus === 'SCHEDULED' && t.testDate.split('T')[0] < todayISO)
        .sort((a, b) => (a.testDate + a.timeSlot).localeCompare(b.testDate + b.timeSlot)),
    [relevantTests, todayISO]
  );

  const pendingScoreTests = useMemo(
    () =>
      relevantTests.filter(
        (t) =>
          t.attendanceStatus === 'PRESENT' &&
          (t.overallScore === null || t.overallScore === undefined)
      ),
    [relevantTests]
  );

  // Tự chọn tab có việc ưu tiên nhất cho Giáo vụ lần đầu tải xong
  useEffect(() => {
    if (!isAcademic || isLoading || hasInitAcademicTab) return;
    if (pendingScoreTests.length > 0) {
      setAcademicExamTab('PENDING_SCORE');
    } else if (overdueTests.length > 0) {
      setAcademicExamTab('OVERDUE');
    } else {
      setAcademicExamTab('UPCOMING');
    }
    setHasInitAcademicTab(true);
  }, [isAcademic, isLoading, hasInitAcademicTab, pendingScoreTests.length, overdueTests.length]);

  const activeCapacityClasses = useMemo(
    () => (capacity?.classes || []).filter((c) => !INACTIVE_CLASS_STATUSES.includes(c.status)),
    [capacity]
  );

  const nearFullClasses = useMemo(
    () => activeCapacityClasses.filter((c) => c.occupancyRate >= NEAR_FULL_THRESHOLD),
    [activeCapacityClasses]
  );

  const classStatusBreakdown = useMemo(() => {
    const stats = { open: 0, inProgress: 0, nearFull: 0, full: 0 };
    activeCapacityClasses.forEach((c) => {
      if (c.status === 'FULL' || c.occupancyRate >= 100) {
        stats.full += 1;
      } else if (c.occupancyRate >= NEAR_FULL_THRESHOLD) {
        stats.nearFull += 1;
      } else if (c.status === 'IN_PROGRESS') {
        stats.inProgress += 1;
      } else {
        stats.open += 1;
      }
    });
    return stats;
  }, [activeCapacityClasses]);

  // SALES metrics
  const myStageCounts = useMemo(() => {
    const counts: Record<LeadPipelineStage, number> = {
      NEW: 0,
      CONTACTING: 0,
      TEST_SCHEDULED: 0,
      ENROLLED: 0,
      LOST: 0,
    };
    myLeads.forEach((l) => {
      counts[l.pipelineStage] = (counts[l.pipelineStage] || 0) + 1;
    });
    return counts;
  }, [myLeads]);

  const followUpLeads = useMemo(
    () =>
      myLeads
        .filter((l) => l.pipelineStage === 'NEW' || l.pipelineStage === 'CONTACTING')
        .sort((a, b) => {
          if (a.pipelineStage === 'NEW' && b.pipelineStage !== 'NEW') return -1;
          if (a.pipelineStage !== 'NEW' && b.pipelineStage === 'NEW') return 1;
          const ta = a.lastContactedAt ? new Date(a.lastContactedAt).getTime() : 0;
          const tb = b.lastContactedAt ? new Date(b.lastContactedAt).getTime() : 0;
          return ta - tb;
        }),
    [myLeads]
  );

  const filteredSalesQueue = useMemo(() => {
    if (salesQueueTab === 'ALL') return followUpLeads;
    return followUpLeads.filter((l) => l.pipelineStage === salesQueueTab);
  }, [followUpLeads, salesQueueTab]);

  // TEACHER metrics
  const activeTeacherClasses = useMemo(
    () => classes.filter((c) => !INACTIVE_CLASS_STATUSES.includes(c.status)),
    [classes]
  );

  const todayClasses = useMemo(
    () =>
      activeTeacherClasses
        .filter(
          (c) =>
            c.status !== 'PLANNING' &&
            (c.startDate ? c.startDate.split('T')[0] <= todayISO : true) &&
            (SCHEDULE_WEEKDAYS[c.scheduleDays] || []).includes(todayWeekday)
        )
        .sort((a, b) => (a.timeSlot || '').localeCompare(b.timeSlot || '')),
    [activeTeacherClasses, todayISO, todayWeekday]
  );

  const activeStudentCount = useMemo(
    () => enrollments.filter((e) => e.status === 'ENROLLED').length,
    [enrollments]
  );

  /* ---------- KPI theo vai trò ---------- */
  const kpis: KpiCardProps[] = useMemo(() => {
    if (isTeacher) {
      const assignedPendingCount = upcomingTests.length + pendingScoreTests.length;
      return [
        {
          id: 'kpi-teacher-classes',
          label: 'Lớp đang phụ trách',
          value: activeTeacherClasses.length,
          hint: `${classes.length} tổng số lớp được giao`,
          icon: <School size={17} />,
          tone: 'indigo',
          onClick: () => navigate('/classes'),
        },
        {
          id: 'kpi-teacher-students',
          label: 'Học viên đang học',
          value: activeStudentCount,
          hint: 'Trong các lớp bạn phụ trách',
          icon: <Users size={17} />,
          tone: 'sky',
          onClick: () => navigate('/students'),
        },
        {
          id: 'kpi-teacher-today',
          label: 'Ca dạy hôm nay',
          value: todayClasses.length,
          hint: todayClasses[0] ? `Sớm nhất: ${todayClasses[0].timeSlot}` : 'Hôm nay không có lịch dạy',
          icon: <CalendarClock size={17} />,
          tone: 'amber',
        },
        {
          id: 'kpi-teacher-tests',
          label: 'Test đầu vào được giao',
          value: assignedPendingCount,
          hint:
            pendingScoreTests.length > 0
              ? `${pendingScoreTests.length} bài chờ nhập điểm · ${upcomingTests.length} ca sắp thi`
              : upcomingTests[0]
                ? `Gần nhất: ${formatShortDate(upcomingTests[0].testDate)} · ${upcomingTests[0].timeSlot}`
                : 'Chưa có lịch test được giao',
          icon: <ClipboardCheck size={17} />,
          tone: 'emerald',
          onClick: () => navigate('/tests'),
        },
      ];
    }

    if (isSales) {
      const total = myLeads.length;
      const rate = total > 0 ? ((myStageCounts.ENROLLED / total) * 100).toFixed(1) : '0.0';
      return [
        {
          id: 'kpi-sales-leads',
          label: 'Lead tôi phụ trách',
          value: total,
          hint: `${total - myStageCounts.LOST} đang hoạt động`,
          icon: <Users size={17} />,
          tone: 'indigo',
          onClick: () => navigate('/leads'),
        },
        {
          id: 'kpi-sales-followup',
          label: 'Cần chăm sóc ngay',
          value: followUpLeads.length,
          hint: `${myStageCounts.NEW} lead mới chưa gọi`,
          icon: <PhoneCall size={17} />,
          tone: 'rose',
          onClick: () => navigate('/leads'),
        },
        {
          id: 'kpi-sales-tests',
          label: 'Đã hẹn Placement Test',
          value: myStageCounts.TEST_SCHEDULED,
          hint: `${upcomingTests.length} ca thi sắp diễn ra`,
          icon: <ClipboardList size={17} />,
          tone: 'amber',
          onClick: () => navigate('/tests'),
        },
        {
          id: 'kpi-sales-enrolled',
          label: 'Đã chốt nhập học',
          value: myStageCounts.ENROLLED,
          hint: `Tỷ lệ chuyển đổi ${rate}%`,
          icon: <Target size={17} />,
          tone: 'emerald',
          onClick: () => navigate('/students'),
        },
      ];
    }

    if (isAcademic) {
      return [
        {
          id: 'kpi-academic-score',
          label: 'Bài test chờ chấm điểm',
          value: pendingScoreTests.length,
          hint: 'Thí sinh đã dự thi, cần nhập điểm',
          icon: <ClipboardCheck size={17} />,
          tone: 'rose',
          onClick: () => navigate('/tests'),
        },
        {
          id: 'kpi-academic-overdue',
          label: 'Quá hạn điểm danh',
          value: overdueTests.length,
          hint: 'Đã qua ngày thi chưa chốt trạng thái',
          icon: <AlertCircle size={17} />,
          tone: 'amber',
          onClick: () => navigate('/tests'),
        },
        {
          id: 'kpi-academic-upcoming',
          label: 'Ca test sắp diễn ra',
          value: upcomingTests.length,
          hint: upcomingTests[0]
            ? `Gần nhất: ${formatShortDate(upcomingTests[0].testDate)} · ${upcomingTests[0].timeSlot}`
            : 'Chưa có lịch thi mới',
          icon: <CalendarClock size={17} />,
          tone: 'indigo',
          onClick: () => navigate('/tests'),
        },
        {
          id: 'kpi-academic-occupancy',
          label: 'Tỷ lệ lấp đầy lớp',
          value: `${Number(capacity?.overallOccupancyRate ?? overview?.averageOccupancyRate ?? 0).toFixed(1)}%`,
          hint: `${activeCapacityClasses.length} lớp mở · ${nearFullClasses.length} lớp sắp đầy`,
          icon: <School size={17} />,
          tone: 'emerald',
          onClick: () => navigate('/classes'),
        },
      ];
    }

    // ADMIN
    return [
      ...(canViewRevenue
        ? [
            {
              id: 'kpi-admin-revenue',
              label: 'Doanh thu thực thu',
              value: formatCompactVnd(overview?.totalRevenue),
              hint: `${overview?.totalTransactions ?? 0} giao dịch · ${formatVnd(overview?.totalRevenue)}`,
              icon: <Wallet size={17} />,
              tone: 'emerald' as const,
              onClick: () => navigate('/reports'),
            },
          ]
        : []),
      {
        id: 'kpi-admin-leads',
        label: 'Tổng Lead tuyển sinh',
        value: overview?.totalLeads ?? 0,
        hint: `+${overview?.newLeadsThisMonth ?? 0} lead mới trong tháng`,
        icon: <Users size={17} />,
        tone: 'indigo',
        onClick: () => navigate('/leads'),
      },
      {
        id: 'kpi-admin-conversion',
        label: 'Tỷ lệ chốt nhập học',
        value: `${Number(overview?.conversionRate ?? 0).toFixed(1)}%`,
        hint: `${overview?.totalEnrolled ?? 0} học viên đã ghi danh`,
        icon: <TrendingUp size={17} />,
        tone: 'violet',
        onClick: () => navigate('/reports'),
      },
      {
        id: 'kpi-admin-classes',
        label: 'Lớp đang hoạt động',
        value: overview?.activeClassesCount ?? activeCapacityClasses.length,
        hint: `Lấp đầy TB ${Number(capacity?.overallOccupancyRate ?? overview?.averageOccupancyRate ?? 0).toFixed(1)}%`,
        icon: <School size={17} />,
        tone: 'sky',
        onClick: () => navigate('/classes'),
      },
    ];
  }, [
    isTeacher,
    isSales,
    isAcademic,
    canViewRevenue,
    navigate,
    overview,
    capacity,
    classes.length,
    activeTeacherClasses.length,
    activeStudentCount,
    todayClasses,
    myLeads.length,
    myStageCounts,
    followUpLeads.length,
    upcomingTests,
    pendingScoreTests.length,
    overdueTests.length,
    activeCapacityClasses.length,
    nearFullClasses.length,
  ]);

  /* ---------- Thao tác nhanh trên Header ---------- */
  const quickActions = [
    canCreateLead && {
      id: 'qa-add-lead',
      label: 'Thêm Lead',
      icon: <Plus size={14} />,
      to: '/leads',
      primary: isSales || isAdmin,
    },
    canOpenTests && !isAdmin && {
      id: 'qa-tests',
      label: 'Lịch Placement Test',
      icon: <CalendarClock size={14} />,
      to: '/tests',
    },
    canCreateClass && {
      id: 'qa-classes',
      label: isAcademic ? 'Mở lớp mới' : 'Lớp học',
      icon: <School size={14} />,
      to: '/classes',
      primary: isAcademic,
    },
    isTeacher && {
      id: 'qa-classes-teacher',
      label: 'Lớp của tôi',
      icon: <BookOpen size={14} />,
      to: '/classes',
      primary: true,
    },
    isTeacher && {
      id: 'qa-students',
      label: 'Học viên',
      icon: <GraduationCap size={14} />,
      to: '/students',
    },
    canOpenReports && {
      id: 'qa-reports',
      label: 'Báo cáo',
      icon: <BarChart3 size={14} />,
      to: '/reports',
    },
  ].filter(Boolean) as {
    id: string;
    label: string;
    icon: React.ReactNode;
    to: string;
    primary?: boolean;
  }[];

  const handleRefreshAll = () => {
    AnalyticsService.invalidateCache();
    LeadService.invalidateCache();
    PlacementTestService.invalidateCache();
    AcademicService.invalidateCache();
    loadData(true);
  };

  /* =========================================================
     BODY RIÊNG CHO TỪNG VAI TRÒ
     ========================================================= */

  // 1. ADMIN WORKSPACE
  const renderAdminBody = () => {
    const periods = (revenueData?.periods || []).slice(-6);
    const maxRev = Math.max(...periods.map((p) => p.revenue), 1);

    const adminAlerts: Array<{
      key: string;
      icon: React.ReactNode;
      tone: Tone;
      title: string;
      meta: string;
      badge: string;
      to: string;
    }> = [];

    const newLeadsCount = leadStats?.byStage?.NEW ?? 0;
    if (newLeadsCount > 0) {
      adminAlerts.push({
        key: 'a-new',
        icon: <UserPlus size={15} />,
        tone: 'rose',
        title: `${newLeadsCount} lead mới chưa được liên hệ`,
        meta: 'Cần phân bổ tư vấn viên gọi sớm để tối ưu tỷ lệ chốt',
        badge: 'Ưu tiên',
        to: '/leads',
      });
    }
    if (pendingScoreTests.length > 0) {
      adminAlerts.push({
        key: 'a-score',
        icon: <ClipboardCheck size={15} />,
        tone: 'amber',
        title: `${pendingScoreTests.length} bài thi thử đang chờ nhập điểm`,
        meta: 'Thí sinh đã dự thi, cần hoàn tất điểm để tư vấn lộ trình',
        badge: 'Khảo thí',
        to: '/tests',
      });
    }
    if (overdueTests.length > 0) {
      adminAlerts.push({
        key: 'a-overdue',
        icon: <AlertCircle size={15} />,
        tone: 'amber',
        title: `${overdueTests.length} ca test quá hạn chưa điểm danh`,
        meta: 'Giáo vụ cần cập nhật Có mặt / Vắng mặt',
        badge: 'Điểm danh',
        to: '/tests',
      });
    }
    if (nearFullClasses.length > 0) {
      adminAlerts.push({
        key: 'a-full',
        icon: <Flame size={15} />,
        tone: 'emerald',
        title: `${nearFullClasses.length} lớp đã lấp đầy ≥ ${NEAR_FULL_THRESHOLD}%`,
        meta: nearFullClasses.slice(0, 3).map((c) => c.classCode).join(', '),
        badge: 'Mở thêm lớp',
        to: '/classes',
      });
    }
    if (upcomingTests.length > 0) {
      adminAlerts.push({
        key: 'a-upcoming',
        icon: <CalendarClock size={15} />,
        tone: 'indigo',
        title: `${upcomingTests.length} ca Placement Test sắp diễn ra`,
        meta: `Gần nhất: ${formatShortDate(upcomingTests[0].testDate)} · ${upcomingTests[0].timeSlot}`,
        badge: 'Lịch thi',
        to: '/tests',
      });
    }

    const stageCounts =
      (leadStats?.byStage as Record<LeadPipelineStage, number>) || {
        NEW: 0,
        CONTACTING: 0,
        TEST_SCHEDULED: 0,
        ENROLLED: 0,
        LOST: 0,
      };
    const stageTotal = STAGE_ORDER.reduce((sum, s) => sum + (stageCounts[s] || 0), 0);

    const topOccupancy = [...activeCapacityClasses]
      .sort((a, b) => b.occupancyRate - a.occupancyRate)
      .slice(0, 5);

    return (
      <>
        {/* Row 1: Revenue Chart + Actionable Alerts */}
        <div className="dash-bento-2">
          <Panel
            title="Xu hướng doanh thu thực thu"
            subtitle={
              revenueData
                ? `Trung bình ${formatCompactVnd(revenueData.averageOrderValue)} / giao dịch`
                : 'Theo dõi thu học phí theo tháng'
            }
            icon={<Wallet size={15} />}
            action={{ label: 'Chi tiết báo cáo', onClick: () => navigate('/reports') }}
          >
            {periods.length === 0 ? (
              <div className="dash-empty compact">
                <BarChart3 size={26} />
                <span>Chưa có dữ liệu giao dịch doanh thu theo tháng.</span>
              </div>
            ) : (
              <>
                <div className="dash-bar-chart">
                  {periods.map((p) => {
                    const heightPct = Math.max(10, Math.round((p.revenue / maxRev) * 100));
                    return (
                      <div key={p.period} className="dash-bar-col">
                        <span className="dash-bar-val">{formatCompactVnd(p.revenue)}</span>
                        <div className="dash-bar-track">
                          <div
                            className="dash-bar-fill"
                            style={{ height: `${heightPct}%` }}
                            title={`${p.period}: ${formatVnd(p.revenue)} (${p.transactionCount} GD)`}
                          />
                        </div>
                        <span className="dash-bar-label">{formatPeriodLabel(p.period)}</span>
                      </div>
                    );
                  })}
                </div>

                {revenueData?.byPaymentMethod && revenueData.byPaymentMethod.length > 0 && (
                  <div className="dash-payment-strip">
                    {revenueData.byPaymentMethod.map((pm) => (
                      <div key={pm.paymentMethod} className="dash-payment-chip">
                        <CreditCard size={13} />
                        <span className="dash-payment-name">{pm.methodName}</span>
                        <strong>{pm.percentage.toFixed(0)}%</strong>
                        <span className="dash-payment-amt">({formatCompactVnd(pm.amount)})</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </Panel>

          <Panel
            title="Điểm cần điều hành"
            subtitle="Các hạng mục cần xử lý ưu tiên hôm nay"
            icon={<Sparkles size={15} />}
          >
            {adminAlerts.length === 0 ? (
              <div className="dash-empty">
                <CheckCircle2 size={28} />
                <span>Mọi bộ phận đang vận hành ổn định, chưa có cảnh báo mới.</span>
              </div>
            ) : (
              <ul className="dash-task-list">
                {adminAlerts.map((item) => (
                  <li key={item.key}>
                    <button
                      type="button"
                      className="dash-task-item"
                      onClick={() => navigate(item.to)}
                    >
                      <span className={`dash-task-icon tone-${item.tone}`}>{item.icon}</span>
                      <span className="dash-task-body">
                        <span className="dash-task-title">{item.title}</span>
                        <span className="dash-task-meta">{item.meta}</span>
                      </span>
                      <span className={`dash-task-badge tone-${item.tone}`}>{item.badge}</span>
                      <ArrowRight size={14} className="dash-task-arrow" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        {/* Row 2: 3-Column Executive Insights */}
        <div className="dash-bento-3">
          {/* Col 1: Pipeline Funnel */}
          <Panel
            title="Phễu tuyển sinh"
            icon={<TrendingUp size={15} />}
            action={{ label: 'Kanban', onClick: () => navigate('/leads') }}
          >
            {stageTotal === 0 ? (
              <div className="dash-empty compact">
                <Users size={24} />
                <span>Chưa có dữ liệu Lead.</span>
              </div>
            ) : (
              <div className="dash-stack-sm">
                {STAGE_ORDER.map((s) => {
                  const count = stageCounts[s] || 0;
                  const pct = Math.round((count / stageTotal) * 100);
                  return (
                    <ProgressRow
                      key={s}
                      label={STAGE_META[s].label}
                      value={count}
                      max={stageTotal}
                      color={STAGE_META[s].color}
                      right={`${count} (${pct}%)`}
                      onClick={() => navigate('/leads')}
                    />
                  );
                })}
              </div>
            )}
          </Panel>

          {/* Col 2: Top Sales Leaderboard */}
          <Panel
            title="Xếp hạng tư vấn viên"
            icon={<Trophy size={15} />}
            action={{ label: 'Xem thêm', onClick: () => navigate('/reports') }}
          >
            {leaderboard.length === 0 ? (
              <div className="dash-empty compact">
                <Trophy size={24} />
                <span>Chưa có dữ liệu xếp hạng tư vấn viên.</span>
              </div>
            ) : (
              <div className="dash-leaderboard-list">
                {leaderboard.slice(0, 4).map((rep, idx) => (
                  <div key={rep.consultantId} className="dash-leader-row">
                    <span className={`dash-rank-pill rank-${idx + 1}`}>#{idx + 1}</span>
                    <div className="dash-leader-info">
                      <div className="dash-leader-name">{rep.consultantName}</div>
                      <div className="dash-leader-sub">
                        {rep.leadsEnrolled} chốt · Tỷ lệ {Number(rep.conversionRate || 0).toFixed(0)}%
                      </div>
                    </div>
                    <div className="dash-leader-rev">{formatCompactVnd(rep.totalRevenueGenerated)}</div>
                  </div>
                ))}
              </div>
            )}
          </Panel>

          {/* Col 3: Class Occupancy */}
          <Panel
            title="Sĩ số lớp nổi bật"
            icon={<School size={15} />}
            action={{ label: 'Lớp học', onClick: () => navigate('/classes') }}
          >
            {topOccupancy.length === 0 ? (
              <div className="dash-empty compact">
                <School size={24} />
                <span>Chưa có lớp học đang mở.</span>
              </div>
            ) : (
              <div className="dash-stack-sm">
                {topOccupancy.map((c) => (
                  <ProgressRow
                    key={c.classId}
                    label={c.classCode}
                    sub={c.room ? ` · ${c.room}` : undefined}
                    value={c.currentEnrolled}
                    max={c.maxCapacity}
                    color={
                      c.occupancyRate >= 100
                        ? '#dc2626'
                        : c.occupancyRate >= NEAR_FULL_THRESHOLD
                          ? '#f59e0b'
                          : '#10b981'
                    }
                    right={`${c.currentEnrolled}/${c.maxCapacity} (${c.occupancyRate}%)`}
                    onClick={() => navigate(`/classes?classId=${c.classId}`)}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </>
    );
  };

  // 2. SALES WORKSPACE
  const renderSalesBody = () => {
    const total = myLeads.length;
    const myRank = leaderboard.find((r) => r.consultantId === user?.id);
    const openClassesToPitch = [...activeCapacityClasses]
      .filter((c) => c.maxCapacity > c.currentEnrolled)
      .sort((a, b) => b.maxCapacity - b.currentEnrolled - (a.maxCapacity - a.currentEnrolled))
      .slice(0, 5);

    return (
      <>
        {/* Full-Width Personal Pipeline Visual Bar */}
        <section className="dash-panel">
          <div className="dash-funnel-strip-wrap">
            <div className="dash-funnel-strip-head">
              <div>
                <h2 className="dash-panel-title">
                  <span className="dash-panel-icon"><TrendingUp size={15} /></span>
                  <span>Phễu tuyển sinh cá nhân của bạn</span>
                </h2>
                <p className="dash-panel-sub">
                  Phân bổ {total} khách hàng bạn đang phụ trách theo 5 giai đoạn
                </p>
              </div>
              {myRank && (
                <div className="dash-my-rank-chip">
                  <Trophy size={14} />
                  <span>Hạng #{myRank.rank} toàn trung tâm</span>
                  <strong>· {formatCompactVnd(myRank.totalRevenueGenerated)}</strong>
                </div>
              )}
            </div>

            {/* Segmented visual bar */}
            <div className="dash-segmented-bar" aria-label="Phân bổ phễu Lead">
              {total > 0 ? (
                STAGE_ORDER.map((s) => {
                  const pct = (myStageCounts[s] / total) * 100;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={s}
                      className="dash-segmented-slice"
                      style={{ width: `${pct}%`, background: STAGE_META[s].color }}
                      title={`${STAGE_META[s].label}: ${myStageCounts[s]} lead (${pct.toFixed(0)}%)`}
                    />
                  );
                })
              ) : (
                <div className="dash-segmented-empty" />
              )}
            </div>

            <div className="dash-stage-grid">
              {STAGE_ORDER.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="dash-stage-pill-card"
                  onClick={() => navigate('/leads')}
                >
                  <span className="dash-stage-dot" style={{ background: STAGE_META[s].color }} />
                  <span className="dash-stage-name">{STAGE_META[s].label}</span>
                  <strong className="dash-stage-num">{myStageCounts[s]}</strong>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Main 2-Column Sales Cockpit */}
        <div className="dash-bento-2">
          {/* Left: Interactive Follow-Up Queue */}
          <Panel
            title="Hàng đợi chăm sóc Lead"
            subtitle="Ưu tiên Lead mới và khách lâu chưa liên hệ lên đầu"
            icon={<PhoneCall size={15} />}
            headerExtra={
              <div className="dash-mini-tabs">
                <button
                  type="button"
                  className={salesQueueTab === 'ALL' ? 'active' : ''}
                  onClick={() => setSalesQueueTab('ALL')}
                >
                  Tất cả ({followUpLeads.length})
                </button>
                <button
                  type="button"
                  className={salesQueueTab === 'NEW' ? 'active' : ''}
                  onClick={() => setSalesQueueTab('NEW')}
                >
                  Mới ({myStageCounts.NEW})
                </button>
                <button
                  type="button"
                  className={salesQueueTab === 'CONTACTING' ? 'active' : ''}
                  onClick={() => setSalesQueueTab('CONTACTING')}
                >
                  Đang tư vấn ({myStageCounts.CONTACTING})
                </button>
              </div>
            }
            action={{ label: 'Mở Leads', onClick: () => navigate('/leads') }}
          >
            {filteredSalesQueue.length === 0 ? (
              <div className="dash-empty">
                <CheckCircle2 size={28} />
                <span>Tuyệt vời! Không có Lead nào đang chờ xử lý ở mục này.</span>
              </div>
            ) : (
              <ul className="dash-task-list">
                {filteredSalesQueue.slice(0, 8).map((lead) => {
                  const d = daysSince(lead.lastContactedAt);
                  const isNew = lead.pipelineStage === 'NEW';
                  const urgencyText =
                    d === null ? 'Chưa liên hệ' : d === 0 ? 'Gọi hôm nay' : `${d} ngày trước`;
                  return (
                    <li key={lead.id}>
                      <button
                        type="button"
                        className="dash-task-item"
                        onClick={() => navigate(`/leads?leadId=${lead.id}`)}
                      >
                        <span className={`dash-task-icon tone-${isNew ? 'rose' : 'sky'}`}>
                          <PhoneCall size={14} />
                        </span>
                        <span className="dash-task-body">
                          <span className="dash-task-title">
                            {lead.fullName}
                            <span className="dash-inline-chip">{lead.interest}</span>
                          </span>
                          <span className="dash-task-meta">
                            {lead.phoneNumber} · {urgencyText}
                          </span>
                        </span>
                        <span className={`dash-task-badge tone-${isNew ? 'rose' : 'sky'}`}>
                          {STAGE_META[lead.pipelineStage].short}
                        </span>
                        <ArrowRight size={14} className="dash-task-arrow" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>

          {/* Right Stack: Upcoming Tests + Open Classes to Pitch */}
          <div className="dash-side-col">
            <Panel
              title="Lịch Placement Test sắp tới"
              subtitle="Khách hàng của bạn đã đặt lịch thi thử"
              icon={<CalendarClock size={15} />}
              action={{ label: 'Lịch test', onClick: () => navigate('/tests') }}
            >
              {upcomingTests.length === 0 ? (
                <div className="dash-empty compact">
                  <CalendarClock size={24} />
                  <span>Chưa có khách hàng nào sắp thi Placement Test.</span>
                </div>
              ) : (
                <ul className="dash-task-list">
                  {upcomingTests.slice(0, 4).map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        className="dash-task-item"
                        onClick={() =>
                          navigate(
                            t.leadFullName
                              ? `/tests?search=${encodeURIComponent(t.leadFullName)}`
                              : '/tests'
                          )
                        }
                      >
                        <span className="dash-task-icon tone-amber">
                          <ClipboardList size={14} />
                        </span>
                        <span className="dash-task-body">
                          <span className="dash-task-title">{t.leadFullName}</span>
                          <span className="dash-task-meta">
                            {formatShortDate(t.testDate)} · {t.timeSlot}
                            {t.room ? ` · ${t.room}` : ''}
                          </span>
                        </span>
                        <span className="dash-task-badge tone-amber">{t.testType}</span>
                        <ArrowRight size={14} className="dash-task-arrow" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <Panel
              title="Lớp còn chỗ để tư vấn"
              subtitle="Gợi ý xếp lớp ngay cho học viên đã chốt"
              icon={<School size={15} />}
              action={{ label: 'Tất cả lớp', onClick: () => navigate('/classes') }}
            >
              {openClassesToPitch.length === 0 ? (
                <div className="dash-empty compact">
                  <School size={24} />
                  <span>Hiện chưa có lớp học nào còn chỗ trống.</span>
                </div>
              ) : (
                <div className="dash-stack-sm">
                  {openClassesToPitch.map((c) => {
                    const seatsLeft = Math.max(0, c.maxCapacity - c.currentEnrolled);
                    return (
                      <ProgressRow
                        key={c.classId}
                        label={c.classCode}
                        sub={c.courseName ? ` · ${c.courseName}` : undefined}
                        value={c.currentEnrolled}
                        max={c.maxCapacity}
                        color={c.occupancyRate >= NEAR_FULL_THRESHOLD ? '#f59e0b' : '#10b981'}
                        right={`Còn ${seatsLeft} chỗ`}
                        onClick={() => navigate(`/classes?classId=${c.classId}`)}
                      />
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>
        </div>
      </>
    );
  };

  // 3. ACADEMIC WORKSPACE
  const renderAcademicBody = () => {
    const activeExamList =
      academicExamTab === 'PENDING_SCORE'
        ? pendingScoreTests
        : academicExamTab === 'OVERDUE'
          ? overdueTests
          : upcomingTests;

    const activeExamMeta =
      academicExamTab === 'PENDING_SCORE'
        ? { tone: 'rose' as Tone, badge: 'Chấm điểm', empty: 'Tất cả bài thi đã dự thi đều đã được chấm điểm.' }
        : academicExamTab === 'OVERDUE'
          ? { tone: 'amber' as Tone, badge: 'Điểm danh', empty: 'Không có ca thi nào quá hạn điểm danh.' }
          : { tone: 'indigo' as Tone, badge: 'Sắp thi', empty: 'Chưa có ca thi nào sắp diễn ra.' };

    const sortedOccupancy = [...activeCapacityClasses]
      .sort((a, b) => b.occupancyRate - a.occupancyRate)
      .slice(0, 6);

    const totalSeats = capacity?.totalCapacity || 0;
    const totalEnrolledSeats = capacity?.totalEnrolled || 0;
    const fillPct = totalSeats > 0 ? Math.round((totalEnrolledSeats / totalSeats) * 100) : 0;

    return (
      <div className="dash-bento-2">
        {/* Left: Tabbed Placement Test Operations Queue */}
        <Panel
          title="Hàng đợi khảo thí & chấm điểm"
          subtitle="Xử lý điểm danh và nhập điểm 4 kỹ năng cho thí sinh"
          icon={<ClipboardCheck size={15} />}
          headerExtra={
            <div className="dash-mini-tabs">
              <button
                type="button"
                className={academicExamTab === 'PENDING_SCORE' ? 'active' : ''}
                onClick={() => setAcademicExamTab('PENDING_SCORE')}
              >
                Chờ chấm ({pendingScoreTests.length})
              </button>
              <button
                type="button"
                className={academicExamTab === 'OVERDUE' ? 'active' : ''}
                onClick={() => setAcademicExamTab('OVERDUE')}
              >
                Điểm danh ({overdueTests.length})
              </button>
              <button
                type="button"
                className={academicExamTab === 'UPCOMING' ? 'active' : ''}
                onClick={() => setAcademicExamTab('UPCOMING')}
              >
                Sắp thi ({upcomingTests.length})
              </button>
            </div>
          }
          action={{ label: 'Mở Khảo thí', onClick: () => navigate('/tests') }}
        >
          {activeExamList.length === 0 ? (
            <div className="dash-empty">
              <CheckCircle2 size={28} />
              <span>{activeExamMeta.empty}</span>
            </div>
          ) : (
            <ul className="dash-task-list">
              {activeExamList.slice(0, 8).map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className="dash-task-item"
                    onClick={() =>
                      navigate(
                        t.leadFullName
                          ? `/tests?search=${encodeURIComponent(t.leadFullName)}`
                          : '/tests'
                      )
                    }
                  >
                    <span className={`dash-task-icon tone-${activeExamMeta.tone}`}>
                      <ClipboardList size={14} />
                    </span>
                    <span className="dash-task-body">
                      <span className="dash-task-title">
                        {t.leadFullName || `Thí sinh #${t.leadId}`}
                        <span className="dash-inline-chip">{t.testType}</span>
                      </span>
                      <span className="dash-task-meta">
                        {formatShortDate(t.testDate)} · {t.timeSlot}
                        {t.room ? ` · ${t.room}` : ''}
                      </span>
                    </span>
                    <span className={`dash-task-badge tone-${activeExamMeta.tone}`}>
                      {activeExamMeta.badge}
                    </span>
                    <ArrowRight size={14} className="dash-task-arrow" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {/* Right: Class Status Breakdown + Occupancy Alert Board */}
        <div className="dash-side-col">
          <Panel
            title="Phân bổ trạng thái lớp học"
            subtitle={`Tổng sĩ số: ${totalEnrolledSeats}/${totalSeats} chỗ (${fillPct}%)`}
            icon={<BookOpen size={15} />}
            action={{ label: 'Quản lý lớp', onClick: () => navigate('/classes') }}
          >
            <div className="dash-mini-stat-grid">
              <div className="dash-mini-stat tone-emerald" onClick={() => navigate('/classes')}>
                <span className="dash-mini-stat-label">Đang tuyển sinh</span>
                <strong>{classStatusBreakdown.open}</strong>
              </div>
              <div className="dash-mini-stat tone-sky" onClick={() => navigate('/classes')}>
                <span className="dash-mini-stat-label">Đang học</span>
                <strong>{classStatusBreakdown.inProgress}</strong>
              </div>
              <div className="dash-mini-stat tone-amber" onClick={() => navigate('/classes')}>
                <span className="dash-mini-stat-label">Sắp đầy (≥80%)</span>
                <strong>{classStatusBreakdown.nearFull}</strong>
              </div>
              <div className="dash-mini-stat tone-rose" onClick={() => navigate('/classes')}>
                <span className="dash-mini-stat-label">Đã đầy 100%</span>
                <strong>{classStatusBreakdown.full}</strong>
              </div>
            </div>
          </Panel>

          <Panel
            title="Cảnh báo sĩ số lớp"
            subtitle="Các lớp có mật độ cao nhất cần theo dõi mở thêm lớp"
            icon={<School size={15} />}
          >
            {sortedOccupancy.length === 0 ? (
              <div className="dash-empty compact">
                <School size={24} />
                <span>Chưa có lớp học đang mở.</span>
              </div>
            ) : (
              <div className="dash-stack-sm">
                {sortedOccupancy.map((c) => (
                  <ProgressRow
                    key={c.classId}
                    label={c.classCode}
                    sub={c.room ? ` · ${c.room}` : undefined}
                    value={c.currentEnrolled}
                    max={c.maxCapacity}
                    color={
                      c.occupancyRate >= 100
                        ? '#dc2626'
                        : c.occupancyRate >= NEAR_FULL_THRESHOLD
                          ? '#f59e0b'
                          : '#10b981'
                    }
                    right={`${c.currentEnrolled}/${c.maxCapacity} (${c.occupancyRate}%)`}
                    onClick={() => navigate(`/classes?classId=${c.classId}`)}
                  />
                ))}
              </div>
            )}
          </Panel>
        </div>
      </div>
    );
  };

  // 4. TEACHER WORKSPACE
  const renderTeacherBody = () => {
    const classesByWeekday = new Map<number, ClassItem[]>();
    WEEKDAY_COLUMNS.forEach((col) => classesByWeekday.set(col.day, []));
    activeTeacherClasses.forEach((cls) => {
      const days = SCHEDULE_WEEKDAYS[cls.scheduleDays] || [];
      days.forEach((d) => {
        const list = classesByWeekday.get(d);
        if (list) list.push(cls);
      });
    });
    classesByWeekday.forEach((list) =>
      list.sort((a, b) => (a.timeSlot || '').localeCompare(b.timeSlot || ''))
    );

    return (
      <>
        {/* Full-Width Weekly Teaching Timetable */}
        <Panel
          title="Thời khóa biểu giảng dạy trong tuần"
          subtitle="Bấm vào từng ca học để xem danh sách học viên của lớp"
          icon={<CalendarDays size={15} />}
          action={{ label: 'Quản lý lớp', onClick: () => navigate('/classes') }}
        >
          <div className="dash-week-grid">
            {WEEKDAY_COLUMNS.map((col) => {
              const dayClasses = classesByWeekday.get(col.day) || [];
              const isToday = col.day === todayWeekday;
              return (
                <div
                  key={col.day}
                  className={`dash-week-col ${isToday ? 'is-today' : ''}`}
                >
                  <div className="dash-week-col-head">
                    <span className="dash-week-day">{col.label}</span>
                    {isToday && <span className="dash-today-tag">Hôm nay</span>}
                  </div>
                  <div className="dash-week-col-body">
                    {dayClasses.length === 0 ? (
                      <span className="dash-week-free">Trống lịch</span>
                    ) : (
                      dayClasses.map((cls) => (
                        <button
                          key={`${col.day}-${cls.id}`}
                          type="button"
                          className="dash-week-slot"
                          onClick={() => navigate(`/classes?classId=${cls.id}&tab=ROSTER`)}
                          title={`${cls.className} (${cls.timeSlot}) - ${cls.room || 'Chưa xếp phòng'}`}
                        >
                          <span className="dash-week-slot-time">{cls.timeSlot || 'Chưa xếp ca'}</span>
                          <span className="dash-week-slot-code">{cls.classCode}</span>
                          <span className="dash-week-slot-room">
                            {cls.room || 'Chưa xếp phòng'} · {cls.currentEnrolled} HV
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>

        {/* Bottom Grid: Today's Focus + Assigned Placement Tests & Classes */}
        <div className="dash-bento-teacher">
          <div className="dash-side-col">
            <Panel
              title={`Lịch dạy hôm nay (${new Date().toLocaleDateString('vi-VN', { weekday: 'long' })})`}
              icon={<CalendarClock size={15} />}
            >
              {todayClasses.length === 0 ? (
                <div className="dash-empty compact">
                  <CheckCircle2 size={26} />
                  <span>Hôm nay bạn không có ca giảng dạy nào.</span>
                </div>
              ) : (
                <div className="dash-today-list">
                  {todayClasses.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className="dash-today-card"
                      onClick={() => navigate(`/classes?classId=${c.id}&tab=ROSTER`)}
                    >
                      <div className="dash-today-time-box">
                        <Clock size={14} />
                        <span>{c.timeSlot || 'Chưa xếp ca'}</span>
                      </div>
                      <div className="dash-today-info">
                        <div className="dash-today-name">{c.className}</div>
                        <div className="dash-today-meta">
                          <span><MapPin size={12} /> {c.room || 'Chưa xếp phòng'}</span>
                          <span><Users size={12} /> {c.currentEnrolled}/{c.maxCapacity} học viên</span>
                        </div>
                      </div>
                      <span className="dash-today-cta">
                        <UserCheck size={13} />
                        <span>Danh sách</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </Panel>

            <Panel
              title="Lịch Placement Test được phân công"
              subtitle="Thí sinh do Giáo vụ giao bạn phỏng vấn & chấm điểm"
              icon={<ClipboardCheck size={15} />}
              action={{ label: 'Mở Khảo thí', onClick: () => navigate('/tests') }}
            >
              {upcomingTests.length === 0 && pendingScoreTests.length === 0 ? (
                <div className="dash-empty compact">
                  <ClipboardList size={24} />
                  <span>Hiện chưa có ca test đầu vào nào được giao cho bạn.</span>
                </div>
              ) : (
                <ul className="dash-task-list">
                  {[...pendingScoreTests, ...upcomingTests].slice(0, 5).map((t) => {
                    const needsScore = t.attendanceStatus === 'PRESENT' && t.overallScore === null;
                    return (
                      <li key={t.id}>
                        <button
                          type="button"
                          className="dash-task-item"
                          onClick={() =>
                            navigate(
                              t.leadFullName
                                ? `/tests?search=${encodeURIComponent(t.leadFullName)}`
                                : '/tests'
                            )
                          }
                        >
                          <span className={`dash-task-icon tone-${needsScore ? 'rose' : 'amber'}`}>
                            <ClipboardCheck size={14} />
                          </span>
                          <span className="dash-task-body">
                            <span className="dash-task-title">
                              {t.leadFullName}
                              <span className="dash-inline-chip">{t.testType}</span>
                            </span>
                            <span className="dash-task-meta">
                              {formatShortDate(t.testDate)} · {t.timeSlot}
                              {t.room ? ` · ${t.room}` : ''}
                            </span>
                          </span>
                          <span className={`dash-task-badge tone-${needsScore ? 'rose' : 'amber'}`}>
                            {needsScore ? 'Chấm điểm' : 'Sắp thi'}
                          </span>
                          <ArrowRight size={14} className="dash-task-arrow" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <Panel
            title="Các lớp bạn phụ trách"
            subtitle={`${activeTeacherClasses.length} lớp đang hoạt động`}
            icon={<School size={15} />}
            action={{ label: 'Xem tất cả', onClick: () => navigate('/classes') }}
          >
            {classes.length === 0 ? (
              <div className="dash-empty">
                <School size={28} />
                <span>Bạn chưa được phân công lớp nào. Liên hệ Giáo vụ nếu cần cập nhật.</span>
              </div>
            ) : (
              <div className="dash-teacher-classes-grid">
                {classes.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="dash-class-card clickable"
                    onClick={() => navigate(`/classes?classId=${c.id}&tab=ROSTER`)}
                  >
                    <div className="dash-class-head">
                      <span className="dash-class-code">{c.classCode}</span>
                      <span className={`dash-status status-${c.status.toLowerCase()}`}>
                        {CLASS_STATUS_LABELS[c.status] || c.status}
                      </span>
                    </div>
                    <div className="dash-class-name">{c.className}</div>
                    <div className="dash-class-meta">
                      <span><CalendarDays size={12} /> {SCHEDULE_LABELS[c.scheduleDays] || c.scheduleDays}</span>
                      <span><Clock size={12} /> {c.timeSlot || '—'}</span>
                      <span><MapPin size={12} /> {c.room || '—'}</span>
                    </div>
                    <ProgressRow
                      label="Sĩ số lớp"
                      value={c.currentEnrolled}
                      max={c.maxCapacity}
                      color="#4f46e5"
                      right={`${c.currentEnrolled}/${c.maxCapacity} HV`}
                    />
                  </button>
                ))}
              </div>
            )}
          </Panel>
        </div>
      </>
    );
  };

  /* ---------- Render chính ---------- */
  const todayLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const roleMeta = ROLE_CONFIG[role] || {
    label: user?.roleName || role,
    subtitle: '',
    theme: 'theme-admin',
  };

  return (
    <div className="dash-page">
      {/* HERO HEADER THEO TỪNG ROLE */}
      <section className={`dash-hero ${roleMeta.theme}`}>
        <div className="dash-hero-text">
          <div className="dash-hero-eyebrow">
            <span className="dash-role-chip">{user?.roleName || roleMeta.label}</span>
            <span className="dash-hero-date">{todayLabel}</span>
          </div>
          <h1 className="dash-hero-title">
            {getGreeting()}, {user?.fullName || user?.username}
          </h1>
          <p className="dash-hero-sub">{roleMeta.subtitle}</p>
        </div>

        <div className="dash-hero-actions">
          {quickActions.map((a) => (
            <button
              key={a.id}
              id={a.id}
              type="button"
              className={`dash-qa-btn ${a.primary ? 'primary' : ''}`}
              onClick={() => navigate(a.to)}
            >
              {a.icon}
              <span>{a.label}</span>
            </button>
          ))}
          <button
            type="button"
            id="dash-refresh"
            className="dash-qa-btn icon-only"
            onClick={handleRefreshAll}
            disabled={isLoading || isRefreshing}
            title="Làm mới số liệu"
          >
            <RefreshCw size={14} className={isLoading || isRefreshing ? 'animate-spin' : ''} />
          </button>
        </div>
      </section>

      {loadError && (
        <div className="dash-error">
          <AlertCircle size={16} />
          <span>{loadError}</span>
        </div>
      )}

      {/* HÀNG KPI CHÍNH */}
      <section className={`dash-kpi-grid cols-${kpis.length}`} aria-label="Chỉ số chính">
        {isLoading
          ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="dash-kpi dash-skeleton" />)
          : kpis.map((k) => <KpiCard key={k.id} {...k} />)}
      </section>

      {/* NỘI DUNG TỔNG QUAN CHUYÊN BIỆT THEO TỪNG VAI TRÒ */}
      {isLoading ? (
        <div className="dash-bento-2">
          <div className="dash-panel dash-skeleton tall" />
          <div className="dash-panel dash-skeleton tall" />
        </div>
      ) : isTeacher ? (
        renderTeacherBody()
      ) : isSales ? (
        renderSalesBody()
      ) : isAcademic ? (
        renderAcademicBody()
      ) : (
        renderAdminBody()
      )}
    </div>
  );
};

export default DashboardPage;
