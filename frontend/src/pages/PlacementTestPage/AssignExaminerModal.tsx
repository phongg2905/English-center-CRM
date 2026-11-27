import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  UserCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Calendar,
  MapPin,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { PlacementTestService } from '../../services/placement-test.service';
import type {
  PlacementTestWithDetails,
  ExaminerAvailabilityResponse,
} from '../../types/placement-test';

interface AssignExaminerModalProps {
  isOpen: boolean;
  test: PlacementTestWithDetails | null;
  onClose: () => void;
  onAssigned: () => void;
}

const formatShortDate = (iso?: string) => {
  if (!iso) return '—';
  const [y, m, d] = iso.split('T')[0].split('-');
  return `${d}/${m}/${y}`;
};

export const AssignExaminerModal: React.FC<AssignExaminerModalProps> = ({
  isOpen,
  test,
  onClose,
  onAssigned,
}) => {
  const [availability, setAvailability] = useState<ExaminerAvailabilityResponse | null>(null);
  const [selectedExaminerId, setSelectedExaminerId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !test) return;
    setErrorMsg(null);
    setSelectedExaminerId(test.examinerId ?? null);
    setIsLoading(true);

    const testDate = (test.testDate || '').split('T')[0];
    PlacementTestService.getAvailableExaminers(
      testDate,
      test.timeSlot,
      test.room || undefined,
      test.id
    )
      .then((res) => setAvailability(res))
      .catch((err) => {
        setErrorMsg(err?.response?.data?.message || 'Không thể kiểm tra lịch rảnh giảng viên.');
      })
      .finally(() => setIsLoading(false));
  }, [isOpen, test]);

  if (!isOpen || !test) return null;

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setErrorMsg(null);
      await PlacementTestService.assignExaminer(test.id, selectedExaminerId);
      onAssigned();
      onClose();
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || 'Không thể lưu phân công giảng viên.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div className="pt-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="pt-modal-dialog"
        style={{ maxWidth: '580px', width: '94vw' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-modal-header">
          <h3 className="pt-modal-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserCheck size={18} color="#4f46e5" />
            Phân Công Giảng Viên Test Đầu Vào
          </h3>
          <button type="button" className="pt-modal-close-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        <div className="pt-modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* Thông tin ca thi */}
          <div
            style={{
              padding: '10px 14px',
              borderRadius: '10px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              fontSize: '12.5px',
              color: '#334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '13.5px' }}>
              Thí sinh: {test.leadFullName} ({test.testType})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', color: '#64748b' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Calendar size={12} /> {formatShortDate(test.testDate)}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <Clock size={12} /> {test.timeSlot}
              </span>
              {test.room && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={12} /> {test.room}
                </span>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="pt-toast-banner error">
              <AlertTriangle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Cảnh báo nếu TẤT CẢ giảng viên đều bận */}
          {availability?.allBusy && (
            <div
              style={{
                padding: '11px 14px',
                borderRadius: '10px',
                background: '#fffbeb',
                border: '1px solid #fde68a',
                color: '#92400e',
                fontSize: '12.5px',
                lineHeight: 1.5,
              }}
            >
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                <ShieldAlert size={15} color="#d97706" />
                Toàn bộ giảng viên đang bận dạy hoặc coi thi ở khung giờ này!
              </div>
              <div>
                Bạn có thể chọn <strong>Giáo vụ trực tiếp / Chờ phân công</strong> bên dưới để không bị gián đoạn ca thi, hoặc báo Sales dời thí sinh sang các khung giờ còn GV rảnh:
              </div>
              {availability.suggestedSlots.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                  {availability.suggestedSlots.map((slot) => (
                    <span
                      key={`${slot.date}-${slot.timeSlot}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: '#ffffff',
                        border: '1px solid #fcd34d',
                        color: '#78350f',
                        fontSize: '11.5px',
                        fontWeight: 600,
                      }}
                    >
                      <Sparkles size={11} color="#d97706" />
                      {formatShortDate(slot.date)} · {slot.timeSlot} ({slot.availableTeachersCount} GV rảnh)
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Danh sách lựa chọn */}
          {isLoading ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#64748b', fontSize: '13px' }}>
              Đang kiểm tra lịch dạy & lịch coi thi của toàn bộ giảng viên...
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
              {/* Fallback option: Giáo vụ trực tiếp */}
              <div
                onClick={() => setSelectedExaminerId(null)}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: `1.5px solid ${selectedExaminerId === null ? '#4f46e5' : '#e2e8f0'}`,
                  background: selectedExaminerId === null ? '#eef2ff' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>
                    Giáo vụ trực tiếp / Chờ phân công GV
                  </div>
                  <div style={{ fontSize: '11.5px', color: '#64748b' }}>
                    Giáo vụ trông thi 3 kỹ năng hoặc tự chấm/phân công giám khảo hỗ trợ sau
                  </div>
                </div>
                {selectedExaminerId === null && <CheckCircle2 size={17} color="#4f46e5" />}
              </div>

              {/* Danh sách Giảng viên kèm trạng thái Rảnh / Bận */}
              {(availability?.teachers || []).map((teacher) => {
                const isSelected = selectedExaminerId === teacher.teacherId;
                const isDisabled = !teacher.isAvailable;

                return (
                  <div
                    key={teacher.teacherId}
                    onClick={() => {
                      if (!isDisabled) setSelectedExaminerId(teacher.teacherId);
                    }}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: `1.5px solid ${
                        isSelected ? '#4f46e5' : isDisabled ? '#f1f5f9' : '#e2e8f0'
                      }`,
                      background: isSelected ? '#eef2ff' : isDisabled ? '#f8fafc' : '#ffffff',
                      opacity: isDisabled ? 0.65 : 1,
                      cursor: isDisabled ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{teacher.fullName}</span>
                        {teacher.isAvailable ? (
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: '999px',
                              background: '#ecfdf5',
                              color: '#059669',
                              border: '1px solid #a7f3d0',
                            }}
                          >
                            Rảnh
                          </span>
                        ) : (
                          <span
                            style={{
                              fontSize: '10.5px',
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: '999px',
                              background: '#fef2f2',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
                            }}
                          >
                            Trùng lịch
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '11.5px', color: isDisabled ? '#dc2626' : '#64748b', marginTop: '2px' }}>
                        {isDisabled
                          ? teacher.conflictReason
                          : `Đang phụ trách ${teacher.weeklyTestsCount} bài test trong tuần`}
                      </div>
                    </div>

                    {isSelected && <CheckCircle2 size={17} color="#4f46e5" />}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-modal-footer">
          <button
            type="button"
            className="pt-btn-touch"
            style={{ background: '#f1f5f9', color: '#475569' }}
            onClick={onClose}
            disabled={isSaving}
          >
            Đóng
          </button>
          <button
            type="button"
            className="pt-btn-touch pt-btn-present active"
            style={{ padding: '8px 18px', fontSize: '13px' }}
            onClick={handleSave}
            disabled={isSaving || isLoading}
          >
            {isSaving ? 'Đang lưu...' : 'Lưu Phân Công'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
