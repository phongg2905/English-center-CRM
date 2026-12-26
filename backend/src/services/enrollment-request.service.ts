import { query, withTransaction } from '../database/pool.js';
import { EnrollmentRequestRepository } from '../repositories/enrollment-request.repository.js';
import { EnrollmentRepository } from '../repositories/enrollment.repository.js';
import { ClassRepository } from '../repositories/class.repository.js';
import { CourseRepository } from '../repositories/course.repository.js';
import { LeadRepository } from '../repositories/lead.repository.js';
import type {
  ApproveEnrollmentRequestDto,
  CreateEnrollmentRequestDto,
  EnrollmentRequestSummary,
  EnrollmentRequestWithDetails,
  EnrollmentWithDetails,
  PaymentMethod,
  PaymentReceipt,
  Student,
} from '../types/academic.types.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

export class EnrollmentRequestService {
  static async listRequests(filter: {
    status?: string;
    requestedClassId?: number;
    consultantId?: number;
    search?: string;
  }): Promise<{
    requests: EnrollmentRequestWithDetails[];
    summary: EnrollmentRequestSummary;
  }> {
    const [requests, summary] = await Promise.all([
      EnrollmentRequestRepository.list(filter),
      EnrollmentRequestRepository.getSummary(filter.consultantId),
    ]);
    return { requests, summary };
  }

