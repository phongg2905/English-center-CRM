import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  Plus,
  RefreshCw,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { PaginationBar } from '../../components/ui';
import { AcademicService } from '../../services/academic.service';
import type {
  ClassItem,
  EnrollmentRequestItem,
  EnrollmentRequestSummary,
} from '../../types/academic';

const STATUS_META: Record<
  string,
  { label: string; bg: string; color: string; border: string }
> = {
  PENDING_APPROVAL: {
    label: 'Chờ xác nhận lớp',
    bg: '#eef2ff',
    color: '#4338ca',
    border: '#c7d2fe',
  },
  AWAITING_PLACEMENT: {
    label: 'Chờ Giáo vụ xếp lớp',
    bg: '#fffbeb',
    color: '#b45309',
    border: '#fde68a',
  },
  APPROVED: {
    label: 'Đã duyệt vào lớp',
    bg: '#ecfdf5',
    color: '#047857',
    border: '#a7f3d0',
  },
  REJECTED: {
    label: 'Đã từ chối',
    bg: '#fef2f2',
    color: '#b91c1c',
    border: '#fecaca',
  },
};

const formatVnd = (n?: number | null): string => `${Number(n || 0).toLocaleString('vi-VN')} đ`;

interface EnrollmentRequestsPanelProps {
  initialFilter: string;
  requests: EnrollmentRequestItem[];
  summary: EnrollmentRequestSummary;
  classes: ClassItem[];
  canReview: boolean;
  canSubmit: boolean;
  isLoading: boolean;
  onRefresh: () => void;
  onOpenNewRequest: () => void;
  onReviewed: (message: string) => void;
}

