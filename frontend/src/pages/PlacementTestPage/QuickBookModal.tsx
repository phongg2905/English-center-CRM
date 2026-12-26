import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  BookOpen,
  User,
  UserPlus,
  AlertCircle,
  Check,
  Search,
  Trash2,
  Plus,
} from 'lucide-react';
import { PlacementTestService } from '../../services/placement-test.service';
import type {
  TestType,
  ShiftSlotAvailability,
  LeadSimple,
  ExaminerAvailabilityResponse,
} from '../../types/placement-test';
import { formatLocalDate } from '../../utils/date';
import './PlacementTestPage.css';

interface QuickBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialDate?: string;
  initialTimeSlot?: string;
  initialRoom?: string;
  initialLeadId?: number;
  preselectedLead?: LeadSimple | null;
  lockLead?: boolean;
  initialTestType?: TestType;
  availabilitySlots?: ShiftSlotAvailability[];
  lockShift?: boolean;
}

interface NewCandidateInput {
  id: string;
  fullName: string;
  phoneNumber: string;
  email: string;
}

export const QuickBookModal: React.FC<QuickBookModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialDate,
  initialTimeSlot,
  initialRoom,
  initialLeadId,
  preselectedLead = null,
  lockLead = false,
  initialTestType,
  availabilitySlots = [],
  lockShift = false,
}) => {
  // Mode: 'select_existing' (Chọn từ Lead có sẵn) vs 'direct_input' (Nhập trực tiếp)
  const [activeTab, setActiveTab] = useState<'select_existing' | 'direct_input'>('select_existing');

  // Existing Leads Mode
  const [leads, setLeads] = useState<LeadSimple[]>([]);
  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);
  const [leadSearchQuery, setLeadSearchQuery] = useState('');
  const [fetchedSlots, setFetchedSlots] = useState<ShiftSlotAvailability[]>([]);

  // Direct Input Mode (Nhập danh sách thí sinh mới trực tiếp)
  const [newCandidates, setNewCandidates] = useState<NewCandidateInput[]>([
    { id: '1', fullName: '', phoneNumber: '', email: '' },
  ]);

  // Shift & Room Settings
  const [testDate, setTestDate] = useState<string>(
    initialDate || formatLocalDate(new Date())
  );
  const [timeSlot, setTimeSlot] = useState<string>(
    initialTimeSlot || '09:00 - 10:30'
  );
  const [room, setRoom] = useState<string>(
    initialRoom || 'Room 101 - Tầng 1'
  );
  const [testType, setTestType] = useState<TestType>('IELTS');
  const [selectedExaminerId, setSelectedExaminerId] = useState<string>('');
  const [examinerAvail, setExaminerAvail] = useState<ExaminerAvailabilityResponse | null>(null);
  const [isLoadingExaminers, setIsLoadingExaminers] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch leads & reset state on modal open
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setSelectedExaminerId('');
      setLeadSearchQuery('');
      setNotes('');
      if (initialTestType) {
        setTestType(initialTestType);
      }
      const targetLeadId = preselectedLead?.id ?? initialLeadId;
      if (targetLeadId) {
        setActiveTab('select_existing');
        setSelectedLeadIds([targetLeadId]);
      } else {
        setSelectedLeadIds([]);
      }
      if (!lockLead) {
        PlacementTestService.getAvailableLeads()
          .then((data) => {
            setLeads(data);
          })
          .catch(() => {});
      }
    }
  }, [isOpen, initialLeadId, preselectedLead?.id, lockLead, initialTestType]);

  // Nếu trang gọi (ví dụ LeadsPage) chưa truyền availabilitySlots thì tự lấy sức chứa thực tế của ngày thi
  useEffect(() => {
    if (!isOpen || !testDate || availabilitySlots.length > 0) return;
    let cancelled = false;
    PlacementTestService.getAvailability(testDate, testDate)
      .then((slots) => {
        if (!cancelled) setFetchedSlots(slots);
      })
      .catch(() => {
        if (!cancelled) setFetchedSlots([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, testDate, availabilitySlots.length]);

  // Kiểm tra tự động Giảng viên rảnh/bận mỗi khi thay đổi Ngày / Ca / Phòng
  useEffect(() => {
    if (!isOpen || !testDate || !timeSlot) return;
    let cancelled = false;
    setIsLoadingExaminers(true);
    PlacementTestService.getAvailableExaminers(testDate, timeSlot, room)
      .then((res) => {
        if (cancelled) return;
        setExaminerAvail(res);
        // Nếu GV đang chọn bỗng bị bận ở ca mới -> reset về Chưa phân công
        if (selectedExaminerId) {
          const stillFree = res.teachers.some(
            (t) => String(t.teacherId) === selectedExaminerId && t.isAvailable
          );
          if (!stillFree) setSelectedExaminerId('');
        }
      })
      .catch(() => {
        if (!cancelled) setExaminerAvail(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingExaminers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, testDate, timeSlot, room]);

  // Update initial fields when changed
  useEffect(() => {
    if (initialDate) setTestDate(initialDate);
    if (initialTimeSlot) setTimeSlot(initialTimeSlot);
    if (initialRoom) setRoom(initialRoom);
  }, [initialDate, initialTimeSlot, initialRoom]);

  // Calculate live capacity for selected date, slot and room
  const effectiveSlots = availabilitySlots.length > 0 ? availabilitySlots : fetchedSlots;
  const matchedSlot = effectiveSlots.find((s) => {
    const sDate = (s.testDate || '').split('T')[0];
    const sRoom = (s.room || '').toLowerCase();
    const targetRoom = (room || '').toLowerCase();
    return sDate === testDate && s.timeSlot === timeSlot && (sRoom.includes(targetRoom) || targetRoom.includes(sRoom));
  });

  const currentBooked = matchedSlot ? matchedSlot.totalBooked : 0;
  const maxCapacity = matchedSlot ? matchedSlot.maxCapacity : 10;
  const availableSeats = Math.max(0, maxCapacity - currentBooked);

  // Candidates count to add
  const candidateCount =
    activeTab === 'select_existing'
      ? selectedLeadIds.length
      : newCandidates.filter((c) => c.fullName.trim() && c.phoneNumber.trim()).length;

  const isOverCapacity = currentBooked + candidateCount > maxCapacity;

  if (!isOpen) return null;

  // Toggle select lead
  const handleToggleLead = (id: number) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllFiltered = () => {
    const filteredIds = filteredLeads.map((l) => l.id);
    setSelectedLeadIds(Array.from(new Set([...selectedLeadIds, ...filteredIds])));
  };

  const handleDeselectAll = () => {
    setSelectedLeadIds([]);
  };

  // Direct Input Row Handlers
  const handleAddCandidateRow = () => {
    setNewCandidates((prev) => [
      ...prev,
      { id: Date.now().toString(), fullName: '', phoneNumber: '', email: '' },
    ]);
  };

  const handleRemoveCandidateRow = (id: string) => {
    if (newCandidates.length <= 1) return;
    setNewCandidates((prev) => prev.filter((c) => c.id !== id));
  };

  const handleUpdateCandidate = (id: string, field: keyof NewCandidateInput, val: string) => {
    setNewCandidates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: val } : c))
    );
  };

  // Filter existing leads list
  const filteredLeads = leads.filter((l) => {
    if (!leadSearchQuery.trim()) return true;
    const q = leadSearchQuery.toLowerCase();
    return (
      l.fullName.toLowerCase().includes(q) ||
      l.phoneNumber.includes(q) ||
      (l.email && l.email.toLowerCase().includes(q))
    );
  });

  // Resolve pinned lead object (từ preselectedLead truyền vào hoặc tìm trong leads)
  const pinnedLeads: LeadSimple[] = selectedLeadIds
    .map((id) => {
      if (preselectedLead && preselectedLead.id === id) return preselectedLead;
      return leads.find((l) => l.id === id) || null;
    })
    .filter(Boolean) as LeadSimple[];

  // Handle Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (candidateCount === 0) {
      setErrorMsg('Vui lòng chọn ít nhất 1 học viên từ danh sách hoặc nhập thông tin thí sinh mới.');
      return;
    }

    if (activeTab === 'direct_input') {
      const validCandidates = newCandidates.filter((c) => c.fullName.trim() && c.phoneNumber.trim());
      for (const candidate of validCandidates) {
        const cleanPhone = candidate.phoneNumber.trim().replace(/\s+/g, '');
        if (!/^0\d{9}$/.test(cleanPhone)) {
          setErrorMsg(`Số điện thoại của "${candidate.fullName}" không hợp lệ (Phải gồm 10 chữ số bắt đầu bằng 0).`);
          return;
        }
      }
    }

    if (isOverCapacity) {
      setErrorMsg(
        `Không thể đặt lịch: Bạn đang thêm ${candidateCount} thí sinh nhưng phòng chỉ còn ${availableSeats} chỗ trống!`
      );
      return;
    }

    try {
      setLoading(true);

      if (activeTab === 'select_existing') {
        // Bulk book for selected leads
        for (const leadId of selectedLeadIds) {
          await PlacementTestService.bookTest({
            leadId,
            testDate,
            timeSlot,
            room,
            testType,
            examinerId: selectedExaminerId ? Number(selectedExaminerId) : null,
            notes: notes.trim() || undefined,
          });
        }
      } else {
        // Direct input: Create lead then book for each candidate
        const validCandidates = newCandidates.filter((c) => c.fullName.trim() && c.phoneNumber.trim());
        for (const candidate of validCandidates) {
          const cleanPhone = candidate.phoneNumber.trim().replace(/\s+/g, '');
          // 1. Create lead
          const createdLead = await PlacementTestService.createLead({
            fullName: candidate.fullName.trim(),
            phoneNumber: cleanPhone,
            email: candidate.email.trim() || undefined,
            interest: testType,
          });

          // 2. Book test for this newly created lead
          await PlacementTestService.bookTest({
            leadId: createdLead.id,
            testDate,
            timeSlot,
            room,
            testType,
            examinerId: selectedExaminerId ? Number(selectedExaminerId) : null,
            notes: notes.trim() || undefined,
          });
        }
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      const serverMessage = err.response?.data?.message || err.message || 'Lỗi khi đặt lịch ca thi.';
      setErrorMsg(serverMessage);
    } finally {
      setLoading(false);
    }
  };

  return createPortal(
    <div className="pt-modal-backdrop" style={{ zIndex: 1250 }} onClick={onClose}>
      <div className="pt-modal-dialog" style={{ maxWidth: '680px' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="pt-modal-header">
          <h3 className="pt-modal-title">
            <Calendar size={20} color="var(--color-primary-royal)" />
            {lockLead
              ? 'Đặt Lịch Thi Placement Test'
              : lockShift
                ? 'Thêm Thí Sinh Vào Ca Thi Đã Chọn'
                : 'Đặt Lịch Hẹn & Quản Lý Ca Thi'}
          </h3>
          <button className="pt-modal-close-btn" onClick={onClose} aria-label="Đóng">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit}>
          <div className="pt-modal-body">
            {errorMsg && (
              <div className="pt-toast-banner error">
                <AlertCircle size={18} />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Lock Shift Banner */}
            {lockShift && (
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(37,99,235,0.08), rgba(99,102,241,0.08))',
                  border: '1px solid rgba(37,99,235,0.25)',
                  borderRadius: '10px',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  color: '#1e40af',
                  fontSize: '13px',
                }}
              >
                <Calendar size={18} />
                <div>
                  <div>Đang thêm thí sinh vào ca: <strong>{timeSlot}</strong> • <strong>{room}</strong> ngày <strong>{testDate}</strong></div>
                  <div style={{ fontSize: '11.5px', color: '#475569', marginTop: '2px' }}>
                    Sức chứa hiện tại: <strong>{currentBooked}/{maxCapacity}</strong> thí sinh • Còn trống <strong>{availableSeats}</strong> chỗ
                  </div>
                </div>
              </div>
            )}

            {/* Pinned candidate card when booking directly for a specific Lead */}
            {lockLead && pinnedLeads[0] ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '10px',
                  background: '#eef2ff',
                  border: '1px solid #c7d2fe',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: '#4f46e5',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <User size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#4338ca' }}>
                      Đang đặt lịch kiểm tra đầu vào cho học viên
                    </div>
                    <div style={{ fontSize: '14.5px', fontWeight: 800, color: '#0f172a' }}>
                      {pinnedLeads[0].fullName}
                    </div>
                    <div style={{ fontSize: '12px', color: '#475569' }}>
                      📞 {pinnedLeads[0].phoneNumber}
                      {pinnedLeads[0].email ? ` • ${pinnedLeads[0].email}` : ''}
                    </div>
                  </div>
                </div>
                {pinnedLeads[0].targetSubject && (
                  <span
                    style={{
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '4px 10px',
                      borderRadius: '999px',
                      background: '#ffffff',
                      border: '1px solid #c7d2fe',
                      color: '#4338ca',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {pinnedLeads[0].targetSubject}
                  </span>
                )}
              </div>
            ) : (
              <>
                {/* Mode Selector Tabs */}
                <div style={{ display: 'flex', gap: '8px', padding: '4px', background: '#f1f5f9', borderRadius: '10px' }}>
                  <button
                    type="button"
                    className={`pt-view-toggle-btn ${activeTab === 'select_existing' ? 'active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setActiveTab('select_existing')}
                  >
                    <User size={15} />
                    Chọn từ danh sách Lead ({selectedLeadIds.length} đã chọn)
                  </button>
                  <button
                    type="button"
                    className={`pt-view-toggle-btn ${activeTab === 'direct_input' ? 'active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setActiveTab('direct_input')}
                  >
                    <UserPlus size={15} />
                    Nhập trực tiếp thí sinh mới
                  </button>
                </div>

                {/* Selected Leads pinned chips (luôn thấy rõ học viên đã chọn sẵn từ route ?bookLeadId=...) */}
                {activeTab === 'select_existing' && pinnedLeads.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 10px',
                      borderRadius: '10px',
                      background: '#eef2ff',
                      border: '1px solid #c7d2fe',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ fontWeight: 700, color: '#4338ca', marginRight: '2px' }}>Đã chọn:</span>
                    {pinnedLeads.map((lead) => (
                      <span
                        key={lead.id}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '3px 8px',
                          borderRadius: '999px',
                          background: '#ffffff',
                          border: '1px solid #c7d2fe',
                          color: '#1e293b',
                          fontWeight: 600,
                        }}
                      >
                        {lead.fullName} ({lead.phoneNumber})
                        <button
                          type="button"
                          onClick={() => handleToggleLead(lead.id)}
                          aria-label={`Bỏ chọn ${lead.fullName}`}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: '#64748b',
                            cursor: 'pointer',
                            padding: 0,
                            display: 'inline-flex',
                          }}
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* TAB 1: SELECT EXISTING LEADS (MULTI-SELECT) */}
                {activeTab === 'select_existing' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' }}>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <Search size={14} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                        <input
                          type="text"
                          className="pt-form-input"
                          style={{ paddingLeft: '32px', height: '36px', fontSize: '13px' }}
                          placeholder="Tìm kiếm Lead theo tên hoặc số điện thoại..."
                          value={leadSearchQuery}
                          onChange={(e) => setLeadSearchQuery(e.target.value)}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          className="pt-date-pill"
                          style={{ fontSize: '11px', padding: '4px 8px' }}
                          onClick={handleSelectAllFiltered}
                        >
                          Chọn tất cả
                        </button>
                        <button
                          type="button"
                          className="pt-date-pill"
                          style={{ fontSize: '11px', padding: '4px 8px' }}
                          onClick={handleDeselectAll}
                        >
                          Bỏ chọn
                        </button>
                      </div>
                    </div>

                    {/* Scrollable Lead List */}
                    <div
                      style={{
                        maxHeight: '180px',
                        overflowY: 'auto',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        background: '#f8fafc',
                      }}
                    >
                      {filteredLeads.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '16px', color: '#94a3b8', fontSize: '12.5px' }}>
                          Không tìm thấy Lead nào phù hợp.
                        </div>
                      ) : (
                        filteredLeads.map((lead) => {
                          const isChecked = selectedLeadIds.includes(lead.id);
                          return (
                            <label
                              key={lead.id}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                padding: '8px 12px',
                                borderRadius: '8px',
                                background: isChecked ? 'rgba(124, 58, 237, 0.08)' : '#fff',
                                border: `1px solid ${isChecked ? 'rgba(124, 58, 237, 0.3)' : '#e2e8f0'}`,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => handleToggleLead(lead.id)}
                                style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: 'var(--color-primary-royal)' }}
                              />
                              <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                  <strong style={{ fontSize: '13px', color: 'var(--text-heading)' }}>{lead.fullName}</strong>
                                  <span style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginLeft: '8px' }}>
                                    📞 {lead.phoneNumber}
                                  </span>
                                </div>
                                <span style={{ fontSize: '11px', padding: '2px 8px', borderRadius: '12px', background: '#f1f5f9', color: '#475569', fontWeight: 600 }}>
                                  {lead.targetSubject || lead.status}
                                </span>
                              </div>
                            </label>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 2: DIRECT INPUT NEW CANDIDATES */}
                {activeTab === 'direct_input' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ fontSize: '12.5px', color: '#64748b' }}>
                      Nhập thông tin thí sinh mới trực tiếp. Hệ thống sẽ tự động tạo hồ sơ Lead và xếp vào ca thi:
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '200px', overflowY: 'auto' }}>
                      {newCandidates.map((c, idx) => (
                        <div
                          key={c.id}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1.2fr 1fr 1fr auto',
                            gap: '8px',
                            alignItems: 'center',
                            padding: '8px',
                            borderRadius: '8px',
                            background: '#f8fafc',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <input
                            type="text"
                            className="pt-form-input"
                            style={{ height: '34px', fontSize: '12.5px' }}
                            placeholder={`Họ và tên thí sinh #${idx + 1} *`}
                            value={c.fullName}
                            onChange={(e) => handleUpdateCandidate(c.id, 'fullName', e.target.value)}
                            required={idx === 0}
                          />
                          <input
                            type="text"
                            className="pt-form-input"
                            style={{ height: '34px', fontSize: '12.5px' }}
                            placeholder="SĐT 10 số *"
                            value={c.phoneNumber}
                            onChange={(e) => handleUpdateCandidate(c.id, 'phoneNumber', e.target.value)}
                            required={idx === 0}
                          />
                          <input
                            type="email"
                            className="pt-form-input"
                            style={{ height: '34px', fontSize: '12.5px' }}
                            placeholder="Email (tùy chọn)"
                            value={c.email}
                            onChange={(e) => handleUpdateCandidate(c.id, 'email', e.target.value)}
                          />
                          {newCandidates.length > 1 && (
                            <button
                              type="button"
                              className="pt-modal-close-btn"
                              style={{ color: '#dc2626' }}
                              onClick={() => handleRemoveCandidateRow(c.id)}
                              title="Xóa dòng thí sinh này"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      className="pt-btn-add-shift"
                      style={{ alignSelf: 'flex-start', padding: '6px 12px' }}
                      onClick={handleAddCandidateRow}
                    >
                      <Plus size={13} /> Thêm người nữa vào ca này
                    </button>
                  </div>
                )}
              </>
            )}

            {/* Shift & Room Settings */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="pt-form-group">
                <label className="pt-form-label">
                  <Calendar size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  Ngày Thi<span className="req">*</span> {lockShift && <span style={{ fontSize: '11px', color: '#64748b' }}>(Cố định)</span>}
                </label>
                <input
                  type="date"
                  className="pt-form-input"
                  value={testDate}
                  onChange={(e) => setTestDate(e.target.value)}
                  disabled={lockShift}
                  style={lockShift ? { background: '#f8fafc', cursor: 'not-allowed' } : undefined}
                  required
                />
              </div>

              <div className="pt-form-group">
                <label className="pt-form-label">
                  <Clock size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  Khung Giờ (Ca Thi)<span className="req">*</span> {lockShift && <span style={{ fontSize: '11px', color: '#64748b' }}>(Cố định)</span>}
                </label>
                <select
                  className="pt-form-select"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  disabled={lockShift}
                  style={lockShift ? { background: '#f8fafc', cursor: 'not-allowed' } : undefined}
                  required
                >
                  <option value="09:00 - 10:30">09:00 - 10:30 (Ca Sáng)</option>
                  <option value="14:00 - 15:30">14:00 - 15:30 (Ca Chiều 1)</option>
                  <option value="14:30 - 16:00">14:30 - 16:00 (Ca Chiều 2)</option>
                  <option value="18:00 - 19:30">18:00 - 19:30 (Ca Tối)</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="pt-form-group">
                <label className="pt-form-label">
                  <MapPin size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  Phòng Thi & Campus<span className="req">*</span> {lockShift && <span style={{ fontSize: '11px', color: '#64748b' }}>(Cố định)</span>}
                </label>
                <select
                  className="pt-form-select"
                  value={room}
                  onChange={(e) => setRoom(e.target.value)}
                  disabled={lockShift}
                  style={lockShift ? { background: '#f8fafc', cursor: 'not-allowed' } : undefined}
                  required
                >
                  <option value="Room 101 - Tầng 1">Room 101 - Tầng 1</option>
                  <option value="Room 102 - Tầng 1">Room 102 - Tầng 1</option>
                  <option value="Room 201 - Tầng 2">Room 201 - Tầng 2</option>
                  <option value="Phòng Lab 201">Phòng Lab 201 (Cơ sở Q.1)</option>
                  <option value="Phòng Lab 101">Phòng Lab 101 (Cơ sở Bình Thạnh)</option>
                </select>
              </div>

              <div className="pt-form-group">
                <label className="pt-form-label">
                  <BookOpen size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  Loại Bài Thi<span className="req">*</span>
                </label>
                <select
                  className="pt-form-select"
                  value={testType}
                  onChange={(e) => setTestType(e.target.value as TestType)}
                  required
                >
                  <option value="IELTS">IELTS Placement Test (4 kỹ năng)</option>
                  <option value="TOEIC">TOEIC Placement Test</option>
                  <option value="GENERAL">Cambridge / Giao Tiếp (GENERAL)</option>
                </select>
              </div>
            </div>

            {/* Phân công Giảng viên chấm thi (Kiểm tra trùng lịch dạy tự động) */}
            <div className="pt-form-group">
              <label className="pt-form-label" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>
                  <User size={13} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle' }} />
                  Giảng Viên Test Đầu Vào (Tùy chọn)
                </span>
                {examinerAvail && (
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 700,
                      color: examinerAvail.allBusy ? '#d97706' : '#059669',
                    }}
                  >
                    {isLoadingExaminers
                      ? 'Đang check lịch dạy...'
                      : examinerAvail.allBusy
                        ? '⚠ 0 GV rảnh ca này'
                        : `✓ ${examinerAvail.availableCount}/${examinerAvail.teachers.length} GV rảnh`}
                  </span>
                )}
              </label>

              <select
                className="pt-form-select"
                value={selectedExaminerId}
                onChange={(e) => setSelectedExaminerId(e.target.value)}
                disabled={isLoadingExaminers}
              >
                <option value="">-- Chưa phân công (Giáo vụ trực tiếp / Xếp sau) --</option>
                {(examinerAvail?.teachers || []).map((t) => (
                  <option
                    key={t.teacherId}
                    value={String(t.teacherId)}
                    disabled={!t.isAvailable}
                  >
                    {t.isAvailable
                      ? `🟢 ${t.fullName} (Rảnh · ${t.weeklyTestsCount} bài tuần này)`
                      : `🔴 ${t.fullName} — ${t.conflictReason}`}
                  </option>
                ))}
              </select>

              {examinerAvail?.allBusy && (
                <div
                  style={{
                    marginTop: '6px',
                    padding: '10px 12px',
                    borderRadius: '8px',
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    color: '#92400e',
                    fontSize: '12px',
                    lineHeight: 1.45,
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                    Toàn bộ giảng viên đang bận dạy vào ca {timeSlot} ngày {testDate}.
                  </div>
                  <div>
                    Bạn có thể giữ nguyên để <strong>Giáo vụ trực tiếp tổ chức / phân công sau</strong>
                    {!lockShift && examinerAvail.suggestedSlots.length > 0
                      ? ', hoặc bấm chọn nhanh khung giờ còn GV rảnh:'
                      : '.'}
                  </div>
                  {!lockShift && examinerAvail.suggestedSlots.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                      {examinerAvail.suggestedSlots.map((slot) => (
                        <button
                          key={`${slot.date}-${slot.timeSlot}`}
                          type="button"
                          onClick={() => {
                            setTestDate(slot.date);
                            setTimeSlot(slot.timeSlot);
                          }}
                          style={{
                            padding: '4px 9px',
                            borderRadius: '6px',
                            border: '1px solid #f59e0b',
                            background: '#ffffff',
                            color: '#92400e',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {slot.date.split('-').reverse().join('/')} · {slot.timeSlot} ({slot.availableTeachersCount} GV rảnh)
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Live Room Capacity Preview */}
            <div
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: isOverCapacity ? 'rgba(239, 68, 68, 0.08)' : 'rgba(16, 185, 129, 0.08)',
                border: `1px solid ${isOverCapacity ? 'rgba(239, 68, 68, 0.3)' : 'rgba(16, 185, 129, 0.3)'}`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 700, color: isOverCapacity ? '#dc2626' : '#059669' }}>
                  {isOverCapacity ? '⚠️ VƯỢT QUÁ SỨC CHỨA PHÒNG THI' : '✓ SỨC CHỨA KHẢ DỤNG'}
                </span>
                <span style={{ fontSize: '12px', fontWeight: 800 }}>
                  Hiện có: {currentBooked} / {maxCapacity} | Sắp thêm: +{candidateCount} bạn (Còn lại: {Math.max(0, availableSeats - candidateCount)} chỗ)
                </span>
              </div>
              <div className="pt-capacity-bar-track">
                <div
                  className={`pt-capacity-bar-fill ${isOverCapacity ? 'full' : currentBooked + candidateCount >= 7 ? 'warning' : 'normal'}`}
                  style={{ width: `${Math.min(100, ((currentBooked + candidateCount) / maxCapacity) * 100)}%` }}
                />
              </div>
              {isOverCapacity && (
                <div style={{ fontSize: '11.5px', color: '#dc2626', marginTop: '6px', fontWeight: 600 }}>
                  Phòng thi này chỉ còn {availableSeats} chỗ trống. Vui lòng giảm số người hoặc chọn ca/phòng khác!
                </div>
              )}
            </div>

            {/* Notes */}
            <div className="pt-form-group">
              <label className="pt-form-label">Ghi Chú Chung</label>
              <textarea
                className="pt-form-textarea"
                style={{ minHeight: '60px' }}
                placeholder="Ghi chú đặc biệt cho ca thi này..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="pt-modal-footer">
            <button
              type="button"
              className="pt-btn-touch"
              style={{ background: '#e2e8f0', color: '#475569' }}
              onClick={onClose}
              disabled={loading}
            >
              Hủy Bỏ
            </button>
            <button
              type="submit"
              className="pt-btn-touch pt-btn-present active"
              style={{ padding: '8px 20px', fontSize: '13px' }}
              disabled={loading || candidateCount === 0 || isOverCapacity}
            >
              {loading ? (
                'Đang Xử Lý...'
              ) : (
                <>
                  <Check size={16} />
                  {lockShift ? 'Xác Nhận Thêm Vào Ca' : 'Xác Nhận Đặt Lịch'}{' '}
                  {candidateCount > 0 ? `(${candidateCount} Thí Sinh)` : ''}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};