  static async submitRequest(
    dto: CreateEnrollmentRequestDto,
    consultantId: number
  ): Promise<EnrollmentRequestWithDetails> {
    const depositAmount = Number(dto.depositAmount || 0);
    if (!Number.isFinite(depositAmount) || depositAmount < 0) {
      throw AppError.badRequest('Số tiền đặt cọc/học phí phải là số không âm hợp lệ');
    }

    let depositPaymentMethod: PaymentMethod | null = null;
    if (depositAmount > 0) {
      if (
        !dto.depositPaymentMethod ||
        !['CASH', 'BANK_TRANSFER'].includes(dto.depositPaymentMethod)
      ) {
        throw AppError.badRequest(
          "Khi ghi nhận tiền đặt cọc/học phí, vui lòng chọn phương thức 'CASH' hoặc 'BANK_TRANSFER'"
        );
      }
      depositPaymentMethod = dto.depositPaymentMethod;
    }

    const discountAmount = Number(dto.discountAmount || 0);
    if (!Number.isFinite(discountAmount) || discountAmount < 0) {
      throw AppError.badRequest('Số tiền ưu đãi/giảm giá phải là số không âm hợp lệ');
    }

    return withTransaction(async () => {
      // 1. Xác định hoặc tạo hồ sơ học viên (students)
      let student: Student | null = null;
      let resolvedLeadId: number | null = dto.leadId ?? null;

      if (dto.studentId) {
        student = await EnrollmentRepository.findStudentById(dto.studentId);
        if (!student) {
          throw AppError.notFound(`Không tìm thấy học viên với ID = ${dto.studentId}`);
        }
        resolvedLeadId = student.leadId;
      } else if (dto.leadId) {
        const lead = await LeadRepository.findById(dto.leadId);
        if (!lead) {
          throw AppError.notFound(`Không tìm thấy khách hàng tiềm năng (Lead) với ID = ${dto.leadId}`);
        }
        if (lead.pipelineStage === 'LOST') {
          throw AppError.badRequest(
            `Khách hàng "${lead.fullName}" đã ở trạng thái Ngưng theo dõi (LOST), không thể chuyển sang đăng ký nhập học.`
          );
        }

        student = await EnrollmentRepository.findStudentByLeadId(dto.leadId);
        if (!student) {
          const existingByPhone = await EnrollmentRepository.findStudentByPhone(lead.phoneNumber);
          if (existingByPhone) {
            student = existingByPhone;
          } else {
            const studentCode = await EnrollmentRepository.generateNextStudentCode();
            student = await EnrollmentRepository.createStudent({
              studentCode,
              leadId: dto.leadId,
              fullName: dto.candidateInfo?.fullName || lead.fullName,
              phoneNumber: dto.candidateInfo?.phoneNumber || lead.phoneNumber,
              email: dto.candidateInfo?.email || lead.email,
              dateOfBirth: dto.candidateInfo?.dateOfBirth,
              address: dto.candidateInfo?.address,
              emergencyContactName: dto.candidateInfo?.emergencyContactName,
              emergencyContactPhone: dto.candidateInfo?.emergencyContactPhone,
            });
          }
        }

        // Đồng bộ trạng thái Lead -> ENROLLED (xác nhận nhập học)
        if (lead.pipelineStage !== 'ENROLLED') {
          await EnrollmentRepository.updateLeadToEnrolled(dto.leadId);
        }
      } else if (dto.candidateInfo?.fullName && dto.candidateInfo?.phoneNumber) {
        const existingByPhone = await EnrollmentRepository.findStudentByPhone(
          dto.candidateInfo.phoneNumber.trim()
        );
        if (existingByPhone) {
          student = existingByPhone;
        } else {
          const studentCode = await EnrollmentRepository.generateNextStudentCode();
          student = await EnrollmentRepository.createStudent({
            studentCode,
            fullName: dto.candidateInfo.fullName,
            phoneNumber: dto.candidateInfo.phoneNumber,
            email: dto.candidateInfo.email,
            dateOfBirth: dto.candidateInfo.dateOfBirth,
            address: dto.candidateInfo.address,
            emergencyContactName: dto.candidateInfo.emergencyContactName,
            emergencyContactPhone: dto.candidateInfo.emergencyContactPhone,
          });
        }
      } else {
        throw AppError.badRequest('Cần cung cấp leadId, studentId hoặc thông tin học viên');
      }

      // 2. Chặn trùng yêu cầu đang mở
      const activeReq = await EnrollmentRequestRepository.findActiveByStudentId(student.id);
      if (activeReq) {
        throw AppError.conflict(
          `Học viên "${student.fullName}" (${student.studentCode}) đang có một yêu cầu đăng ký nhập học chờ Giáo vụ xử lý (#${activeReq.id}).`
        );
      }

      // 3. Kiểm tra lớp đề xuất (nếu tư vấn viên đã chọn lớp) hoặc khóa mong muốn
      let requestedClassId: number | null = dto.requestedClassId ? Number(dto.requestedClassId) : null;
      let desiredCourseId: number | null = dto.desiredCourseId ? Number(dto.desiredCourseId) : null;
      let originalTuition = 0;

      if (requestedClassId) {
        const cls = await ClassRepository.findByIdForUpdate(requestedClassId);
        if (!cls) {
          throw AppError.notFound(`Không tìm thấy lớp học với ID = ${requestedClassId}`);
        }
        if (cls.status === 'COMPLETED') {
          throw AppError.badRequest('Lớp học đã kết thúc, không thể gửi yêu cầu vào lớp này');
        }
        if (cls.isFull || cls.currentEnrolled >= cls.maxCapacity || cls.status === 'FULL') {
          throw AppError.conflict(
            `Lớp '${cls.classCode}' đã đạt sĩ số tối đa (${cls.currentEnrolled}/${cls.maxCapacity}). Vui lòng chọn lớp khác còn chỗ hoặc chọn "Chưa chọn lớp (Giáo vụ xếp sau)".`
          );
        }
        const existingEnrollment = await EnrollmentRepository.findEnrollmentByStudentAndClass(
          student.id,
          cls.id
        );
        if (existingEnrollment && existingEnrollment.status === 'ENROLLED') {
          throw AppError.conflict(
            `Học viên "${student.fullName}" đã có mặt trong lớp '${cls.classCode}'.`
          );
        }

        desiredCourseId = cls.courseId;
        originalTuition = cls.standardTuition;
      } else if (desiredCourseId) {
        const course = await CourseRepository.findById(desiredCourseId);
        if (course) {
          originalTuition = course.standardTuition;
        }
      }

      const finalAmount = Math.max(0, originalTuition - discountAmount);
      const status = requestedClassId ? 'PENDING_APPROVAL' : 'AWAITING_PLACEMENT';

      const created = await EnrollmentRequestRepository.create({
        studentId: student.id,
        leadId: resolvedLeadId,
        desiredCourseId,
        requestedClassId,
        consultantId,
        originalTuition,
        discountAmount,
        finalAmount,
        depositAmount,
        depositPaymentMethod,
        depositTransactionRef: depositAmount > 0 ? dto.depositTransactionRef?.trim() || null : null,
        depositReceiverId: depositAmount > 0 ? consultantId : null,
        depositPaidAt: depositAmount > 0 ? new Date().toISOString() : null,
        status,
        notes: dto.notes?.trim() || null,
      });

      // Ghi log timeline nếu gắn Lead
      if (resolvedLeadId) {
        const noteText = requestedClassId
          ? `Đã chuyển sang mục Đăng ký nhập học & gửi yêu cầu xếp lớp [${created.requestedClassCode}] chờ Giáo vụ duyệt`
          : `Đã chuyển sang mục Đăng ký nhập học (chờ Giáo vụ xếp lớp sau)`;
        const depositText =
          depositAmount > 0
            ? ` • Đặt cọc/thu trước: ${depositAmount.toLocaleString('vi-VN')} đ (${depositPaymentMethod === 'BANK_TRANSFER' ? 'Chuyển khoản' : 'Tiền mặt'})`
            : '';
        await query(
          `INSERT INTO interaction_logs (lead_id, user_id, interaction_type, potential_level, content)
           VALUES ($1, $2, 'SYSTEM_NOTE', 'HOT', $3)`,
          [resolvedLeadId, consultantId, noteText + depositText]
        );
      }

      logger.info(
        `Đã tạo yêu cầu đăng ký nhập học #${created.id} (${status}) cho ${student.studentCode}`
      );
      return created;
    });
  }