export const EnrollmentRequestsPanel: React.FC<EnrollmentRequestsPanelProps> = ({
  initialFilter,
  requests,
  summary,
  classes,
  canReview,
  canSubmit,
  isLoading,
  onRefresh,
  onOpenNewRequest,
  onReviewed,
}) => {
  const [statusFilter, setStatusFilter] = useState(initialFilter);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const selectFilter = (filter: string) => {
    setStatusFilter(filter);
    setSearch('');
    setPage(1);
  };
  const [search, setSearch] = useState<string>('');

  // Approve modal state
  const [approvingReq, setApprovingReq] = useState<EnrollmentRequestItem | null>(null);
  const [approveClassId, setApproveClassId] = useState<string>('');
  const [approveDiscount, setApproveDiscount] = useState<string>('');
  const [approveNotes, setApproveNotes] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Reject modal state
  const [rejectingReq, setRejectingReq] = useState<EnrollmentRequestItem | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

  const availableClasses = useMemo(
    () =>
      classes.filter(
        (c) =>
          c.status !== 'COMPLETED' &&
          c.status !== 'CANCELLED' && !c.isFull && c.status !== 'FULL' &&
          c.currentEnrolled < c.maxCapacity
      ),
    [classes]
  );

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter === 'OPEN' || statusFilter === 'DEPOSIT') {
        if (statusFilter === 'DEPOSIT' && !(r.depositAmount > 0)) return false;
        if (!['PENDING_APPROVAL', 'AWAITING_PLACEMENT'].includes(r.status)) return false;
      } else if (statusFilter !== 'ALL' && r.status !== statusFilter) {
        return false;
      }
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.studentPhone.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q) ||
        (r.requestedClassCode || '').toLowerCase().includes(q) ||
        (r.consultantName || '').toLowerCase().includes(q)
      );
    });
  }, [requests, statusFilter, search]);

  const currentPage = Math.min(page, Math.max(1, Math.ceil(filteredRequests.length / pageSize)));
  const pageStart = (currentPage - 1) * pageSize;

  const openApproveModal = (req: EnrollmentRequestItem) => {
    setActionError(null);
    setApprovingReq(req);
    setApproveClassId(availableClasses.some(c => c.id === req.requestedClassId) ? String(req.requestedClassId) : '');
    setApproveDiscount(req.discountAmount > 0 ? String(req.discountAmount) : '');
    setApproveNotes(req.notes || '');
  };

  const handleConfirmApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvingReq) return;
    if (!approveClassId) {
      setActionError('Vui lòng chọn lớp học còn chỗ trống để xác nhận xếp lớp.');
      return;
    }
    setIsProcessing(true);
    setActionError(null);
    try {
      const res = await AcademicService.approveEnrollmentRequest(approvingReq.id, {
        classId: Number(approveClassId),
        discountAmount: approveDiscount === '' ? approvingReq.discountAmount : Number(approveDiscount),
        notes: approveNotes.trim() || undefined,
      });
      setApprovingReq(null);
      onReviewed(
        res.receipt
          ? `Đã duyệt ${res.enrollment.fullName} vào lớp ${res.enrollment.classCode} và xuất biên lai ${res.receipt.receiptCode}!`
          : `Đã duyệt ${res.enrollment.fullName} vào lớp ${res.enrollment.classCode}!`
      );
    } catch (err: any) {
      setActionError(
        err?.response?.data?.message || err?.message || 'Không thể duyệt yêu cầu đăng ký nhập học.'
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectingReq) return;
    if (!rejectReason.trim()) {
      setActionError('Vui lòng nhập lý do từ chối.');
      return;
    }
    setIsProcessing(true);
    setActionError(null);
    try {
      await AcademicService.rejectEnrollmentRequest(rejectingReq.id, rejectReason.trim());
      setRejectingReq(null);
      setRejectReason('');
      onReviewed('Đã từ chối yêu cầu đăng ký nhập học.');
    } catch (err: any) {
      setActionError(err?.response?.data?.message || err?.message || 'Không thể từ chối yêu cầu.');
    } finally {
      setIsProcessing(false);
    }
  };

  const selectedApproveClass = availableClasses.find((c) => String(c.id) === approveClassId);
  const approveTuition = Number(selectedApproveClass?.standardTuition || 0);
  const approveFinal = Math.max(0, approveTuition - (Number(approveDiscount || 0) || 0));

  return (
    <div className="er-panel">
      <div className="er-summary-grid" aria-label="Hồ sơ đang chờ">
        {[
          { id: 'OPEN', label: 'Tổng chờ xử lý', value: summary.totalOpenCount, color: 'slate' },
          { id: 'PENDING_APPROVAL', label: 'Chờ xác nhận lớp', value: summary.pendingApprovalCount, color: 'indigo' },
          { id: 'AWAITING_PLACEMENT', label: 'Chờ xếp lớp', value: summary.awaitingPlacementCount, color: 'amber' },
          { id: 'DEPOSIT', label: 'Tiền cọc chờ duyệt', value: formatVnd(summary.totalPendingDeposit), color: 'emerald' },
        ].map(card => (
          <button key={card.id} type="button" className={'er-summary-card ' + card.color}
            aria-pressed={statusFilter === card.id} onClick={() => selectFilter(card.id)}>
            <span>{card.label}</span>
            <strong>{isLoading ? '…' : card.value}</strong>
          </button>
        ))}
      </div>

      <div className="er-toolbar">
        <div className="er-filter-pills">
          {[
            { id: 'ALL', label: 'Tất cả', count: requests.length },
            { id: 'APPROVED', label: 'Đã duyệt', count: summary.approvedCount },
            { id: 'REJECTED', label: 'Từ chối', count: summary.rejectedCount },
          ].map(pill => (
            <button key={pill.id} type="button" aria-pressed={statusFilter === pill.id}
              className={'er-pill ' + (statusFilter === pill.id ? 'active' : '')}
              onClick={() => selectFilter(pill.id)}>
              {pill.label} ({isLoading ? '…' : pill.count})
            </button>
          ))}
        </div>

        <div className="er-toolbar-right">
          <div className="er-search-box">
            <Search size={14} />
            <input
              type="text"
              placeholder="Tìm tên, SĐT, mã HV, lớp..."
              value={search}
              aria-label="Tìm hồ sơ nhập học"
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <button
            type="button"
            className="compact-icon-btn"
            onClick={onRefresh}
            disabled={isLoading}
            title="Làm mới danh sách"
          >
            <RefreshCw size={15} className={isLoading ? 'animate-spin' : ''} />
          </button>
          {canSubmit && (
            <button type="button" className="er-btn primary" onClick={onOpenNewRequest}>
              <Plus size={15} />
              <span>Gửi yêu cầu nhập học</span>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="er-table-wrap">
        <table className="er-table">
          <thead>
            <tr>
              <th>Học viên</th>
              <th>Trạng thái</th>
              <th>Lớp đề xuất / Khóa mong muốn</th>
              <th>Học phí & Đặt cọc</th>
              <th>Tư vấn viên / Ghi chú</th>
              <th style={{ textAlign: 'right' }}>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="er-empty-cell">
                  Đang tải danh sách đăng ký nhập học...
                </td>
              </tr>
            ) : filteredRequests.length === 0 ? (
              <tr>
                <td colSpan={6} className="er-empty-cell">
                  Chưa có yêu cầu đăng ký nhập học nào trong mục này.
                </td>
              </tr>
            ) : (
              filteredRequests.slice(pageStart, pageStart + pageSize).map((req) => {
                const st = STATUS_META[req.status] || STATUS_META.AWAITING_PLACEMENT;
                const isOpen = ['PENDING_APPROVAL', 'AWAITING_PLACEMENT'].includes(req.status);
                const seatsLeft =
                  req.requestedClassMaxCapacity !== null &&
                  req.requestedClassCurrentEnrolled !== null
                    ? Math.max(0, req.requestedClassMaxCapacity - req.requestedClassCurrentEnrolled)
                    : null;

                return (
                  <tr key={req.id}>
                    <td>
                      <div className="er-primary">{req.studentName}</div>
                      <div className="er-sub">
                        <span className="er-mono">{req.studentCode}</span> • {req.studentPhone}
                      </div>
                    </td>
                    <td>
                      <span
                        className="er-status-badge"
                        style={{
                          background: st.bg,
                          color: st.color,
                          border: `1px solid ${st.border}`,
                        }}
                      >
                        {req.status === 'AWAITING_PLACEMENT' && <Clock size={12} />}
                        {req.status === 'APPROVED' && <CheckCircle2 size={12} />}
                        {req.status === 'REJECTED' && <XCircle size={12} />}
                        {st.label}
                      </span>
                    </td>
                    <td>
                      {req.requestedClassCode ? (
                        <>
                          <div className="er-primary">
                            <span className="er-chip">{req.requestedClassCode}</span>{' '}
                            {req.requestedClassName}
                          </div>
                          {seatsLeft !== null && isOpen && (
                            <div className="er-sub">
                              Sĩ số hiện tại: {req.requestedClassCurrentEnrolled}/
                              {req.requestedClassMaxCapacity} (còn {seatsLeft} chỗ)
                            </div>
                          )}
                        </>
                      ) : req.desiredCourseName ? (
                        <>
                          <div className="er-primary">{req.desiredCourseName}</div>
                          <div className="er-sub">Chưa chọn lớp cụ thể</div>
                        </>
                      ) : (
                        <span className="er-muted">Chưa chọn lớp — Giáo vụ xếp sau</span>
                      )}
                    </td>
                    <td>
                      <div className="er-sub">
                        Dự kiến: <strong>{req.finalAmount > 0 ? formatVnd(req.finalAmount) : 'Theo lớp'}</strong>
                      </div>
                      {req.depositAmount > 0 ? (
                        <div className="er-deposit-tag">
                          <CreditCard size={12} />
                          <span>
                            Đã cọc: <strong>{formatVnd(req.depositAmount)}</strong> (
                            {req.depositPaymentMethod === 'BANK_TRANSFER' ? 'CK' : 'TM'})
                          </span>
                        </div>
                      ) : (
                        <div className="er-sub">Chưa thu cọc</div>
                      )}
                    </td>
                    <td>
                      <div className="er-primary" style={{ fontSize: 12.5 }}>
                        {req.consultantName || '—'}
                      </div>
                      {req.status === 'REJECTED' && req.rejectionReason ? (
                        <div className="er-reject-reason">Lý do từ chối: {req.rejectionReason}</div>
                      ) : req.notes ? (
                        <div className="er-sub">{req.notes}</div>
                      ) : null}
                      {req.status === 'APPROVED' && req.reviewerName && (
                        <div className="er-sub">Duyệt bởi {req.reviewerName}</div>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      {canReview && isOpen ? (
                        <div className="er-row-actions">
                          <button
                            type="button"
                            className="er-btn small approve"
                            onClick={() => openApproveModal(req)}
                          >
                            <CheckCircle2 size={13} />
                            <span>
                              {req.status === 'PENDING_APPROVAL' ? 'Xác nhận vào lớp' : 'Xếp lớp'}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="er-btn small reject"
                            onClick={() => {
                              setActionError(null);
                              setRejectReason('');
                              setRejectingReq(req);
                            }}
                          >
                            <XCircle size={13} />
                            <span>Từ chối</span>
                          </button>
                        </div>
                      ) : (
                        <span className="er-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!isLoading && filteredRequests.length > 0 && (
        <PaginationBar currentPage={currentPage} totalItems={filteredRequests.length}
          pageSize={pageSize} pageSizeOptions={[10, 20, 40]} itemLabel="hồ sơ"
          onPageChange={setPage} onPageSizeChange={size => { setPageSize(size); setPage(1); }} />
      )}

      {/* Approve / Place Class Modal */}
      {approvingReq && (
        <div
          className="er-modal-overlay"
          onClick={() => {
            if (!isProcessing) setApprovingReq(null);
          }}
        >
          <div className="er-modal-dialog compact" onClick={(e) => e.stopPropagation()}>
            <div className="er-modal-header">
              <div>
                <h3>
                  <CheckCircle2 size={18} />
                  {approvingReq.status === 'PENDING_APPROVAL'
                    ? 'Xác nhận xếp lớp cho học viên'
                    : 'Chọn lớp & duyệt nhập học'}
                </h3>
                <p>
                  {approvingReq.studentName} ({approvingReq.studentCode}) • {approvingReq.studentPhone}
                </p>
              </div>
              <button
                type="button"
                className="er-close-btn"
                onClick={() => setApprovingReq(null)}
                disabled={isProcessing}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmApprove} className="er-form">
              {actionError && (
                <div className="er-alert error">
                  <AlertCircle size={16} />
                  <span>{actionError}</span>
                </div>
              )}

              <div className="er-field">
                <label>Lớp học xếp chính thức*</label>
                <select
                  className="er-input"
                  value={approveClassId}
                  onChange={(e) => setApproveClassId(e.target.value)}
                  required
                >
                  <option value="">-- Chọn lớp còn chỗ trống --</option>
                  {availableClasses.map((c) => {
                    const left = Math.max(0, c.maxCapacity - c.currentEnrolled);
                    const isProposed = approvingReq.requestedClassId === c.id;
                    return (
                      <option key={c.id} value={String(c.id)}>
                        {isProposed ? '★ [Đề xuất] ' : ''}[{c.classCode}] {c.className} — Còn {left}/{c.maxCapacity} chỗ ({formatVnd(Number(c.standardTuition || 0))})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="er-two-col">
                <div className="er-field">
                  <label>Ưu đãi / Giảm giá (VND)</label>
                  <input
                    type="number"
                    className="er-input"
                    min={0}
                    step={1}
                    value={approveDiscount}
                    onChange={(e) => setApproveDiscount(e.target.value)}
                  />
                </div>
                <div className="er-tuition-preview">
                  <span>Học phí chính thức</span>
                  <strong>{approveTuition > 0 ? formatVnd(approveFinal) : '—'}</strong>
                </div>
              </div>

              {approvingReq.depositAmount > 0 && (
                <div className="er-alert info">
                  <CreditCard size={16} />
                  <span>
                    Sẽ tự động phát hành biên lai <strong>{formatVnd(approvingReq.depositAmount)}</strong> (
                    {approvingReq.depositPaymentMethod === 'BANK_TRANSFER'
                      ? 'Chuyển khoản'
                      : 'Tiền mặt'}
                    ) từ tiền đặt cọc đã thu trước.
                  </span>
                </div>
              )}

              <div className="er-field">
                <label>Ghi chú</label>
                <textarea
                  className="er-input er-textarea"
                  value={approveNotes}
                  onChange={(e) => setApproveNotes(e.target.value)}
                />
              </div>

              <div className="er-modal-footer">
                <button
                  type="button"
                  className="er-btn secondary"
                  onClick={() => setApprovingReq(null)}
                  disabled={isProcessing}
                >
                  Hủy
                </button>
                <button type="submit" className="er-btn approve-solid" disabled={isProcessing}>
                  <CheckCircle2 size={15} />
                  <span>{isProcessing ? 'Đang duyệt...' : 'Xác nhận & Xếp lớp'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectingReq && (
        <div
          className="er-modal-overlay"
          onClick={() => {
            if (!isProcessing) setRejectingReq(null);
          }}
        >
          <div className="er-modal-dialog compact" onClick={(e) => e.stopPropagation()}>
            <div className="er-modal-header">
              <div>
                <h3>
                  <XCircle size={18} />
                  Từ chối yêu cầu đăng ký nhập học
                </h3>
                <p>
                  {rejectingReq.studentName} ({rejectingReq.studentCode})
                </p>
              </div>
              <button
                type="button"
                className="er-close-btn"
                onClick={() => setRejectingReq(null)}
                disabled={isProcessing}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleConfirmReject} className="er-form">
              {actionError && (
                <div className="er-alert error">
                  <AlertCircle size={16} />
                  <span>{actionError}</span>
                </div>
              )}
              {rejectingReq.depositAmount > 0 && (
                <div className="er-alert warn">
                  <AlertCircle size={16} />
                  <span>
                    Lưu ý: Yêu cầu này có ghi nhận tiền đặt cọc{' '}
                    <strong>{formatVnd(rejectingReq.depositAmount)}</strong>. Vui lòng hoàn hoặc chuyển sang yêu cầu mới.
                  </span>
                </div>
              )}
              <div className="er-field">
                <label>Lý do từ chối*</label>
                <textarea
                  className="er-input er-textarea"
                  placeholder="Ví dụ: Lớp đã kín chỗ, trình độ test đầu vào chưa khớp lớp đề xuất..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  required
                />
              </div>
              <div className="er-modal-footer">
                <button
                  type="button"
                  className="er-btn secondary"
                  onClick={() => setRejectingReq(null)}
                  disabled={isProcessing}
                >
                  Hủy
                </button>
                <button type="submit" className="er-btn reject-solid" disabled={isProcessing}>
                  <XCircle size={15} />
                  <span>{isProcessing ? 'Đang xử lý...' : 'Xác nhận từ chối'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
