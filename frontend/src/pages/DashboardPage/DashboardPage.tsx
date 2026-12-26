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
  CreditCard,
  Flame,
  GraduationCap,
  PhoneCall,
  Plus,
  RefreshCw,
  Search,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  School,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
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
  ClassOccupancy,
  RevenueData,
  SalesConsultant,
} from '../../types/analytics';
import type { LeadStatsResponse, LeadWithDetails, LeadPipelineStage } from '../../types/lead';
import type { PlacementTestWithDetails } from '../../types/placement-test';
import type {
  ClassItem,
  ClassEnrollmentItem,
  ScheduleDays,
  EnrollmentRequestSummary,
} from '../../types/academic';
import { QuickBookModal } from '../PlacementTestPage/QuickBookModal';
import { DashboardDrilldownModal } from './DashboardDrilldownModal';
import { examQueueFor, examQueues, type ExamQueue } from '../../utils/examQueue';
import { classesOn, teachingWeek } from '../../utils/teacherSchedule';
import { collectPages } from '../../utils/collectPages';
import { useDrilldown } from './useDrilldown';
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

const SCHEDULE_LABELS: Record<ScheduleDays, string> = {
  MON_WED_FRI: 'Thứ 2 - 4 - 6',
  TUE_THU_SAT: 'Thứ 3 - 5 - 7',
  WEEKEND: 'Thứ 7 - CN',
};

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