  static async approveRequest(
    requestId: number,
    dto: ApproveEnrollmentRequestDto,
    reviewerId: number
  ): Promise<{
    request: EnrollmentRequestWithDetails;
    enrollment: EnrollmentWithDetails;
    receipt: PaymentReceipt | null;
  }> {
    return withTransaction(async () => {
      const rawReq = await EnrollmentRequestRepository.findByIdForUpdate(requestId);
      if (!rawReq) {
        throw AppError.notFound(`Không tìm thấy yêu cầu đăng ký nhập học #${requestId}`);
      }
      if (!['PENDING_APPROVAL', 'AWAITING_PLACEMENT'].includes(rawReq.status)) {
        throw AppError.badRequest(
          `Yêu cầu #${requestId} đã được xử lý trước đó (trạng thái: ${rawReq.status}).`
        );
      }

      const targetClassId = Number(dto.classId || rawReq.requested_class_id || 0);
      if (!targetClassId) {
        throw AppError.badRequest('Vui lòng chọn lớp học còn chỗ để xác nhận xếp lớp cho học viên.');
      }

      // Khóa dòng lớp học chống Overbooking
      const cls = await ClassRepository.findByIdForUpdate(targetClassId);
      if (!cls) {
        throw AppError.notFound(`Không tìm thấy lớp học với ID = ${targetClassId}`);
      }
      if (cls.status === 'COMPLETED') {
        throw AppError.badRequest('Lớp học đã kết thúc, không thể xếp học viên vào');
      }
      if (cls.isFull || cls.currentEnrolled >= cls.maxCapacity || cls.status === 'FULL') {
        throw AppError.conflict(
          `Lớp '${cls.classCode}' đã đạt sĩ số tối đa (${cls.currentEnrolled}/${cls.maxCapacity}). Vui lòng chọn lớp khác còn chỗ.`
        );
      }

      const studentId = Number(rawReq.student_id);
      const existingEnrollment = await EnrollmentRepository.findEnrollmentByStudentAndClass(
        studentId,
        cls.id
      );
      if (existingEnrollment && existingEnrollment.status === 'ENROLLED') {
        throw AppError.conflict(`Học viên đã đang theo học ở lớp '${cls.classCode}'.`);
      }

      const originalTuition = cls.standardTuition;
      const discountAmount = Math.max(
        0,
        dto.discountAmount !== undefined ? Number(dto.discountAmount) : Number(rawReq.discount_amount || 0)
      );
      const finalAmount = Math.max(0, originalTuition - discountAmount);
      const depositAmount = Number(rawReq.deposit_amount || 0);

      // Tạo hồ sơ ghi danh chính thức (enrollments)
      const enrollment = await EnrollmentRepository.createEnrollment({
        studentId,
        classId: cls.id,
        consultantId: rawReq.consultant_id ? Number(rawReq.consultant_id) : reviewerId,
        originalTuition,
        discountAmount,
        finalAmount,
        notes: dto.notes?.trim() || rawReq.notes || undefined,
      });

      const newCount = cls.currentEnrolled + 1;
      await ClassRepository.updateCurrentEnrolled(cls.id, newCount, newCount >= cls.maxCapacity);

      // Nếu có tiền đặt cọc/học phí thu trước -> tự động phát hành biên lai chính thức & đồng bộ trạng thái thanh toán
      let receipt: PaymentReceipt | null = null;
      if (depositAmount > 0) {
        const receiptCode = await EnrollmentRepository.generateNextReceiptCode();
        receipt = await EnrollmentRepository.createPaymentReceipt({
          enrollmentId: enrollment.id,
          receiptCode,
          amount: depositAmount,
          paymentMethod: (rawReq.deposit_payment_method as PaymentMethod) || 'CASH',
          transactionReference: rawReq.deposit_transaction_ref || null,
          receiverId: rawReq.deposit_receiver_id ? Number(rawReq.deposit_receiver_id) : reviewerId,
          notes: 'Chuyển từ tiền đặt cọc / học phí ghi nhận lúc đăng ký nhập học',
          paidAt: rawReq.deposit_paid_at || new Date().toISOString(),
        });

        const paymentStatus = depositAmount >= finalAmount ? 'FULLY_PAID' : 'PARTIAL';
        await EnrollmentRepository.updateEnrollment(enrollment.id, { paymentStatus });
      }

      const updatedEnrollment =
        (await EnrollmentRepository.findEnrollmentById(enrollment.id)) || enrollment;

      const updatedReq = await EnrollmentRequestRepository.markApproved(requestId, {
        requestedClassId: cls.id,
        desiredCourseId: cls.courseId,
        originalTuition,
        discountAmount,
        finalAmount,
        reviewedBy: reviewerId,
        approvedEnrollmentId: enrollment.id,
        notes: dto.notes?.trim() || null,
      });

      if (rawReq.lead_id) {
        const msg = `Giáo vụ đã xác nhận xếp vào lớp [${cls.classCode}]${receipt ? ` • Đã xuất biên lai [${receipt.receiptCode}] ${depositAmount.toLocaleString('vi-VN')} đ` : ''}`;
        await query(
          `INSERT INTO interaction_logs (lead_id, user_id, interaction_type, potential_level, content)
           VALUES ($1, $2, 'SYSTEM_NOTE', 'HOT', $3)`,
          [Number(rawReq.lead_id), reviewerId, msg]
        );
      }

      return {
        request: updatedReq!,
        enrollment: updatedEnrollment,
        receipt,
      };
    });
  }

