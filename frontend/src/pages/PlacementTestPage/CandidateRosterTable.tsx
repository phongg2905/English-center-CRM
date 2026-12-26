import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { PaginationBar } from '../../components/ui';
import {
  Check,
  X,
  Clock,
  AlertCircle,
  Phone,
  Mail,
  RotateCcw,
  Trash2,
  UserPlus,
  Award,
  GraduationCap,
  UserCheck,
} from 'lucide-react';
import { PlacementTestService } from '../../services/placement-test.service';
import { ScoringModal } from './ScoringModal';
import { AssignExaminerModal } from './AssignExaminerModal';
import { useAuth } from '../../hooks/useAuth';
import { hasRequiredRole, ACTION_PERMISSIONS } from '../../config/rbac.config';
import type { PlacementTestWithDetails, AttendanceStatus } from '../../types/placement-test';

interface CandidateRosterTableProps {
  tests: PlacementTestWithDetails[];
  onAttendanceChanged: () => void;
  selectedShiftInfo?: {
    date: string;
    timeSlot: string;
    room?: string;
  } | null;
  onClearShiftFilter?: () => void;
  onAddCandidateToShift?: (shift: { date: string; timeSlot: string; room?: string }) => void;
}

export const CandidateRosterTable: React.FC<CandidateRosterTableProps> = ({
  tests,
  onAttendanceChanged,
  selectedShiftInfo,
  onClearShiftFilter,
  onAddCandidateToShift,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isTeacher = user?.role?.toUpperCase() === 'TEACHER';
  const canScore = hasRequiredRole(user?.role, ACTION_PERMISSIONS.TEST_SCORE);
  const canAssignExaminer = hasRequiredRole(user?.role, ACTION_PERMISSIONS.TEST_ASSIGN_EXAMINER);
  const canDeleteCandidate = hasRequiredRole(user?.role, ACTION_PERMISSIONS.TEST_DELETE_CANDIDATE);
  const canCancelShift = hasRequiredRole(user?.role, ACTION_PERMISSIONS.TEST_CANCEL_SHIFT);
  const canEnroll = hasRequiredRole(user?.role, ACTION_PERMISSIONS.ENROLL_STUDENT);

  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [scoringTest, setScoringTest] = useState<PlacementTestWithDetails | null>(null);
  const [assigningTest, setAssigningTest] = useState<PlacementTestWithDetails | null>(null);
  const [isDeletingShift, setIsDeletingShift] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(8);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedShiftInfo?.date, selectedShiftInfo?.timeSlot, selectedShiftInfo?.room, tests.length]);

  const paginatedTests = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return tests.slice(start, start + pageSize);
  }, [tests, currentPage, pageSize]);

  const handleUpdateAttendance = async (testId: number, newStatus: AttendanceStatus) => {
    try {
      setUpdatingId(testId);
      setFeedbackMsg(null);
      await PlacementTestService.updateAttendance(testId, {
        attendanceStatus: newStatus,
      });

      const label =
        newStatus === 'PRESENT'
          ? 'Đã điểm danh CÓ MẶT'
          : newStatus === 'ABSENT'
          ? 'Đã ghi nhận VẮNG MẶT'
          : newStatus === 'SCHEDULED'
          ? 'Đã chuyển về trạng thái CHỜ THI'
          : 'Đã HỦY LỊCH';

      setFeedbackMsg({ text: `✓ ${label} cho thí sinh #${testId}` });
      setTimeout(() => setFeedbackMsg(null), 3000);
      onAttendanceChanged();
    } catch (err: any) {
      setFeedbackMsg({
        text: err.response?.data?.message || err.message || 'Lỗi khi cập nhật điểm danh',
        isError: true,
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteCandidate = async (testId: number, candidateName: string) => {
    const confirmed = window.confirm(
      `Bạn có chắc chắn muốn xóa thí sinh "${candidateName}" khỏi ca thi này không?\n\nChỗ thi trong phòng sẽ được giải phóng cho học viên khác.`
    );
    if (!confirmed) return;

    try {
      setDeletingId(testId);
      await PlacementTestService.deleteTest(testId);
      setFeedbackMsg({ text: `✓ Đã xóa thí sinh "${candidateName}" khỏi ca thi thành công!` });
      setTimeout(() => setFeedbackMsg(null), 3000);
      onAttendanceChanged();
    } catch (err: any) {
      setFeedbackMsg({
        text: err.response?.data?.message || err.message || 'Lỗi khi xóa thí sinh khỏi ca thi',
        isError: true,
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteShift = async () => {
    if (!selectedShiftInfo) return;
    const count = tests.length;
    const confirmed = window.confirm(
      `CẢNH BÁO: Bạn có chắc chắn muốn HỦY & XÓA TOÀN BỘ ca thi này không?\n\n` +
        `• Ngày thi: ${selectedShiftInfo.date}\n` +
        `• Khung giờ: ${selectedShiftInfo.timeSlot}\n` +
        (selectedShiftInfo.room ? `• Phòng: ${selectedShiftInfo.room}\n` : '') +
        `• Tổng số thí sinh hiện tại: ${count} người\n\n` +
        `Tất cả dữ liệu lịch thi của các thí sinh trong ca này sẽ bị xóa và phòng thi sẽ trở về trạng thái trống.`
    );
    if (!confirmed) return;

    try {
      setIsDeletingShift(true);
      const res = await PlacementTestService.deleteShift(
        selectedShiftInfo.date,
        selectedShiftInfo.timeSlot,
        selectedShiftInfo.room
      );
      setFeedbackMsg({ text: `✓ Đã xóa thành công ca thi (${res.count || count} thí sinh)!` });
      setTimeout(() => setFeedbackMsg(null), 3500);
      if (onClearShiftFilter) onClearShiftFilter();
      onAttendanceChanged();
    } catch (err: any) {
      setFeedbackMsg({
        text: err.response?.data?.message || err.message || 'Lỗi khi xóa toàn bộ ca thi',
        isError: true,
      });
    } finally {
      setIsDeletingShift(false);
    }
  };

  const getTestTypeBadge = (type: string) => {
    switch (type) {
      case 'IELTS':
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(124, 58, 237, 0.1)',
              color: '#7c3aed',
              fontWeight: 700,
              fontSize: '11px',
              border: '1px solid rgba(124, 58, 237, 0.25)',
            }}
          >
            IELTS
          </span>
        );
      case 'TOEIC':
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(59, 130, 246, 0.1)',
              color: '#2563eb',
              fontWeight: 700,
              fontSize: '11px',
              border: '1px solid rgba(59, 130, 246, 0.25)',
            }}
          >
            TOEIC
          </span>
        );
      default:
        return (
          <span
            style={{
              padding: '3px 8px',
              borderRadius: '6px',
              background: 'rgba(249, 115, 22, 0.1)',
              color: '#ea580c',
              fontWeight: 700,
              fontSize: '11px',
              border: '1px solid rgba(249, 115, 22, 0.25)',
            }}
          >
            CAMBRIDGE
          </span>
        );
    }
  };

  const getStatusBadge = (status: AttendanceStatus) => {
    switch (status) {
      case 'PRESENT':
        return (
          <span className="pt-status-badge present">
            <Check size={13} /> Có mặt
          </span>
        );
      case 'ABSENT':
        return (
          <span className="pt-status-badge absent">
            <X size={13} /> Vắng mặt
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="pt-status-badge cancelled">
            <AlertCircle size={13} /> Đã hủy
          </span>
        );
      case 'SCHEDULED':
      default:
        return (
          <span className="pt-status-badge scheduled">
            <Clock size={13} /> Đã lên lịch
          </span>
        );
    }
  };

  return (
    <div id="candidate-roster-section" className="pt-roster-card">
      {/* Header */}
      <div
        className="pt-roster-header"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}
      >
        <div className="pt-roster-title">
          <h3>
            {selectedShiftInfo
              ? `Ca thi: ${selectedShiftInfo.date} • ${selectedShiftInfo.timeSlot} ${
                  selectedShiftInfo.room ? `(${selectedShiftInfo.room})` : ''
                }`
              : 'Danh Sách Thí Sinh'}
          </h3>
          <span className="pt-roster-count">{tests.length} Thí sinh</span>
          {selectedShiftInfo && onClearShiftFilter && (
            <button
              type="button"
              className="pt-date-pill"
              style={{ fontSize: '11.5px', padding: '4px 10px', background: '#f1f5f9', color: '#475569' }}
              onClick={onClearShiftFilter}
            >
              ✕ Xem tất cả
            </button>
          )}
        </div>

        {/* Action Buttons for Selected Shift */}
        {selectedShiftInfo && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {onAddCandidateToShift && (
              <button
                type="button"
                className="pt-btn-primary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  fontSize: '13px',
                  fontWeight: 600,
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #4f46e5, #2563eb)',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                  boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
                }}
                onClick={() => onAddCandidateToShift(selectedShiftInfo)}
                title="Thêm thí sinh vào ca thi đang chọn này"
              >
                <UserPlus size={15} /> Thêm Thí Sinh Vào Ca Này
              </button>
            )}

            {canCancelShift && (
              <button
                type="button"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  fontSize: '13px',
                  fontWeight: 600,
                  borderRadius: '8px',
                  background: '#fef2f2',
                  color: '#dc2626',
                  border: '1px solid #fecaca',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
                onClick={handleDeleteShift}
                disabled={isDeletingShift}
                title="Hủy và xóa toàn bộ ca thi này"
              >
                <Trash2 size={15} /> {isDeletingShift ? 'Đang xóa...' : 'Hủy / Xóa Ca Thi'}
              </button>
            )}
          </div>
        )}

        {feedbackMsg && (
          <div
            className={`pt-toast-banner ${feedbackMsg.isError ? 'error' : 'success'}`}
            style={{ width: '100%', padding: '8px 14px', fontSize: '13px', marginTop: '4px' }}
          >
            {feedbackMsg.text}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="pt-table-responsive">
        <table className="pt-roster-table">
          <thead>
            <tr>
              <th>Thí Sinh / Học Viên</th>
              <th>Ca Thi & Phòng</th>
              <th>Loại Bài Thi</th>
              {!isTeacher && <><th>Giám khảo</th><th>Tư vấn viên</th></>}
              <th>Trạng Thái</th>
              <th>Kết Quả / Gợi Ý</th>
              <th style={{ textAlign: 'center' }}>Điểm danh</th>
            </tr>
          </thead>
          <tbody>
            {tests.length === 0 ? (
              <tr>
                <td colSpan={isTeacher ? 6 : 8} style={{ textAlign: 'center', padding: '36px', color: 'var(--text-muted)' }}>
                  Không có thí sinh nào trong ca thi hoặc điều kiện lọc đã chọn.
                </td>
              </tr>
            ) : (
              paginatedTests.map((item) => {
                const isUpdating = updatingId === item.id;
                return (
                  <tr key={item.id} style={{ opacity: isUpdating ? 0.6 : 1 }}>
                    {/* Thí sinh */}
                    <td>
                      <div className="pt-candidate-info">
                        <div className="pt-candidate-avatar">
                          {item.leadFullName ? item.leadFullName.trim().split(' ').pop()?.[0]?.toUpperCase() : 'T'}
                        </div>
                        <div className="pt-candidate-details">
                          <span className="pt-candidate-name">{item.leadFullName || `Thí sinh #${item.leadId}`}</span>
                          <span className="pt-candidate-contact">
                            <Phone size={12} /> {item.leadPhoneNumber || 'Chưa có SĐT'}
                            {item.leadEmail && (
                              <>
                                <span>•</span>
                                <Mail size={12} /> {item.leadEmail}
                              </>
                            )}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Ca thi & Phòng */}
                    <td>
                      <div style={{ fontWeight: 600, color: 'var(--text-heading)' }}>{item.testDate}</div>
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', fontFamily: 'var(--font-family-mono)' }}>
                        {item.timeSlot} • <strong>{item.room || 'Phòng Lab'}</strong>
                      </div>
                    </td>

                    {/* Loại bài thi */}
                    <td>{getTestTypeBadge(item.testType)}</td>

                    {!isTeacher && <>
                    {/* Giảng viên phụ trách test (Examiner) */}
                    <td>
                      {canAssignExaminer ? (
                        <button
                          type="button"
                          onClick={() => setAssigningTest(item)}
                          title="Bấm để phân công / đổi giảng viên chấm thi (kiểm tra trùng lịch dạy)"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 9px',
                            borderRadius: '7px',
                            fontSize: '12px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                            background: item.examinerName ? '#eef2ff' : '#fffbeb',
                            color: item.examinerName ? '#3730a3' : '#b45309',
                            border: `1px solid ${item.examinerName ? '#c7d2fe' : '#fde68a'}`,
                          }}
                        >
                          <UserCheck size={12} />
                          <span>{item.examinerName || 'Phân công GV'}</span>
                        </button>
                      ) : (
                        <span
                          style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: item.examinerName ? '#334155' : '#94a3b8',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {item.examinerName || 'Giáo vụ phụ trách'}
                        </span>
                      )}
                    </td>

                    {/* Tư vấn viên */}
                    <td>
                      <span style={{ fontSize: '12.5px', color: 'var(--text-body)' }}>
                        {item.assignedSalesName || 'Chưa phân bổ'}
                      </span>
                    </td>

                    </>}
                    {/* Trạng thái hiện tại */}
                    <td>{getStatusBadge(item.attendanceStatus)}</td>

                    {/* Điểm & Gợi ý khóa học */}
                    <td>
                      {item.overallScore !== null ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <div>
                            <span
                              style={{
                                fontWeight: 800,
                                color: 'var(--color-primary-royal)',
                                fontSize: '13.5px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              Band {item.overallScore}
                            </span>
                            {item.suggestedCourseName && (
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                                → {item.suggestedCourseName}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            className="pt-btn-touch"
                            style={{
                              padding: '3px 8px',
                              fontSize: '11px',
                              background: 'rgba(124, 58, 237, 0.08)',
                              color: 'var(--color-primary-royal)',
                              border: '1px solid rgba(124, 58, 237, 0.25)',
                              borderRadius: '6px',
                            }}
                            onClick={() => setScoringTest(item)}
                            title="Xem lại điểm / Xuất phiếu điểm PDF"
                          >
                            <Award size={12} /> {canScore ? 'Xem / Sửa' : 'Xem / In phiếu'}
                          </button>
                          {canEnroll && item.leadPipelineStage === 'ENROLLED' && (
                            <button
                              type="button"
                              className="pt-btn-touch"
                              style={{
                                padding: '3px 8px',
                                fontSize: '11px',
                                background: '#ecfdf5',
                                color: '#047857',
                                border: '1px solid #a7f3d0',
                                borderRadius: '6px',
                                fontWeight: 700,
                              }}
                              onClick={() =>
                                navigate(
                                  `/students?enrollLeadId=${item.leadId}${item.suggestedCourseId ? `&courseId=${item.suggestedCourseId}` : ''}`
                                )
                              }
                              title="Xếp lớp cho học viên đã nhập học này"
                            >
                              <GraduationCap size={12} /> Xếp lớp
                            </button>
                          )}
                        </div>
                      ) : canScore ? (
                        <button
                          type="button"
                          className="pt-btn-touch"
                          style={{
                            padding: '4px 10px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            background: '#f8fafc',
                            color: '#4f46e5',
                            border: '1px solid #c7d2fe',
                            borderRadius: '6px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            whiteSpace: 'nowrap',
                            cursor: 'pointer',
                          }}
                          onClick={() => setScoringTest(item)}
                          title="Nhập điểm 4 kỹ năng & đề xuất lớp học"
                        >
                          <Award size={13} color="#4f46e5" /> Chấm điểm
                        </button>
                      ) : (
                        <span
                          style={{
                            padding: '3px 8px',
                            fontSize: '11px',
                            color: '#64748b',
                            background: '#f1f5f9',
                            borderRadius: '6px',
                            border: '1px dashed #cbd5e1',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            whiteSpace: 'nowrap',
                          }}
                          title="Chỉ Giáo vụ hoặc Quản lý được nhập điểm bài thi"
                        >
                          <Clock size={11} /> Chờ giáo vụ
                        </span>
                      )}
                    </td>

                    {/* Thao tác Điểm danh một chạm & Xóa */}
                    <td>
                      <div className="pt-attendance-actions" style={{ justifyContent: 'center' }}>
                        {/* Nút Có mặt */}
                        <button
                          type="button"
                          className={`pt-btn-touch pt-btn-present ${item.attendanceStatus === 'PRESENT' ? 'active' : ''}`}
                          onClick={() => handleUpdateAttendance(item.id, 'PRESENT')}
                          disabled={isUpdating || deletingId === item.id}
                          title="Đánh dấu Có mặt tham gia thi"
                        >
                          <Check size={14} /> Có mặt
                        </button>

                        {/* Nút Vắng mặt */}
                        <button
                          type="button"
                          className={`pt-btn-touch pt-btn-absent ${item.attendanceStatus === 'ABSENT' ? 'active' : ''}`}
                          onClick={() => handleUpdateAttendance(item.id, 'ABSENT')}
                          disabled={isUpdating || deletingId === item.id}
                          title="Đánh dấu Vắng mặt không đến"
                        >
                          <X size={14} /> Vắng mặt
                        </button>

                        {/* Nút Hoàn nguyên về Chờ thi nếu cần */}
                        {item.attendanceStatus !== 'SCHEDULED' && (
                          <button
                            type="button"
                            className="pt-btn-touch"
                            style={{ background: '#f1f5f9', color: '#64748b' }}
                            onClick={() => handleUpdateAttendance(item.id, 'SCHEDULED')}
                            disabled={isUpdating || deletingId === item.id}
                            title="Đặt lại trạng thái Chờ thi"
                          >
                            <RotateCcw size={12} />
                          </button>
                        )}

                        {/* Nút Xóa thí sinh khỏi ca thi */}
                        {canDeleteCandidate && (
                          <button
                            type="button"
                            className="pt-btn-touch"
                            style={{
                              background: '#fef2f2',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
                              marginLeft: '4px',
                            }}
                            onClick={() => handleDeleteCandidate(item.id, item.leadFullName || `Thí sinh #${item.leadId}`)}
                            disabled={isUpdating || deletingId === item.id}
                            title="Xóa thí sinh khỏi ca thi (giải phóng chỗ)"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        <PaginationBar
          currentPage={currentPage}
          totalItems={tests.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
          pageSizeOptions={[8, 15, 30]}
          itemLabel="thí sinh"
        />
      </div>

      {scoringTest && (
        <ScoringModal
          isOpen={Boolean(scoringTest)}
          onClose={() => setScoringTest(null)}
          test={scoringTest}
          onScoreSaved={() => {
            onAttendanceChanged();
            setScoringTest(null);
          }}
        />
      )}

      {assigningTest && (
        <AssignExaminerModal
          isOpen={Boolean(assigningTest)}
          test={assigningTest}
          onClose={() => setAssigningTest(null)}
          onAssigned={() => {
            setFeedbackMsg({ text: '✓ Đã cập nhật phân công giảng viên chấm thi thành công!' });
            setTimeout(() => setFeedbackMsg(null), 3000);
            onAttendanceChanged();
          }}
        />
      )}
    </div>
  );
};