const ROLE_CONFIG: Record<string, { label: string; theme: string }> = {
  ADMIN: {
    label: 'Quản trị viên',
    theme: 'theme-admin',
  },
  SALES: {
    label: 'Tư vấn tuyển sinh',
    theme: 'theme-sales',
  },
  ACADEMIC: {
    label: 'Nhân viên Giáo vụ',
    theme: 'theme-academic',
  },
  TEACHER: {
    label: 'Giảng viên',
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

  const [isLoading, setIsLoading] = useState(true);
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
  const [enrollReqSummary, setEnrollReqSummary] = useState<EnrollmentRequestSummary | null>(null);

  // Interactive tabs cho từng role
  const [salesQueueTab, setSalesQueueTab] = useState<'ALL' | 'NEW' | 'CONTACTING'>('ALL');
  const [bookingLead, setBookingLead] = useState<LeadWithDetails | null>(null);
  const [queueSearch, setQueueSearch] = useState('');
  const [queuePage, setQueuePage] = useState(0);
  const [examSelection, setExamSelection] = useState<ExamQueue | null>(null);
  const [examSearch, setExamSearch] = useState('');
  const [examPage, setExamPage] = useState(0);

  const { drilldown, setDrilldown, closeDrilldown, drillRetryRef,
    openLeadsDrilldown, openReceiptsDrilldown, openClassRosterDrilldown } = useDrilldown();

  const toClassOccupancy = (c: ClassItem): ClassOccupancy => ({
    classId: c.id,
    classCode: c.classCode,
    className: c.className,
    timeSlot: c.timeSlot,
    courseName: c.courseName || '',
    room: c.room || '',
    maxCapacity: c.maxCapacity,
    currentEnrolled: c.currentEnrolled,
    occupancyRate:
      c.maxCapacity > 0 ? Math.round((c.currentEnrolled / c.maxCapacity) * 1000) / 10 : 0,
    status: c.status,
  });

  const todayISO = toLocalISODate(new Date());
  const [weekOffset, setWeekOffset] = useState(0);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [teacherQueue, setTeacherQueue] = useState<ExamQueue | null>(null);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (!user) return;
      if (forceRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setLoadError(null);

      const jobs: Promise<unknown>[] = [];
      const testFilter = isSales ? {
        assignedSalesId: user.id,
        startDate: toLocalISODate(new Date()),
        attendanceStatus: 'SCHEDULED' as const,
      } : {};
      jobs.push(collectPages(async (page) => {
        const result = await PlacementTestService.getTests(
          { page, limit: 100, sortBy: 'test_date', sortOrder: 'ASC', ...testFilter },
          { forceRefresh }
        );
        return { items: result.tests, totalPages: result.totalPages };
      }).then(setTests));
      if (isTeacher) {
        jobs.push(AcademicService.getClasses(undefined, { forceRefresh }).then(setClasses));
        jobs.push(AcademicService.getEnrollments(undefined, { forceRefresh }).then(setEnrollments));
      } else {
        if (isAdmin) jobs.push(AnalyticsService.getOverview({ forceRefresh }).then(setOverview));
        jobs.push(AnalyticsService.getClassOccupancy(undefined, { forceRefresh }).then(setCapacity));

        if (isAdmin) {
          jobs.push(LeadService.getStats().then(setLeadStats));
          jobs.push(AnalyticsService.getRevenue({ period: 'month' }, { forceRefresh }).then(setRevenueData));
          jobs.push(AnalyticsService.getLeaderboard({ limit: 5 }, { forceRefresh }).then(setLeaderboard));
          jobs.push(
            AcademicService.getEnrollmentRequests({ status: 'OPEN' })
              .then((r) => setEnrollReqSummary(r.summary))
          );
        } else if (isAcademic) {
          jobs.push(
            AcademicService.getEnrollmentRequests({ status: 'OPEN' })
              .then((r) => setEnrollReqSummary(r.summary))
          );
        } else if (isSales) {
          jobs.push(
            collectPages(async (page) => {
              const result = await LeadService.getLeads(
                { page, assignedSalesId: user.id, limit: 100, sortBy: 'updated_at', sortOrder: 'ASC' },
                { forceRefresh }
              );
              return { items: result.leads, totalPages: result.totalPages };
            }).then(setMyLeads)
          );
          jobs.push(AnalyticsService.getLeaderboard({ limit: 5 }, { forceRefresh }).then(setLeaderboard));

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
    () => isSales ? tests.filter(t => t.assignedSalesId === user?.id)
      : isTeacher ? tests.filter(t => t.examinerId === user?.id) : tests,
    [tests, isSales, isTeacher, user?.id]
  );

  const examLists = useMemo(() => {
    const groups: Record<ExamQueue, PlacementTestWithDetails[]> = {
      PENDING_SCORE: [], OVERDUE: [], UPCOMING: [],
    };
    for (const test of relevantTests) {
      const queue = examQueueFor(test, todayISO);
      if (queue) groups[queue].push(test);
    }
    return groups;
  }, [relevantTests, todayISO]);
  const { PENDING_SCORE: pendingScoreTests, OVERDUE: overdueTests, UPCOMING: upcomingTests } = examLists;

  const activeCapacityClasses = useMemo(
    () => (capacity?.classes || []).filter((c) => !INACTIVE_CLASS_STATUSES.includes(c.status)),
    [capacity]
  );

  const totalSeats = activeCapacityClasses.reduce((sum, c) => sum + c.maxCapacity, 0);
  const totalEnrolledSeats = activeCapacityClasses.reduce((sum, c) => sum + c.currentEnrolled, 0);
  const fillPct = totalSeats ? Number((100 * totalEnrolledSeats / totalSeats).toFixed(1)) : 0;

  const nearFullClasses = useMemo(
    () => activeCapacityClasses.filter((c) => c.occupancyRate >= NEAR_FULL_THRESHOLD),
    [activeCapacityClasses]
  );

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
    const q = queueSearch.trim().toLocaleLowerCase('vi');
    return followUpLeads.filter(lead =>
      (salesQueueTab === 'ALL' || lead.pipelineStage === salesQueueTab) &&
      (!q || [lead.fullName, lead.phoneNumber, lead.interest].some(text => text.toLocaleLowerCase('vi').includes(q)))
    );
  }, [followUpLeads, salesQueueTab, queueSearch]);

  // TEACHER metrics
  const activeTeacherClasses = useMemo(
    () => classes.filter((c) => !INACTIVE_CLASS_STATUSES.includes(c.status)),
    [classes]
  );

  const todayClasses = useMemo(
    () => classesOn(activeTeacherClasses, todayISO),
    [activeTeacherClasses, todayISO]
  );

  const activeStudents = useMemo(() => {
    const ids = new Set(activeTeacherClasses.map(cls => cls.id));
    return enrollments.filter(e => e.status === 'ENROLLED' && ids.has(e.classId));
  }, [activeTeacherClasses, enrollments]);

  /* ---------- KPI theo vai trò ---------- */
  const kpis: KpiCardProps[] = useMemo(() => {
    if (isTeacher) {
      const assignedPending = [...pendingScoreTests, ...overdueTests, ...upcomingTests];
      return [
        {
          id: 'kpi-teacher-classes',
          label: 'Lớp đang phụ trách',
          value: activeTeacherClasses.length,
          hint: `${classes.length} tổng số lớp được giao`,
          icon: <School size={17} />,
          tone: 'indigo',
          onClick: () =>
            setDrilldown({
              kind: 'CLASSES',
              title: 'Các lớp đang phụ trách',
              subtitle: `${activeTeacherClasses.length} lớp đang hoạt động`,
              items: activeTeacherClasses.map(toClassOccupancy),
              actionTo: '/classes',
              actionLabel: 'Mở trang Lớp học',
            }),
        },
        {
          id: 'kpi-teacher-students',
          label: 'Lượt học viên đang học',
          value: activeStudents.length,
          hint: 'Trong các lớp bạn phụ trách',
          icon: <Users size={17} />,
          tone: 'sky',
          onClick: () =>
            setDrilldown({
              kind: 'STUDENTS',
              title: 'Học viên đang theo học',
              subtitle: 'Toàn bộ học viên đang học trong các lớp bạn phụ trách',
              items: activeStudents,
              actionTo: '/students?scope=active',
              actionLabel: 'Mở trang Học viên',
            }),
        },
        {
          id: 'kpi-teacher-today',
          label: 'Ca dạy hôm nay',
          value: todayClasses.length,
          hint: todayClasses[0] ? `Sớm nhất: ${todayClasses[0].timeSlot}` : 'Hôm nay không có lịch dạy',
          icon: <CalendarClock size={17} />,
          tone: 'amber',
          onClick: () =>
            setDrilldown({
              kind: 'CLASSES',
              title: 'Ca dạy hôm nay',
              subtitle: new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }),
              items: todayClasses.map(toClassOccupancy),
              actionTo: '/classes',
              actionLabel: 'Mở trang Lớp học',
            }),
        },
        {
          id: 'kpi-teacher-tests',
          label: 'Lượt thi cần xử lý',
          value: assignedPending.length,
          hint: pendingScoreTests.length + ' chờ chấm · ' + overdueTests.length + ' quá hạn',
          icon: <ClipboardCheck size={17} />,
          tone: 'emerald',
          onClick: () =>
            setDrilldown({
              kind: 'TESTS',
              title: 'Lượt thi cần xử lý',
              subtitle: `${pendingScoreTests.length} chờ chấm · ${overdueTests.length} quá hạn · ${upcomingTests.length} sắp thi`,
              items: assignedPending,
              actionTo: '/tests?queue=ASSIGNED',
              actionLabel: 'Mở trang Khảo thí',
            }),
        },
      ];
    }

    if (isSales) {
      const total = myLeads.length;
      const active = total - myStageCounts.LOST - myStageCounts.ENROLLED;
      const rate = total > 0 ? ((myStageCounts.ENROLLED / total) * 100).toFixed(1) : '0.0';
      return [
        {
          id: 'kpi-sales-leads',
          label: 'Lead tôi phụ trách',
          value: total,
          hint: `${active} đang theo dõi`,
          icon: <Users size={17} />,
          tone: 'indigo',
          onClick: () =>
            setDrilldown({
              kind: 'LEADS',
              title: 'Lead tôi phụ trách',
              subtitle: `${total} khách hàng tiềm năng (${active} đang theo dõi)`,
              items: myLeads,
              actionTo: '/leads',
              actionLabel: 'Mở trang Leads',
            }),
        },
        {
          id: 'kpi-sales-followup',
          label: 'Cần chăm sóc ngay',
          value: followUpLeads.length,
          hint: `${myStageCounts.NEW} lead mới`,
          icon: <PhoneCall size={17} />,
          tone: 'rose',
          onClick: () =>
            setDrilldown({
              kind: 'LEADS',
              title: 'Lead cần chăm sóc ngay',
              subtitle: `${myStageCounts.NEW} lead mới • ${myStageCounts.CONTACTING} đang tư vấn`,
              items: followUpLeads,
              actionTo: '/leads',
              actionLabel: 'Mở trang Leads',
            }),
        },
        {
          id: 'kpi-sales-tests',
          label: 'Lịch thi sắp tới',
          value: upcomingTests.length,
          hint: myStageCounts.TEST_SCHEDULED + ' lead ở bước hẹn thi',
          icon: <ClipboardList size={17} />,
          tone: 'amber',
          onClick: () =>
            setDrilldown({
              kind: 'TESTS',
              title: 'Lịch thi đầu vào của khách hàng',
              subtitle: 'Các ca đã đặt từ hôm nay',
              items: upcomingTests,
              actionTo: '/tests',
              actionLabel: 'Mở trang Khảo thí',
            }),
        },
        {
          id: 'kpi-sales-enrolled',
          label: 'Đã chốt nhập học',
          value: myStageCounts.ENROLLED,
          hint: `Tỷ lệ chuyển đổi ${rate}%`,
          icon: <Target size={17} />,
          tone: 'emerald',
          onClick: () =>
            setDrilldown({
              kind: 'LEADS',
              title: 'Lead đã chốt nhập học',
              subtitle: `Tỷ lệ chuyển đổi cá nhân: ${rate}%`,
              items: myLeads.filter((l) => l.pipelineStage === 'ENROLLED'),
              actionTo: '/leads?stage=ENROLLED',
              actionLabel: 'Xem lead nhập học',
            }),
        },
      ];
    }

    if (isAcademic) {
      return [
        {
          id: 'kpi-academic-score',
          label: 'Bài chờ chấm',
          value: pendingScoreTests.length,
          hint: 'Thí sinh đã dự thi, cần nhập điểm',
          icon: <ClipboardCheck size={17} />,
          tone: 'rose',
          onClick: () =>
            setDrilldown({
              kind: 'TESTS',
              title: 'Bài test chờ chấm điểm',
              subtitle: 'Thí sinh đã dự thi nhưng chưa có điểm tổng',
              items: pendingScoreTests,
              actionTo: '/tests?queue=PENDING_SCORE',
              actionLabel: 'Chấm điểm',
            }),
        },
        {
          id: 'kpi-academic-overdue',
          label: 'Quá hạn điểm danh',
          value: overdueTests.length,
          hint: 'Đã qua ngày thi chưa chốt trạng thái',
          icon: <AlertCircle size={17} />,
          tone: 'amber',
          onClick: () =>
            setDrilldown({
              kind: 'TESTS',
              title: 'Ca test quá hạn điểm danh',
              subtitle: 'Cần cập nhật Có mặt / Vắng mặt',
              items: overdueTests,
              actionTo: '/tests?queue=OVERDUE',
              actionLabel: 'Điểm danh',
            }),
        },
        {
          id: 'kpi-academic-upcoming',
          label: 'Lượt thi sắp tới',
          value: upcomingTests.length,
          hint: upcomingTests[0]
            ? `Gần nhất: ${formatShortDate(upcomingTests[0].testDate)} · ${upcomingTests[0].timeSlot}`
            : 'Chưa có lịch thi mới',
          icon: <CalendarClock size={17} />,
          tone: 'indigo',
          onClick: () =>
            setDrilldown({
              kind: 'TESTS',
              title: 'Ca Placement Test sắp diễn ra',
              subtitle: `${upcomingTests.length} lịch thi đang chờ`,
              items: upcomingTests,
              actionTo: '/tests?queue=UPCOMING',
              actionLabel: 'Xem lịch thi',
            }),
        },
        {
          id: 'kpi-academic-occupancy',
          label: 'Tỷ lệ lấp đầy lớp',
          value: `${fillPct.toFixed(1)}%`,
          hint: `${activeCapacityClasses.length} lớp mở · ${nearFullClasses.length} lớp từ 80%`,
          icon: <School size={17} />,
          tone: 'emerald',
          onClick: () =>
            setDrilldown({
              kind: 'CLASSES',
              title: 'Tỷ lệ lấp đầy các lớp đang hoạt động',
              subtitle: `${activeCapacityClasses.length} lớp mở • ${nearFullClasses.length} lớp lấp đầy ≥ ${NEAR_FULL_THRESHOLD}%`,
              items: [...activeCapacityClasses].sort((a, b) => b.occupancyRate - a.occupancyRate),
              actionTo: '/classes',
              actionLabel: 'Mở trang Lớp học',
            }),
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
              onClick: () =>
                void openReceiptsDrilldown({
                  title: 'Tất cả biên lai thu học phí',
                  subtitle: `${overview?.totalTransactions ?? 0} giao dịch • Tổng thực thu ${formatVnd(overview?.totalRevenue)}`,
                  actionTo: '/reports?tab=revenue',
                  actionLabel: 'Mở Báo cáo doanh thu',
                }),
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
        onClick: () =>
          void openLeadsDrilldown({
            title: 'Toàn bộ Lead tuyển sinh',
            subtitle: `${overview?.totalLeads ?? 0} Lead trong hệ thống (+${overview?.newLeadsThisMonth ?? 0} mới tháng này)`,
            totalCountHint: overview?.totalLeads,
            actionTo: '/leads',
            actionLabel: 'Mở trang Leads',
          }),
      },
      {
        id: 'kpi-admin-conversion',
        label: 'Tỷ lệ chốt nhập học',
        value: `${Number(overview?.conversionRate ?? 0).toFixed(1)}%`,
        hint: `${overview?.totalEnrolled ?? 0} học viên đã ghi danh`,
        icon: <TrendingUp size={17} />,
        tone: 'violet',
        onClick: () =>
          void openLeadsDrilldown({
            title: 'Danh sách Lead đã nhập học',
            subtitle: `Tỷ lệ chốt toàn hệ thống: ${Number(overview?.conversionRate ?? 0).toFixed(1)}%`,
            pipelineStage: 'ENROLLED',
            totalCountHint: overview?.totalEnrolled,
            actionTo: '/leads',
            actionLabel: 'Mở trang Leads',
          }),
      },
      {
        id: 'kpi-admin-classes',
        label: 'Lớp đang hoạt động',
        value: activeCapacityClasses.length,
        hint: `Lấp đầy TB ${fillPct.toFixed(1)}%`,
        icon: <School size={17} />,
        tone: 'sky',
        onClick: () =>
          setDrilldown({
            kind: 'CLASSES',
            title: 'Danh sách lớp học đang hoạt động',
            subtitle: `Lấp đầy trung bình: ${fillPct.toFixed(1)}%`,
            items: [...activeCapacityClasses].sort((a, b) => b.occupancyRate - a.occupancyRate),
            actionTo: '/classes',
            actionLabel: 'Mở trang Lớp học',
          }),
      },
    ];
  }, [
    isTeacher,
    isSales,
    isAcademic,
    canViewRevenue,
    overview,
    fillPct,
    classes.length,
    activeTeacherClasses,
    activeStudents,
    todayClasses,
    myLeads,
    myStageCounts,
    followUpLeads,
    upcomingTests,
    pendingScoreTests,
    overdueTests,
    activeCapacityClasses,
    nearFullClasses,
    setDrilldown,
    openLeadsDrilldown,
    openReceiptsDrilldown,
  ]);

  /* ---------- Thao tác nhanh trên Header ---------- */
  const quickActions = [
    canCreateLead && {
      id: 'qa-add-lead',
      label: 'Thêm Lead',
      icon: <Plus size={14} />,
      to: '/leads?create=1',
      primary: isSales || isAdmin,
    },
    canOpenTests && !isAdmin && {
      id: 'qa-tests',
      label: 'Lịch thi',
      icon: <CalendarClock size={14} />,
      to: '/tests',
    },
    canCreateClass && {
      id: 'qa-classes',
      label: isAcademic ? 'Mở lớp mới' : 'Lớp học',
      icon: <School size={14} />,
      to: isAcademic ? '/classes?create=1' : '/classes',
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
      onClick: () => void;
    }> = [];

    const newLeadsCount = leadStats?.byStage?.NEW ?? 0;
    if (enrollReqSummary && enrollReqSummary.totalOpenCount > 0) {
      adminAlerts.push({
        key: 'a-enroll-req',
        icon: <GraduationCap size={15} />,
        tone: 'indigo',
        title: `${enrollReqSummary.totalOpenCount} học viên đang chờ Giáo vụ duyệt / xếp lớp`,
        meta: `${enrollReqSummary.pendingApprovalCount} chờ xác nhận lớp • ${enrollReqSummary.awaitingPlacementCount} chờ xếp lớp`,
        badge: 'Nhập học',
        onClick: () => navigate('/students?tab=REQUESTS'),
      });
    }
    if (newLeadsCount > 0) {
      adminAlerts.push({
        key: 'a-new',
        icon: <UserPlus size={15} />,
        tone: 'rose',
        title: `${newLeadsCount} lead mới chưa được liên hệ`,
        meta: 'Cần phân bổ tư vấn viên gọi sớm để tối ưu tỷ lệ chốt',
        badge: 'Ưu tiên',
        onClick: () =>
          void openLeadsDrilldown({
            title: 'Lead mới chưa được liên hệ',
            subtitle: `${newLeadsCount} khách hàng đang ở giai đoạn Lead mới`,
            pipelineStage: 'NEW',
            totalCountHint: newLeadsCount,
          }),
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
        onClick: () =>
          setDrilldown({
            kind: 'TESTS',
            title: 'Bài test đang chờ nhập điểm',
            subtitle: 'Thí sinh đã dự thi, cần hoàn tất điểm 4 kỹ năng',
            items: pendingScoreTests,
            actionTo: '/tests',
            actionLabel: 'Mở trang Khảo thí',
          }),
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
        onClick: () =>
          setDrilldown({
            kind: 'TESTS',
            title: 'Ca test quá hạn chưa điểm danh',
            subtitle: 'Giáo vụ cần cập nhật Có mặt / Vắng mặt',
            items: overdueTests,
            actionTo: '/tests',
            actionLabel: 'Mở trang Khảo thí',
          }),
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
        onClick: () =>
          setDrilldown({
            kind: 'CLASSES',
            title: `Lớp sắp đầy (≥ ${NEAR_FULL_THRESHOLD}%)`,
            subtitle: 'Cân nhắc mở thêm lớp mới cùng khóa học',
            items: [...nearFullClasses].sort((a, b) => b.occupancyRate - a.occupancyRate),
            actionTo: '/classes',
            actionLabel: 'Mở trang Lớp học',
          }),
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
        onClick: () =>
          setDrilldown({
            kind: 'TESTS',
            title: 'Ca Placement Test sắp diễn ra',
            subtitle: `${upcomingTests.length} ca thi đang chờ`,
            items: upcomingTests,
            actionTo: '/tests',
            actionLabel: 'Mở trang Khảo thí',
          }),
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
            action={{ label: 'Xem báo cáo', onClick: () => navigate('/reports?tab=revenue') }}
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
                    const heightPct = (p.revenue / maxRev) * 100;
                    return (
                      <button
                        key={p.period}
                        type="button"
                        className="dash-bar-col clickable"
                        onClick={() =>
                          void openReceiptsDrilldown({
                            title: `Biên lai doanh thu tháng ${formatPeriodLabel(p.period)}`,
                            subtitle: `${p.transactionCount} giao dịch • Tổng thực thu ${formatVnd(p.revenue)}`,
                            periodLabel: p.period,
                          })
                        }
                        title={`Xem ${p.transactionCount} biên lai kỳ ${p.period} (${formatVnd(p.revenue)})`}
                      >
                        <span className="dash-bar-val">{formatCompactVnd(p.revenue)}</span>
                        <div className="dash-bar-track">
                          <div
                            className="dash-bar-fill"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="dash-bar-label">{formatPeriodLabel(p.period)}</span>
                      </button>
                    );
                  })}
                </div>

                {revenueData?.byPaymentMethod && revenueData.byPaymentMethod.length > 0 && (
                  <div className="dash-payment-strip">
                    {revenueData.byPaymentMethod.map((pm) => (
                      <button
                        key={pm.paymentMethod}
                        type="button"
                        className="dash-payment-chip clickable"
                        onClick={() =>
                          void openReceiptsDrilldown({
                            title: `Biên lai: ${pm.methodName}`,
                            subtitle: `${pm.transactionCount} giao dịch (${pm.percentage.toFixed(1)}%) • ${formatVnd(pm.amount)}`,
                            paymentMethod: pm.paymentMethod,
                          })
                        }
                      >
                        <CreditCard size={13} />
                        <span className="dash-payment-name">{pm.methodName}</span>
                        <strong>{pm.percentage.toFixed(0)}%</strong>
                        <span className="dash-payment-amt">({formatCompactVnd(pm.amount)})</span>
                      </button>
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
                      onClick={item.onClick}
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
                      onClick={() =>
                        void openLeadsDrilldown({
                          title: `Phễu tuyển sinh: ${STAGE_META[s].label}`,
                          subtitle: `${count} Lead (${pct}% tổng phễu)`,
                          pipelineStage: s,
                          totalCountHint: count,
                        })
                      }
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
            action={{ label: 'Xem thêm', onClick: () => navigate('/reports?tab=leaderboard') }}
          >
            {leaderboard.length === 0 ? (
              <div className="dash-empty compact">
                <Trophy size={24} />
                <span>Chưa có dữ liệu xếp hạng tư vấn viên.</span>
              </div>
            ) : (
              <div className="dash-leaderboard-list">
                {leaderboard.slice(0, 4).map((rep, idx) => (
                  <button
                    key={rep.consultantId}
                    type="button"
                    className="dash-leader-row clickable"
                    onClick={() =>
                      void openLeadsDrilldown({
                        title: `Tư vấn viên: ${rep.consultantName}`,
                        subtitle: rep.consultantEmail || `Hạng #${idx + 1} toàn trung tâm`,
                        assignedSalesId: rep.consultantId,
                        consultant: rep,
                        totalCountHint: rep.totalLeadsAssigned,
                      })
                    }
                    title={`Xem danh sách Lead và hiệu suất của ${rep.consultantName}`}
                  >
                    <span className={`dash-rank-pill rank-${idx + 1}`}>#{idx + 1}</span>
                    <div className="dash-leader-info">
                      <div className="dash-leader-name">{rep.consultantName}</div>
                      <div className="dash-leader-sub">
                        {rep.leadsEnrolled} chốt · Tỷ lệ {Number(rep.conversionRate || 0).toFixed(0)}%
                      </div>
                    </div>
                    <div className="dash-leader-rev">{formatCompactVnd(rep.totalRevenueGenerated)}</div>
                  </button>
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
                    onClick={() => void openClassRosterDrilldown(c)}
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
      .filter((c) => c.status !== 'FULL' && c.maxCapacity > c.currentEnrolled)
      .sort((a, b) => b.maxCapacity - b.currentEnrolled - (a.maxCapacity - a.currentEnrolled));
    const pageSize = 6;
    const page = Math.min(queuePage, Math.max(0, Math.ceil(filteredSalesQueue.length / pageSize) - 1));
    const start = page * pageSize;
    const showStage = (stage: LeadPipelineStage) => setDrilldown({
      kind: 'LEADS', title: STAGE_META[stage].label,
      subtitle: myStageCounts[stage] + ' / ' + total + ' lead phụ trách',
      items: myLeads.filter(lead => lead.pipelineStage === stage),
      actionTo: '/leads?stage=' + stage, actionLabel: 'Mở trong bảng Lead',
    });
    const tabs = [
      { id: 'ALL', label: 'Tất cả', count: followUpLeads.length },
      { id: 'NEW', label: 'Mới', count: myStageCounts.NEW },
      { id: 'CONTACTING', label: 'Đang tư vấn', count: myStageCounts.CONTACTING },
    ] as const;

    return (
      <div className="sales-workspace">
        <section className="dash-panel">
          <div className="dash-funnel-strip-wrap">
            <div className="dash-funnel-strip-head">
              <h2 className="dash-panel-title">
                <TrendingUp size={15} /> Tiến độ tuyển sinh
              </h2>
              {myRank ? (
                <button type="button" className="dash-my-rank-chip"
                  onClick={() => setDrilldown({
                    kind: 'LEADS', title: 'Hiệu suất của tôi', consultant: myRank,
                    items: myLeads, actionTo: '/reports?tab=leaderboard', actionLabel: 'Xem bảng xếp hạng',
                  })}>
                  <Trophy size={14} /> Hạng #{myRank.rank} · {formatCompactVnd(myRank.totalRevenueGenerated)}
                  <ChevronRight size={13} />
                </button>
              ) : (
                <button type="button" className="dash-panel-link" onClick={() => navigate('/reports?tab=leaderboard')}>
                  <Trophy size={14} /> Xếp hạng tư vấn viên <ChevronRight size={13} />
                </button>
              )}
            </div>

            {/* Segmented visual bar */}
            <div className="dash-segmented-bar" aria-label="Phân bổ phễu Lead">
              {total > 0 ? (
                STAGE_ORDER.map((s) => {
                  const pct = (myStageCounts[s] / total) * 100;
                  if (pct <= 0) return null;
                  return (
                    <button
                      key={s}
                      type="button"
                      className="dash-segmented-slice clickable"
                      style={{ width: `${pct}%`, background: STAGE_META[s].color }}
                      title={`${STAGE_META[s].label}: ${myStageCounts[s]} lead (${pct.toFixed(0)}%) • bấm để xem`}
                      onClick={() => showStage(s)}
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
                  onClick={() => showStage(s)}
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
            title="Cần chăm sóc"
            className="sales-queue"
            icon={<PhoneCall size={15} />}
            action={{ label: 'Bảng Lead', onClick: () => navigate('/leads') }}
          >
            <div className="sales-queue-controls">
              <div className="dash-mini-tabs">
                {tabs.map(tab => (
                  <button type="button" key={tab.id} aria-pressed={salesQueueTab === tab.id}
                    className={salesQueueTab === tab.id ? 'active' : ''}
                    onClick={() => { setSalesQueueTab(tab.id); setQueuePage(0); }}>
                    {tab.label} ({tab.count})
                  </button>
                ))}
              </div>
              <label className="sales-queue-search">
                <Search size={14} />
                <input type="search" placeholder="Tên, SĐT, khóa học" aria-label="Tìm lead cần chăm sóc"
                  value={queueSearch} onChange={e => { setQueueSearch(e.target.value); setQueuePage(0); }} />
              </label>
            </div>
            {filteredSalesQueue.length === 0 ? (
              <div className="dash-empty compact">
                <CheckCircle2 size={22} />
                <span>{queueSearch ? 'Không tìm thấy lead phù hợp.' : 'Không có lead cần chăm sóc.'}</span>
              </div>
            ) : (
              <ul className="dash-task-list">
                {filteredSalesQueue.slice(start, start + pageSize).map(lead => {
                  const days = daysSince(lead.lastContactedAt);
                  const last = days === null ? 'Chưa liên hệ' : days === 0 ? 'Trong 24 giờ qua' : days + ' ngày trước';
                  const url = '/leads?leadId=' + lead.id;
                  return (
                    <li key={lead.id} className="sales-queue-row">
                      <button type="button" className="dash-task-item" onClick={() => navigate(url)}>
                        <span className={'sales-initial tone-' + (lead.pipelineStage === 'NEW' ? 'emerald' : 'sky')}>
                          {lead.fullName.trim().split(/\s+/).pop()?.[0]}
                        </span>
                        <span className="dash-task-body">
                          <span className="dash-task-title" title={lead.fullName}>{lead.fullName}</span>
                          <span className="dash-task-meta">{lead.phoneNumber} · {lead.interest}</span>
                        </span>
                        <span className="sales-contact">
                          <strong>{STAGE_META[lead.pipelineStage].short}</strong>
                          <span>{last}</span>
                        </span>
                      </button>
                      <button type="button" className="sales-shortcut" title="Ghi nhận tư vấn"
                        aria-label={'Ghi nhận tư vấn cho ' + lead.fullName}
                        onClick={() => navigate(url + '&tab=TIMELINE')}><MessageSquare size={15} /></button>
                      <button type="button" className="sales-shortcut" title="Đặt lịch thi"
                        aria-label={'Đặt lịch thi cho ' + lead.fullName}
                        onClick={() => setBookingLead(lead)}><CalendarClock size={15} /></button>
                    </li>
                  );
                })}
              </ul>
            )}
            {filteredSalesQueue.length > pageSize && (
              <div className="sales-queue-pages">
                <span aria-live="polite">{start + 1}–{Math.min(start + pageSize, filteredSalesQueue.length)} / {filteredSalesQueue.length} lead</span>
                <button type="button" aria-label="Trang trước" className="sales-shortcut" disabled={!page}
                  onClick={() => setQueuePage(page - 1)}><ChevronLeft size={15} /></button>
                <button type="button" aria-label="Trang sau" className="sales-shortcut"
                  disabled={start + pageSize >= filteredSalesQueue.length}
                  onClick={() => setQueuePage(page + 1)}><ChevronRight size={15} /></button>
              </div>
            )}
          </Panel>

          {/* Right Stack: Upcoming Tests + Open Classes to Pitch */}
          <div className="dash-side-col">
            <Panel
              title="Lịch thi sắp tới"
              icon={<CalendarClock size={15} />}
              action={{ label: 'Xem tất cả · ' + upcomingTests.length + ' ca', onClick: () => setDrilldown({
                kind: 'TESTS', title: 'Lịch thi sắp tới', items: upcomingTests,
                actionTo: '/tests', actionLabel: 'Mở lịch thi',
              }) }}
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
                        onClick={() => navigate('/leads?leadId=' + t.leadId + '&tab=TESTS')}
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
              title="Lớp còn chỗ"
              icon={<School size={15} />}
              action={{ label: 'Xem tất cả · ' + openClassesToPitch.length + ' lớp', onClick: () => setDrilldown({
                kind: 'CLASSES', title: 'Lớp còn chỗ', items: openClassesToPitch,
                actionTo: '/classes', actionLabel: 'Mở trang lớp học',
              }) }}
            >
              {openClassesToPitch.length === 0 ? (
                <div className="dash-empty compact">
                  <School size={24} />
                  <span>Hiện chưa có lớp học nào còn chỗ trống.</span>
                </div>
              ) : (
                <div className="dash-stack-sm">
                  {openClassesToPitch.slice(0, 4).map((c) => {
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
                        onClick={() => void openClassRosterDrilldown(c)}
                      />
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>
        </div>
      </div>
    );
  };

  // 3. ACADEMIC WORKSPACE
  const renderAcademicBody = () => {
    const queue = examSelection ?? (pendingScoreTests.length ? 'PENDING_SCORE' : overdueTests.length ? 'OVERDUE' : 'UPCOMING');
    const q = examSearch.trim().toLocaleLowerCase('vi');
    const exams = examLists[queue].filter(test => !q ||
      [test.leadFullName, test.leadPhoneNumber, test.room, test.testType, test.examinerName]
        .some(value => value?.toLocaleLowerCase('vi').includes(q)));
    const pageSize = 6;
    const page = Math.min(examPage, Math.max(0, Math.ceil(exams.length / pageSize) - 1));
    const start = page * pageSize;
    const action = { PENDING_SCORE: 'Chấm điểm', OVERDUE: 'Điểm danh', UPCOMING: 'Xem lịch' }[queue];
    const requests = [
      { key: 'OPEN', label: 'Hồ sơ chờ xử lý', value: enrollReqSummary?.totalOpenCount, icon: GraduationCap },
      { key: 'PENDING_APPROVAL', label: 'Chờ xác nhận lớp', value: enrollReqSummary?.pendingApprovalCount, icon: ClipboardCheck },
      { key: 'AWAITING_PLACEMENT', label: 'Chờ xếp lớp', value: enrollReqSummary?.awaitingPlacementCount, icon: School },
      { key: 'DEPOSIT', label: 'Tiền cọc chờ duyệt', value: enrollReqSummary && formatVnd(enrollReqSummary.totalPendingDeposit), icon: Wallet },
    ];
    const full = (c: ClassOccupancy) => c.status === 'FULL' || (c.maxCapacity > 0 && c.currentEnrolled >= c.maxCapacity);
    const groups = [
      { label: 'Dự kiến mở', items: activeCapacityClasses.filter(c => !full(c) && c.status === 'PLANNING'), tone: 'violet' },
      { label: 'Đang tuyển sinh', items: activeCapacityClasses.filter(c => !full(c) && c.status === 'OPEN'), tone: 'emerald' },
      { label: 'Đang học', items: activeCapacityClasses.filter(c => !full(c) && c.status === 'IN_PROGRESS'), tone: 'sky' },
      { label: 'Đã đầy', items: activeCapacityClasses.filter(full), tone: 'rose' },
    ];
    const almostFull = nearFullClasses.filter(c => !full(c)).sort((a, b) => b.occupancyRate - a.occupancyRate);
    const showClasses = (title: string, items: ClassOccupancy[]) => setDrilldown({
      kind: 'CLASSES', title, items, actionTo: '/classes', actionLabel: 'Quản lý lớp',
    });

    return (
      <div className="academic-workspace">
        <section className="academic-intake" aria-label="Đăng ký nhập học">
          {requests.map(({ key, label, value, icon: Icon }) => (
            <button type="button" key={key}
              onClick={() => navigate('/students?tab=REQUESTS&status=' + key)}>
              <Icon size={16} />
              <span>{label}</span>
              <strong>{value ?? '—'}</strong>
              <ChevronRight size={14} />
            </button>
          ))}
        </section>

        <div className="dash-bento-2">
          <Panel title="Khảo thí đầu vào" icon={<ClipboardCheck size={15} />}
            action={{ label: 'Xem danh sách', onClick: () => navigate('/tests?queue=' + queue) }}>
            <div className="dash-mini-tabs">
              {(Object.keys(examQueues) as ExamQueue[]).map(key => (
                <button type="button" key={key} aria-pressed={queue === key}
                  className={queue === key ? 'active' : ''}
                  onClick={() => { setExamSelection(key); setExamPage(0); setExamSearch(''); }}>
                  {examQueues[key]} ({examLists[key].length})
                </button>
              ))}
            </div>
            <label className="academic-search">
              <Search size={15} />
              <input type="search" aria-label="Tìm trong nhóm khảo thí"
                placeholder="Thí sinh, SĐT, phòng thi, giám khảo…" value={examSearch}
                onChange={e => { setExamSearch(e.target.value); setExamPage(0); }} />
            </label>
            {!exams.length ? (
              <div className="dash-empty compact">
                <CheckCircle2 size={22} />
                <span>{q ? 'Không tìm thấy lượt thi phù hợp.' : 'Không có lượt thi trong nhóm này.'}</span>
              </div>
            ) : (
              <ul className="dash-task-list">
                {exams.slice(start, start + pageSize).map(test => (
                  <li key={test.id}>
                    <button type="button" className="dash-task-item" onClick={() => navigate('/tests?testId=' + test.id)}>
                      <span className="dash-task-body">
                        <span className="dash-task-title">{test.leadFullName || 'Thí sinh #' + test.leadId}</span>
                        <span className="dash-task-meta">
                          {test.testType} · {formatShortDate(test.testDate)} · {test.timeSlot} · {test.room || 'Chưa xếp phòng'}
                        </span>
                      </span>
                      <span className={'dash-task-badge tone-' + (queue === 'OVERDUE' ? 'amber' : 'sky')}>{action}</span>
                      <ChevronRight size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {exams.length > pageSize && (
              <div className="academic-pages">
                <span aria-live="polite">{start + 1}–{Math.min(start + pageSize, exams.length)} / {exams.length} lượt thi</span>
                <button type="button" disabled={!page} aria-label="Trang trước" onClick={() => setExamPage(page - 1)}><ChevronLeft size={15} /></button>
                <button type="button" disabled={start + pageSize >= exams.length} aria-label="Trang sau" onClick={() => setExamPage(page + 1)}><ChevronRight size={15} /></button>
              </div>
            )}
          </Panel>
          <div className="dash-side-col">
            <Panel title="Tình hình lớp học" icon={<BookOpen size={15} />}
              subtitle={totalEnrolledSeats + ' / ' + totalSeats + ' chỗ đã xếp · ' + fillPct + '%'}
              action={{ label: 'Quản lý lớp', onClick: () => navigate('/classes') }}>
              <div className="dash-mini-stat-grid">
                {groups.map(({ label, items, tone }) => (
                  <button type="button" key={label} className={'dash-mini-stat tone-' + tone}
                    onClick={() => showClasses(label, items)}>
                    <span className="dash-mini-stat-label">{label}</span><strong>{items.length}</strong>
                  </button>
                ))}
              </div>
            </Panel>
            <Panel title="Lớp sắp đầy" subtitle="Đã xếp từ 80% và vẫn còn chỗ" icon={<School size={15} />}
              action={{ label: 'Tất cả (' + almostFull.length + ')', onClick: () => showClasses('Lớp sắp đầy', almostFull) }}>
              {almostFull.length ? (
                <div className="dash-stack-sm">
                  {almostFull.slice(0, 4).map(c => (
                    <ProgressRow key={c.classId} label={c.classCode} sub={c.room ? ' · ' + c.room : undefined}
                      value={c.currentEnrolled} max={c.maxCapacity} color="#d97706"
                      right={c.currentEnrolled + '/' + c.maxCapacity + ' · Còn ' + (c.maxCapacity - c.currentEnrolled)}
                      onClick={() => void openClassRosterDrilldown(c)} />
                  ))}
                </div>
              ) : <div className="dash-empty compact">Chưa có lớp sắp đầy.</div>}
            </Panel>
          </div>
        </div>
      </div>
    );
  };

  // 4. TEACHER WORKSPACE
  const renderTeacherBody = () => {
    const week = teachingWeek(todayISO, weekOffset, activeTeacherClasses, relevantTests);
    const sessions = week.flatMap(day => day.sessions);
    const lessons = sessions.filter(session => session.kind === 'class').length;
    const queue = teacherQueue ?? (pendingScoreTests.length ? 'PENDING_SCORE' : overdueTests.length ? 'OVERDUE' : 'UPCOMING');
    const q = teacherSearch.trim().toLocaleLowerCase('vi');
    const matching = activeTeacherClasses.filter(cls =>
      !q || [cls.classCode, cls.className, cls.courseName, cls.room]
        .some(text => text?.toLocaleLowerCase('vi').includes(q)));
    const openRoster = (cls: ClassItem) => void openClassRosterDrilldown(toClassOccupancy(cls));
    const openTest = (test: PlacementTestWithDetails) => navigate('/tests?testId=' + test.id);

    return (
      <div className="teacher-workspace">
        <Panel title="Lịch giảng dạy và khảo thí" icon={<CalendarDays size={15} />}
          subtitle={lessons + ' ca dạy · ' + (sessions.length - lessons) + ' lượt thi'}
          headerExtra={
            <div className="teacher-week-nav">
              <strong aria-live="polite">{formatShortDate(week[0].day)} – {formatShortDate(week[6].day)}</strong>
              <button type="button" aria-label="Tuần trước" onClick={() => setWeekOffset(n => n - 1)}><ChevronLeft size={15} /></button>
              <button type="button" disabled={!weekOffset} onClick={() => setWeekOffset(0)}>Tuần này</button>
              <button type="button" aria-label="Tuần sau" onClick={() => setWeekOffset(n => n + 1)}><ChevronRight size={15} /></button>
            </div>
          }>
          <div className="dash-week-grid">
            {week.map(({ day, label, sessions: slots }) => (
              <section key={day} className={'dash-week-col' + (todayISO === day ? ' is-today' : '')}
                aria-label={label + ' ' + formatShortDate(day)}>
                <div className="dash-week-col-head">
                  <span className="dash-week-day">{todayISO === day ? 'Hôm nay' : label}</span>
                  <span>{formatShortDate(day).slice(0, 5)}</span>
                </div>
                <div className="dash-week-col-body">
                  {!slots.length && <span className="dash-week-free">Trống</span>}
                  {slots.map(slot => {
                    const name = slot.kind === 'class' ? slot.item.classCode : slot.item.leadFullName;
                    const detail = slot.kind === 'class' ? slot.item.className : 'Thi ' + slot.item.testType;
                    return (
                      <button type="button" key={slot.kind + slot.item.id} className={'dash-week-slot ' + slot.kind}
                        title={detail + ' · ' + name + ' · ' + (slot.item.room || 'Chưa xếp phòng')}
                        onClick={() => slot.kind === 'class' ? openRoster(slot.item) : openTest(slot.item)}>
                        <span className="dash-week-slot-time">{slot.item.timeSlot || 'Chưa xếp ca'}</span>
                        <span className="dash-week-slot-code">{slot.kind === 'exam' ? 'Thi · ' : ''}{name}</span>
                        <span className="dash-week-slot-room">{slot.item.room || 'Chưa xếp phòng'}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </Panel>

        <div className="dash-bento-teacher">
          <Panel title="Thi đầu vào" icon={<ClipboardCheck size={15} />}
            action={{ label: 'Mở danh sách', onClick: () => navigate('/tests?queue=' + queue) }}>
            <div className="dash-mini-tabs">
              {(Object.keys(examQueues) as ExamQueue[]).map(key => (
                <button type="button" key={key} className={queue === key ? 'active' : ''}
                  aria-pressed={queue === key} onClick={() => setTeacherQueue(key)}>
                  {key === 'OVERDUE' ? 'Quá hạn' : examQueues[key]} ({examLists[key].length})
                </button>
              ))}
            </div>
            {examLists[queue].length === 0 ? (
              <div className="dash-empty compact"><CheckCircle2 size={20} />Không có lượt thi trong nhóm này.</div>
            ) : (
              <ul key={queue} className="dash-task-list">
                {examLists[queue].map(test => (
                  <li key={test.id}>
                    <button type="button" className="dash-task-item" onClick={() => openTest(test)}>
                      <span className="dash-task-body">
                        <span className="dash-task-title">{test.leadFullName} · {test.testType}</span>
                        <span className="dash-task-meta">{formatShortDate(test.testDate)} · {test.timeSlot} · {test.room || 'Chưa xếp phòng'}</span>
                      </span>
                      <span className={'dash-task-badge tone-' + (queue === 'OVERDUE' ? 'amber' : 'violet')}>
                        {queue === 'PENDING_SCORE' ? 'Chấm điểm' : queue === 'OVERDUE' ? 'Điểm danh' : 'Xem lịch'}
                      </span>
                      <ChevronRight size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title={'Lớp phụ trách (' + matching.length + ')'} icon={<School size={15} />}
            action={{ label: 'Tất cả lớp', onClick: () => navigate('/classes') }}>
            <label className="teacher-search">
              <Search size={14} />
              <input type="search" aria-label="Tìm lớp phụ trách" placeholder="Mã lớp, tên lớp, khóa học, phòng…"
                value={teacherSearch} onChange={e => setTeacherSearch(e.target.value)} />
            </label>
            {matching.length === 0 ? (
              <div className="dash-empty compact">{q ? 'Không tìm thấy lớp phù hợp.' : 'Chưa có lớp đang hoạt động.'}</div>
            ) : (
              <ul className="dash-task-list">
                {matching.map(cls => (
                  <li key={cls.id}>
                    <button type="button" className="dash-task-item" onClick={() => openRoster(cls)}>
                      <span className="dash-task-body">
                        <span className="dash-task-title" title={cls.className}>{cls.classCode} · {cls.className}</span>
                        <span className="dash-task-meta">{SCHEDULE_LABELS[cls.scheduleDays]} · {cls.timeSlot} · {cls.room || 'Chưa xếp phòng'}</span>
                      </span>
                      <span className="teacher-size">
                        <strong>{cls.currentEnrolled}/{cls.maxCapacity} HV</strong>
                        <span>{CLASS_STATUS_LABELS[cls.status]}</span>
                      </span>
                      <ChevronRight size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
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

      {isSales && bookingLead && (
        <QuickBookModal
          isOpen
          lockLead
          preselectedLead={{
            id: bookingLead.id,
            fullName: bookingLead.fullName,
            phoneNumber: bookingLead.phoneNumber,
            email: bookingLead.email,
            targetSubject: bookingLead.interest,
            status: bookingLead.pipelineStage,
          }}
          initialTestType={bookingLead.interest === 'COMMUNICATION' ? 'GENERAL' : bookingLead.interest}
          onClose={() => setBookingLead(null)}
          onSuccess={() => {
            setBookingLead(null);
            handleRefreshAll();
          }}
        />
      )}

      <DashboardDrilldownModal
        state={drilldown}
        onClose={closeDrilldown}
        onNavigate={(to) => navigate(to)}
        onRetry={() => drillRetryRef.current?.()}
      />
    </div>
  );
};

export default DashboardPage;