  static async rejectRequest(
    requestId: number,
    reason: string,
    reviewerId: number
  ): Promise<EnrollmentRequestWithDetails> {
    if (!reason || !reason.trim()) {
      throw AppError.badRequest('Vui lòng nhập lý do từ chối yêu cầu đăng ký nhập học');
    }

    return withTransaction(async () => {
      const rawReq = await EnrollmentRequestRepository.findByIdForUpdate(requestId);
      if (!rawReq) {
        throw AppError.notFound(`Không tìm thấy yêu cầu đăng ký nhập học #${requestId}`);
      }
      if (!['PENDING_APPROVAL', 'AWAITING_PLACEMENT'].includes(rawReq.status)) {
        throw AppError.badRequest(
          `Yêu cầu #${requestId} đã được xử lý trước đó (trạng thái: ${rawReq.status}).`
        );
      }

      const updated = await EnrollmentRequestRepository.markRejected(requestId, reviewerId, reason);
      if (rawReq.lead_id) {
        const depositWarn =
          Number(rawReq.deposit_amount || 0) > 0
            ? ` (Lưu ý xử lý khoản đặt cọc ${Number(rawReq.deposit_amount).toLocaleString('vi-VN')} đ)`
            : '';
        await query(
          `INSERT INTO interaction_logs (lead_id, user_id, interaction_type, potential_level, content)
           VALUES ($1, $2, 'SYSTEM_NOTE', 'WARM', $3)`,
          [
            Number(rawReq.lead_id),
            reviewerId,
            `Giáo vụ từ chối yêu cầu xếp lớp: ${reason.trim()}${depositWarn}`,
          ]
        );
      }
      return updated!;
    });
  }
}
