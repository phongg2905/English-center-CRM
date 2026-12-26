import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  RefreshCw,
  Search,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';
import { collectPages } from '../../utils/collectPages';
import { examQueueFor, examQueues, type ExamQueue } from '../../utils/examQueue';
import { PlacementTestService } from '../../services/placement-test.service';
import type {
  PlacementTestWithDetails,
  ShiftSlotAvailability,
} from '../../types/placement-test';
import { PlacementTestCalendar } from './PlacementTestCalendar';
import { CandidateRosterTable } from './CandidateRosterTable';
import { ShiftCapacityAlert } from './ShiftCapacityAlert';
import { QuickBookModal } from './QuickBookModal';
import { ShiftRosterModal } from './ShiftRosterModal';
import { formatLocalDate, getMondayOfWeek } from '../../utils/date';
import { TableSkeleton, CalendarSkeleton } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { hasRequiredRole, ACTION_PERMISSIONS } from '../../config/rbac.config';
import './PlacementTestPage.css';

export const PlacementTestPage: React.FC = () => {
  const { user } = useAuth();
  const isTeacher = String(user?.role || '').toUpperCase() === 'TEACHER';
  const canBookTest = hasRequiredRole(user?.role, ACTION_PERMISSIONS.TEST_BOOK);
  const [searchParams, setSearchParams] = useSearchParams();
  const isAcademic = user?.role?.toUpperCase() === 'ACADEMIC';
  const testId = Number(searchParams.get('testId')) || null;
  const queue = (Object.keys(examQueues) as ExamQueue[]).find(key => key === searchParams.get('queue'));
  const assigned = isTeacher && searchParams.get('queue') === 'ASSIGNED';
  const focused = Boolean(testId || queue || assigned);
  const clearFocus = () => {
    if (!focused) return;
    const next = new URLSearchParams(searchParams);
    next.delete('queue');
    next.delete('testId');
    setSearchParams(next, { replace: true });
  };
  const latestLoad = React.useRef(0);
  const [loadError, setLoadError] = useState('');
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => getMondayOfWeek(new Date()));
  const [tests, setTests] = useState<PlacementTestWithDetails[]>([]);
  const [availabilitySlots, setAvailabilitySlots] = useState<ShiftSlotAvailability[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Filters
  const [selectedRoom, setSelectedRoom] = useState<string>('ALL');
  const [selectedTestType, setSelectedTestType] = useState<string>('ALL');
  const [selectedAttendance, setSelectedAttendance] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [quickDateFilter, setQuickDateFilter] = useState<'today' | 'tomorrow' | 'week' | 'all'>(
    isTeacher || focused ? 'all' : 'week'
  );

  // Selected shift for drill-down into Candidate Roster
  const [selectedShift, setSelectedShift] = useState<{
    date: string;
    timeSlot: string;
    room?: string;
  } | null>(null);

  // View Mode: 'calendar' (Calendar + Roster) vs 'table' (Pure Roster)
  const [viewMode, setViewMode] = useState<'calendar' | 'table'>(isTeacher || focused ? 'table' : 'calendar');

  // Quick Booking Modal State
  const [isBookingOpen, setIsBookingOpen] = useState<boolean>(false);
  const [bookingPreselect, setBookingPreselect] = useState<{
    date?: string;
    timeSlot?: string;
    room?: string;
    leadId?: number;
    lockShift?: boolean;
  }>({});

  // Auto-open QuickBookModal when navigated from LeadsPage with ?bookLeadId=123 or apply ?search=...
  useEffect(() => {
    const bookLeadIdParam = searchParams.get('bookLeadId');
    const searchParam = searchParams.get('search');
    let mutated = false;
    const nextParams = new URLSearchParams(searchParams);

    if (bookLeadIdParam && canBookTest) {
      const parsedId = Number(bookLeadIdParam);
      if (!Number.isNaN(parsedId) && parsedId > 0) {
        setBookingPreselect({ leadId: parsedId });
        setIsBookingOpen(true);
      }
      nextParams.delete('bookLeadId');
      mutated = true;
    }

    if (searchParam !== null && searchParam.trim()) {
      setSearchQuery(searchParam.trim());
      setQuickDateFilter('all');
      setViewMode('table');
      nextParams.delete('search');
      mutated = true;
    }

    if (mutated) {
      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, setSearchParams, canBookTest]);

  // Calendar capacity is independent of attendance and candidate filters.
  const loadData = useCallback(async (silent = false) => {
    const id = ++latestLoad.current;
    if (!silent) setIsLoading(true);
    setLoadError('');
    const weekEnd = new Date(currentWeekStart);
    weekEnd.setDate(weekEnd.getDate() + 14);
    const [roster, availability] = await Promise.allSettled([
      collectPages(async page => {
        const result = await PlacementTestService.getTests(
          { page, limit: 100, sortBy: 'test_date', sortOrder: 'ASC' },
          { forceRefresh: silent }
        );
        return { items: result.tests, totalPages: result.totalPages };
      }, () => id === latestLoad.current),
      isTeacher ? Promise.resolve([]) : PlacementTestService.getAvailability(formatLocalDate(currentWeekStart), formatLocalDate(weekEnd),
        undefined, { forceRefresh: silent }),
    ]);
    if (id !== latestLoad.current) return;
    if (roster.status === 'fulfilled') {
      setTests(isTeacher ? roster.value.filter(t => t.examinerId === user?.id) : roster.value);
    }
    else setLoadError('Chưa tải được danh sách thí sinh. Vui lòng làm mới.');
    setAvailabilitySlots(availability.status === 'fulfilled' ? availability.value : []);
    if (availability.status === 'rejected' && roster.status === 'fulfilled') {
      setLoadError('Chưa tải được sức chứa phòng thi. Vui lòng làm mới.');
    }
    setIsLoading(false);
  }, [currentWeekStart, isTeacher, user?.id]);

  useEffect(() => {
    loadData();
    return () => { latestLoad.current++; };
  }, [loadData]);

  // Calendar Navigation
  const handlePrevWeek = () => {
    setCurrentWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() - 7);
      return next;
    });
  };

  const handleNextWeek = () => {
    setCurrentWeekStart((prev) => {
      const next = new Date(prev);
      next.setDate(next.getDate() + 7);
      return next;
    });
  };

  const handleToday = () => {
    setCurrentWeekStart(getMondayOfWeek(new Date()));
  };

  const handleOpenBookingModal = (
    date?: string,
    timeSlot?: string,
    room?: string,
    lockShift?: boolean,
    leadId?: number
  ) => {
    setBookingPreselect({ date, timeSlot, room, lockShift, leadId });
    setIsBookingOpen(true);
  };

  // Filtered candidate list based on active filters, searchQuery, and selectedShift
  const q = searchQuery.trim().toLowerCase();
  const today = formatLocalDate(new Date());
  const chooseTeacherQueue = (key: ExamQueue | '') => {
    setSearchParams(key ? { queue: key } : {}, { replace: true });
    setSelectedAttendance('ALL');
    setSelectedTestType('ALL');
    setSelectedRoom('ALL');
    setSearchQuery('');
    setQuickDateFilter('all');
    setViewMode('table');
  };
  const rooms = [...new Set(tests.map(test => test.room).filter((room): room is string => !!room))].sort();
  const calendarTests = tests.filter(test => test.attendanceStatus !== 'CANCELLED');
  const calendarEnd = new Date(currentWeekStart);
  calendarEnd.setDate(calendarEnd.getDate() + 6);
  const weekStart = formatLocalDate(currentWeekStart);
  const weekEnd = formatLocalDate(calendarEnd);
  const weekSlots = availabilitySlots.filter(slot => slot.testDate >= weekStart && slot.testDate <= weekEnd);
  const filteredCandidates = tests.filter((t) => {
    if (testId && t.id !== testId) return false;
    if (assigned && !examQueueFor(t, today)) return false;
    if (queue && examQueueFor(t, today) !== queue) return false;
    if (selectedTestType !== 'ALL' && t.testType !== selectedTestType) return false;
    if (selectedAttendance !== 'ALL' && t.attendanceStatus !== selectedAttendance) return false;
    if (selectedRoom !== 'ALL' && t.room !== selectedRoom) return false;
    const itemDate = (t.testDate || '').split('T')[0];

    // Search query filter (matches candidate name, phone, email, room, consultant, suggested course)
    if (q) {
      const matchName = (t.leadFullName || '').toLowerCase().includes(q);
      const matchPhone = (t.leadPhoneNumber || '').toLowerCase().includes(q);
      const matchEmail = (t.leadEmail || '').toLowerCase().includes(q);
      const matchRoom = (t.room || '').toLowerCase().includes(q);
      const matchSales = (t.assignedSalesName || '').toLowerCase().includes(q);
      const matchExaminer = (t.examinerName || '').toLowerCase().includes(q);
      const matchCourse = (t.suggestedCourseName || '').toLowerCase().includes(q);
      if (!matchName && !matchPhone && !matchEmail && !matchRoom && !matchSales && !matchExaminer && !matchCourse) {
        return false;
      }
    }

    // 1. If user clicked on a specific shift in the Calendar, filter to that shift:
    if (selectedShift) {
      if (itemDate !== selectedShift.date) return false;
      if (t.timeSlot !== selectedShift.timeSlot) return false;
      if (selectedShift.room && (t.room || 'Phòng Lab 201') !== selectedShift.room) return false;
      return true;
    }

    if (!q || focused) {
      if (quickDateFilter === 'today') {
        const todayStr = formatLocalDate(new Date());
        if (itemDate !== todayStr) return false;
      } else if (quickDateFilter === 'tomorrow') {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = formatLocalDate(tomorrow);
        if (itemDate !== tomorrowStr) return false;
      } else if (quickDateFilter === 'week') {
        if (itemDate < weekStart || itemDate > weekEnd) return false;
      }
    }

    return true;
  });

  return (
    <div className={'placement-test-page' + (isAcademic || isTeacher ? ' academic-tests' : '') + (isTeacher ? ' teacher-tests' : '')}>
      {loadError && <div role="alert" className="pt-load-error">{loadError}</div>}
      {isTeacher && (
        <section className="teacher-exam-filters" aria-label="Lượt thi được phân công">
          {(['', 'PENDING_SCORE', 'OVERDUE', 'UPCOMING'] as const).map(key => (
            <button key={key} type="button"
              aria-pressed={viewMode === 'table' && !testId && !assigned && (queue ?? '') === key}
              onClick={() => chooseTeacherQueue(key)}>
              {key ? examQueues[key] : 'Tất cả lượt thi'}
              <strong>{isLoading ? '…' : key ? tests.filter(test => examQueueFor(test, today) === key).length : tests.length}</strong>
            </button>
          ))}
        </section>
      )}

      {/* Capacity Alert (displays when shifts are full) */}
      {!isTeacher && viewMode === 'calendar' && !isLoading && (
        <ShiftCapacityAlert slots={weekSlots} onSelect={setSelectedShift} />
      )}

      {/* Unified Action & Filter Toolbar (Dual-Wing) */}
      <div className="pt-filter-card">
        {/* Top Row: Date Pills (Left) + View Toggle & Action Buttons (Right) */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          {/* Left Wing: Quick Date Pills */}
          {focused ? (
            <button type="button" className="pt-focus" onClick={clearFocus} title="Bỏ lọc, xem tất cả lượt thi">
              {testId ? 'Lượt thi #' + testId : assigned ? 'Cần xử lý' : queue && examQueues[queue]} <X size={14} />
            </button>
          ) : (
          <div className="pt-date-pills">
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', alignSelf: 'center', marginRight: '6px' }}>
              Thời gian:
            </span>
            <button
              type="button"
              className={`pt-date-pill ${quickDateFilter === 'week' ? 'active' : ''}`}
              onClick={() => {
                handleToday();
                setSearchQuery('');
                setQuickDateFilter('week');
                setSelectedShift(null);
              }}
            >
              Tuần này
            </button>
            <button
              type="button"
              className={`pt-date-pill ${quickDateFilter === 'today' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('table');
                setSearchQuery('');
                setQuickDateFilter('today');
                setSelectedShift(null);
              }}
            >
              Hôm nay
            </button>
            <button
              type="button"
              className={`pt-date-pill ${quickDateFilter === 'tomorrow' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('table');
                setSearchQuery('');
                setQuickDateFilter('tomorrow');
                setSelectedShift(null);
              }}
            >
              Ngày mai
            </button>
            <button
              type="button"
              className={`pt-date-pill ${quickDateFilter === 'all' ? 'active' : ''}`}
              onClick={() => {
                setViewMode('table');
                setSearchQuery('');
                setQuickDateFilter('all');
                setSelectedShift(null);
              }}
            >
              Tất cả
            </button>
          </div>

          )}
          {/* Right Wing: View Toggle & Action Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <div className="pt-view-toggle">
              <button
                type="button"
                className={`pt-view-toggle-btn ${viewMode === 'calendar' ? 'active' : ''}`}
                onClick={() => {
                  clearFocus();
                  setSelectedRoom('ALL');
                  setSelectedAttendance('ALL');
                  setSelectedTestType('ALL');
                  setSearchQuery('');
                  setQuickDateFilter('week');
                  setViewMode('calendar');
                }}
              >
                <LayoutGrid size={15} />
                Lịch tuần
              </button>
              <button
                type="button"
                className={`pt-view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                onClick={() => setViewMode('table')}
              >
                <List size={15} />
                Thí sinh ({filteredCandidates.length})
              </button>
            </div>

            <button
              type="button"
              className="pt-btn-touch"
              style={{ background: '#fff', border: 'var(--glass-border-subtle)', color: 'var(--text-body)', height: '36px', padding: '0 14px' }}
              onClick={() => { PlacementTestService.invalidateCache(); loadData(true); }}
              title="Làm mới dữ liệu"
            >
              <RefreshCw size={14} className={isLoading ? 'spin-icon' : ''} />
              Làm mới
            </button>

            {canBookTest && (
              <button
                type="button"
                className="pt-btn-touch pt-btn-present active"
                style={{ height: '36px', padding: '0 16px', fontSize: '13px', background: 'var(--brand-gradient)' }}
                onClick={() => handleOpenBookingModal()}
              >
                <Plus size={15} />
                Đặt lịch thi
              </button>
            )}
          </div>
        </div>

        {/* Detailed Dropdown Filters */}
        <div className="pt-filter-row">
          {/* Room / Campus Filter */}
          <div className="pt-filter-group">
            <span className="pt-filter-label">Phòng</span>
            <select
              className="pt-select"
              value={selectedRoom}
              onChange={(e) => { setSelectedRoom(e.target.value); setViewMode('table'); }}
            >
              <option value="ALL">Tất cả phòng</option>
              {rooms.map(room => <option key={room} value={room}>{room}</option>)}
            </select>
          </div>

          {/* Test Type Filter */}
          <div className="pt-filter-group">
            <span className="pt-filter-label">Bài thi</span>
            <select
              className="pt-select"
              value={selectedTestType}
              onChange={(e) => { setSelectedTestType(e.target.value); setViewMode('table'); }}
            >
              <option value="ALL">Tất cả bài thi</option>
              <option value="IELTS">IELTS Placement Test</option>
              <option value="TOEIC">TOEIC Placement Test</option>
              <option value="GENERAL">Cambridge / Giao Tiếp (GENERAL)</option>
            </select>
          </div>

          {/* Attendance Status Filter */}
          <div className="pt-filter-group">
            <span className="pt-filter-label">Điểm danh</span>
            <select
              className="pt-select"
              value={selectedAttendance}
              onChange={(e) => { setSelectedAttendance(e.target.value); setViewMode('table'); }}
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="SCHEDULED">Đã lên lịch</option>
              <option value="PRESENT">Có mặt</option>
              <option value="ABSENT">Vắng mặt</option>
              <option value="CANCELLED">Đã hủy</option>
            </select>
          </div>

          {/* Search Bar */}
          <div className="pt-search-wrapper" style={{ position: 'relative' }}>
            <Search size={15} className="pt-search-icon" />
            <input
              type="text"
              className="pt-search-input"
              placeholder="Tìm thí sinh theo tên, SĐT, Email, phòng..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim()) setQuickDateFilter('all');
                if (e.target.value.trim() && viewMode === 'calendar') {
                  setViewMode('table');
                }
              }}
              style={{ paddingRight: searchQuery ? '28px' : undefined }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                title="Xóa tìm kiếm"
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area: Calendar Mode */}
      {viewMode === 'calendar' && (
        isLoading ? (
          <CalendarSkeleton />
        ) : (
          <PlacementTestCalendar
            currentWeekStart={currentWeekStart}
            onPrevWeek={handlePrevWeek}
            onNextWeek={handleNextWeek}
            onToday={handleToday}
            availabilitySlots={weekSlots}
            tests={calendarTests}
            selectedShift={selectedShift}
            onSelectShift={setSelectedShift}
            onQuickBookSlot={canBookTest ? (date, slot, room) => handleOpenBookingModal(date, slot, room) : undefined}
          />
        )
      )}

      {/* Main Content Area: Table Mode */}
      {viewMode === 'table' && (
        isLoading ? (
          <TableSkeleton rows={5} />
        ) : (
          <CandidateRosterTable
            tests={filteredCandidates}
            onAttendanceChanged={() => loadData(true)}
            selectedShiftInfo={selectedShift}
            onClearShiftFilter={() => setSelectedShift(null)}
            onAddCandidateToShift={canBookTest ? shift => handleOpenBookingModal(shift.date, shift.timeSlot, shift.room, true) : undefined}
          />
        )
      )}

      {/* Shift Roster Modal Window (Bật lên khi bấm vào ca thi trên lịch) */}
      <ShiftRosterModal
        isOpen={Boolean(selectedShift)}
        onClose={() => setSelectedShift(null)}
        shiftInfo={selectedShift}
        maxCapacity={weekSlots.find(slot => slot.testDate === selectedShift?.date &&
          slot.timeSlot === selectedShift.timeSlot && slot.room === selectedShift.room)?.maxCapacity}
        tests={calendarTests}
        onAttendanceChanged={() => loadData(true)}
        onAddCandidateToShift={(shift) => handleOpenBookingModal(shift.date, shift.timeSlot, shift.room, true)}
      />

      {/* Quick Booking Modal */}
      <QuickBookModal
        isOpen={isBookingOpen}
        onClose={() => setIsBookingOpen(false)}
        onSuccess={() => {
          loadData(true);
        }}
        initialDate={bookingPreselect.date}
        initialTimeSlot={bookingPreselect.timeSlot}
        initialRoom={bookingPreselect.room}
        initialLeadId={bookingPreselect.leadId}
        lockShift={bookingPreselect.lockShift}
        availabilitySlots={availabilitySlots}
      />
    </div>
  );
};

export default PlacementTestPage;
