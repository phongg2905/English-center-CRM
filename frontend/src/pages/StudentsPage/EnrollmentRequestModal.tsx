import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  GraduationCap,
  Send,
  User,
  X,
} from 'lucide-react';
import { AcademicService } from '../../services/academic.service';
import { LeadService } from '../../services/lead.service';
import type {
  ClassItem,
  CourseItem,
  EnrollmentRequestItem,
  PaymentMethod,
} from '../../types/academic';
import type { LeadWithDetails } from '../../types/lead';
import './StudentsPage.css';

interface EnrollmentRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (created: EnrollmentRequestItem) => void;
  preselectedLead?: {
    id: number;
    fullName: string;
    phoneNumber: string;
    email?: string | null;
    interest?: string;
    pipelineStage?: string;
  } | null;
  initialCourseId?: number;
}

const formatVnd = (n: number): string => `${Math.max(0, n).toLocaleString('vi-VN')} đ`;

export const EnrollmentRequestModal: React.FC<EnrollmentRequestModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  preselectedLead = null,
  initialCourseId,
}) => {
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [leads, setLeads] = useState<LeadWithDetails[]>([]);
  const [selectedLeadId, setSelectedLeadId] = useState<string>('');
  const [leadSearch, setLeadSearch] = useState<string>('');

  // Mode: 'PROPOSE_CLASS' (chọn sẵn lớp gửi Giáo vụ xác nhận) | 'AWAITING_PLACEMENT' (chưa chọn lớp, Giáo vụ xếp sau)
  const [mode, setMode] = useState<'PROPOSE_CLASS' | 'AWAITING_PLACEMENT'>('PROPOSE_CLASS');
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [desiredCourseId, setDesiredCourseId] = useState<string>('');
  const [discountAmount, setDiscountAmount] = useState<string>('');
  const [hasDeposit, setHasDeposit] = useState<boolean>(false);
  const [depositAmount, setDepositAmount] = useState<string>('');
  const [depositMethod, setDepositMethod] = useState<PaymentMethod>('BANK_TRANSFER');
  const [depositRef, setDepositRef] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  const [isLoadingMeta, setIsLoadingMeta] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setMode('PROPOSE_CLASS');
    setSelectedClassId('');
    setDesiredCourseId(initialCourseId ? String(initialCourseId) : '');
    setDiscountAmount('');
    setHasDeposit(false);
    setDepositAmount('');
    setDepositMethod('BANK_TRANSFER');
    setDepositRef('');
    setNotes('');
    setLeadSearch('');
    setSelectedLeadId(preselectedLead ? String(preselectedLead.id) : '');

    setIsLoadingMeta(true);
    Promise.all([
      AcademicService.getClasses(undefined, { forceRefresh: true }).catch(() => []),
      AcademicService.getCourses().catch(() => []),
      preselectedLead
        ? Promise.resolve([])
        : LeadService.getLeads({ limit: 100, sortBy: 'updated_at', sortOrder: 'DESC' })
            .then((r) => r.leads.filter((l) => l.pipelineStage !== 'LOST'))
            .catch(() => []),
    ])
      .then(([clsList, crsList, leadList]) => {
        setClasses(clsList);
        setCourses(crsList);
        setLeads(leadList);
      })
      .finally(() => setIsLoadingMeta(false));
  }, [isOpen, preselectedLead, initialCourseId]);

  const availableClasses = useMemo(
    () =>
      classes.filter(
        (c) =>
          c.status !== 'COMPLETED' &&
          c.status !== 'FULL' &&
          c.currentEnrolled < c.maxCapacity
      ),
    [classes]
  );

  const selectedClassObj = useMemo(
    () => availableClasses.find((c) => String(c.id) === selectedClassId) || null,
    [availableClasses, selectedClassId]
  );

  const selectedCourseObj = useMemo(
    () => courses.find((c) => String(c.id) === desiredCourseId) || null,
    [courses, desiredCourseId]
  );

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    if (!q) return leads;
    return leads.filter(
      (l) =>
        l.fullName.toLowerCase().includes(q) ||
        l.phoneNumber.includes(q) ||
        (l.email || '').toLowerCase().includes(q)
    );
  }, [leads, leadSearch]);

  const originalTuition =
    mode === 'PROPOSE_CLASS'
      ? Number(selectedClassObj?.standardTuition || 0)
      : Number(selectedCourseObj?.standardTuition || 0);
  const parsedDiscount = Math.max(0, Number(discountAmount || 0) || 0);
  const finalAmount = Math.max(0, originalTuition - parsedDiscount);
  const parsedDeposit = hasDeposit ? Math.max(0, Number(depositAmount || 0) || 0) : 0;

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const leadIdNum = preselectedLead?.id ?? Number(selectedLeadId);
    if (!leadIdNum) {
      setErrorMsg('Vui lòng chọn học viên cần chuyển sang Đăng ký nhập học.');
      return;
    }

    if (mode === 'PROPOSE_CLASS' && !selectedClassId) {
      setErrorMsg('Vui lòng chọn một lớp còn trống hoặc chuyển sang mục "Chưa chọn lớp (Giáo vụ xếp sau)".');
      return;
    }

    if (hasDeposit && parsedDeposit <= 0) {
      setErrorMsg('Vui lòng nhập số tiền đặt cọc/học phí lớn hơn 0 hoặc tắt mục thu tiền trước.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await AcademicService.submitEnrollmentRequest({
        leadId: leadIdNum,
        desiredCourseId:
          mode === 'PROPOSE_CLASS'
            ? selectedClassObj?.courseId ?? null
            : desiredCourseId
              ? Number(desiredCourseId)
              : null,
        requestedClassId: mode === 'PROPOSE_CLASS' ? Number(selectedClassId) : null,
        discountAmount: parsedDiscount,
        depositAmount: parsedDeposit,
        depositPaymentMethod: parsedDeposit > 0 ? depositMethod : null,
        depositTransactionRef: parsedDeposit > 0 ? depositRef.trim() || undefined : undefined,
        notes: notes.trim() || undefined,
      });
      onSuccess(created);
      onClose();
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || 'Không thể gửi yêu cầu đăng ký nhập học.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="er-modal-overlay"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div className="er-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="er-modal-header">
          <div>
            <h3>
              <GraduationCap size={19} />
              Chuyển Sang Đăng Ký Nhập Học
            </h3>
            <p>
              Xác nhận học viên nhập học: chọn sẵn lớp đề xuất gửi Giáo vụ duyệt, hoặc để Giáo vụ xếp lớp sau.
            </p>
          </div>
          <button
            type="button"
            className="er-close-btn"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="er-form">
          {errorMsg && (
            <div className="er-alert error">
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Học viên */}
          {preselectedLead ? (
            <div className="er-pinned-student">
              <div className="er-pinned-avatar">
                <User size={17} />
              </div>
              <div className="er-pinned-info">
                <span className="er-pinned-label">Học viên xác nhận nhập học</span>
                <strong>{preselectedLead.fullName}</strong>
                <span>
                  {preselectedLead.phoneNumber}
                  {preselectedLead.email ? ` • ${preselectedLead.email}` : ''}
                </span>
              </div>
              {preselectedLead.interest && (
                <span className="er-chip">{preselectedLead.interest}</span>
              )}
            </div>
          ) : (
            <div className="er-field">
              <label>Chọn học viên (Lead)*</label>
              <input
                type="text"
                className="er-input"
                placeholder="Tìm nhanh tên hoặc SĐT..."
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                style={{ marginBottom: 6 }}
              />
              <select
                className="er-input"
                value={selectedLeadId}
                onChange={(e) => setSelectedLeadId(e.target.value)}
                required
              >
                <option value="">-- Chọn học viên --</option>
                {filteredLeads.map((l) => (
                  <option key={l.id} value={String(l.id)}>
                    {l.fullName} — {l.phoneNumber} ({l.pipelineStage} · {l.interest})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Chọn luồng xếp lớp */}
          <div className="er-mode-grid">
            <button
              type="button"
              className={`er-mode-card ${mode === 'PROPOSE_CLASS' ? 'active' : ''}`}
              onClick={() => setMode('PROPOSE_CLASS')}
            >
              <CheckCircle2 size={18} />
              <div>
                <strong>Chọn lớp còn trống & gửi duyệt</strong>
                <span>Phòng Giáo vụ xác nhận cho học viên vào lớp đã chọn</span>
              </div>
            </button>
            <button
              type="button"
              className={`er-mode-card ${mode === 'AWAITING_PLACEMENT' ? 'active' : ''}`}
              onClick={() => setMode('AWAITING_PLACEMENT')}
            >
              <Clock size={18} />
              <div>
                <strong>Chưa chọn lớp (Giáo vụ xếp sau)</strong>
                <span>Chỉ đưa vào hàng đợi nhập học để Giáo vụ trực tiếp xếp lớp</span>
              </div>
            </button>
          </div>

          {mode === 'PROPOSE_CLASS' ? (
            <div className="er-field">
              <label>Lớp học còn trống đề xuất*</label>
              <select
                className="er-input"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                disabled={isLoadingMeta}
                required
              >
                <option value="">
                  {isLoadingMeta
                    ? 'Đang tải danh sách lớp...'
                    : availableClasses.length === 0
                      ? 'Hiện chưa có lớp nào còn chỗ trống'
                      : '-- Chọn lớp còn chỗ --'}
                </option>
                {availableClasses.map((c) => {
                  const seatsLeft = Math.max(0, c.maxCapacity - c.currentEnrolled);
                  return (
                    <option key={c.id} value={String(c.id)}>
                      [{c.classCode}] {c.className} — Còn {seatsLeft}/{c.maxCapacity} chỗ ({formatVnd(Number(c.standardTuition || 0))})
                    </option>
                  );
                })}
              </select>
            </div>
          ) : (
            <div className="er-field">
              <label>Khóa học mong muốn (tùy chọn)</label>
              <select
                className="er-input"
                value={desiredCourseId}
                onChange={(e) => setDesiredCourseId(e.target.value)}
                disabled={isLoadingMeta}
              >
                <option value="">-- Để Giáo vụ tư vấn / xác nhận khóa sau --</option>
                {courses.map((crs) => (
                  <option key={crs.id} value={String(crs.id)}>
                    [{crs.courseCode}] {crs.courseName} ({formatVnd(Number(crs.standardTuition || 0))})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Học phí & Ưu đãi */}
          <div className="er-two-col">
            <div className="er-field">
              <label>Ưu đãi / Giảm giá dự kiến (VND)</label>
              <input
                type="number"
                className="er-input"
                min={0}
                step={1}
                placeholder="0"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
              />
            </div>
            <div className="er-tuition-preview">
              <span>Học phí dự kiến sau ưu đãi</span>
              <strong>{originalTuition > 0 ? formatVnd(finalAmount) : 'Chờ chốt theo lớp'}</strong>
            </div>
          </div>

          {/* Ghi nhận đặt cọc / học phí thu trước */}
          <div className="er-deposit-box">
            <label className="er-deposit-toggle">
              <input
                type="checkbox"
                checked={hasDeposit}
                onChange={(e) => setHasDeposit(e.target.checked)}
              />
              <CreditCard size={15} />
              <span>Ghi nhận tiền đặt cọc / học phí thu trước ngay lúc này</span>
            </label>

            {hasDeposit && (
              <div className="er-deposit-fields">
                <div className="er-two-col">
                  <div className="er-field">
                    <label>Số tiền đã thu (VND)*</label>
                    <input
                      type="number"
                      className="er-input"
                      min={1}
                      step={1}
                      placeholder="Ví dụ: 2000000"
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      required={hasDeposit}
                    />
                  </div>
                  <div className="er-field">
                    <label>Phương thức thanh toán*</label>
                    <select
                      className="er-input"
                      value={depositMethod}
                      onChange={(e) => setDepositMethod(e.target.value as PaymentMethod)}
                    >
                      <option value="BANK_TRANSFER">Chuyển khoản Ngân hàng</option>
                      <option value="CASH">Tiền mặt tại Quầy</option>
                    </select>
                  </div>
                </div>
                <div className="er-field">
                  <label>Mã giao dịch / tham chiếu (tùy chọn)</label>
                  <input
                    type="text"
                    className="er-input"
                    placeholder="Ví dụ: VCB12345678"
                    value={depositRef}
                    onChange={(e) => setDepositRef(e.target.value)}
                  />
                </div>
                <p className="er-deposit-hint">
                  Khi Giáo vụ duyệt vào lớp, hệ thống sẽ tự động xuất biên lai chính thức (REC-...) cho khoản tiền này.
                </p>
              </div>
            )}
          </div>

          <div className="er-field">
            <label>Ghi chú bàn giao cho Phòng Giáo vụ</label>
            <textarea
              className="er-input er-textarea"
              placeholder="Ví dụ: Học viên chỉ rảnh tối 2-4-6, ưu tiên cơ sở Q.1..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="er-modal-footer">
            <button
              type="button"
              className="er-btn secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Hủy
            </button>
            <button
              type="submit"
              className="er-btn primary"
              disabled={isSubmitting}
            >
              <Send size={15} />
              <span>
                {isSubmitting
                  ? 'Đang gửi...'
                  : mode === 'PROPOSE_CLASS'
                    ? 'Gửi yêu cầu Giáo vụ duyệt'
                    : 'Chuyển chờ Giáo vụ xếp lớp'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
