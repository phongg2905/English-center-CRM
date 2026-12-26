import { query } from '../database/pool.js';
import type {
  ClassStatus,
  EnrollmentRequestStatus,
  EnrollmentRequestSummary,
  EnrollmentRequestWithDetails,
  PaymentMethod,
} from '../types/academic.types.js';

function mapRow(row: any): EnrollmentRequestWithDetails {
  return {
    id: Number(row.id),
    studentId: Number(row.student_id),
    studentCode: row.student_code || '',
    studentName: row.student_name || '',
    studentPhone: row.student_phone || '',
    studentEmail: row.student_email || null,
    leadId: row.lead_id !== null && row.lead_id !== undefined ? Number(row.lead_id) : null,
    desiredCourseId:
      row.desired_course_id !== null && row.desired_course_id !== undefined
        ? Number(row.desired_course_id)
        : null,
    desiredCourseCode: row.desired_course_code || null,
    desiredCourseName: row.desired_course_name || null,
    requestedClassId:
      row.requested_class_id !== null && row.requested_class_id !== undefined
        ? Number(row.requested_class_id)
        : null,
    requestedClassCode: row.requested_class_code || null,
    requestedClassName: row.requested_class_name || null,
    requestedClassCurrentEnrolled:
      row.requested_class_current_enrolled !== null && row.requested_class_current_enrolled !== undefined
        ? Number(row.requested_class_current_enrolled)
        : null,
    requestedClassMaxCapacity:
      row.requested_class_max_capacity !== null && row.requested_class_max_capacity !== undefined
        ? Number(row.requested_class_max_capacity)
        : null,
    requestedClassStatus: (row.requested_class_status as ClassStatus) || null,
    consultantId:
      row.consultant_id !== null && row.consultant_id !== undefined
        ? Number(row.consultant_id)
        : null,
    consultantName: row.consultant_name || null,
    originalTuition: Number(row.original_tuition || 0),
    discountAmount: Number(row.discount_amount || 0),
    finalAmount: Number(row.final_amount || 0),
    depositAmount: Number(row.deposit_amount || 0),
    depositPaymentMethod: (row.deposit_payment_method as PaymentMethod) || null,
    depositTransactionRef: row.deposit_transaction_ref || null,
    depositReceiverId:
      row.deposit_receiver_id !== null && row.deposit_receiver_id !== undefined
        ? Number(row.deposit_receiver_id)
        : null,
    depositReceiverName: row.deposit_receiver_name || null,
    depositPaidAt: row.deposit_paid_at ? new Date(row.deposit_paid_at).toISOString() : null,
    status: row.status as EnrollmentRequestStatus,
    notes: row.notes || null,
    rejectionReason: row.rejection_reason || null,
    reviewedBy:
      row.reviewed_by !== null && row.reviewed_by !== undefined ? Number(row.reviewed_by) : null,
    reviewerName: row.reviewer_name || null,
    reviewedAt: row.reviewed_at ? new Date(row.reviewed_at).toISOString() : null,
    approvedEnrollmentId:
      row.approved_enrollment_id !== null && row.approved_enrollment_id !== undefined
        ? Number(row.approved_enrollment_id)
        : null,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

const BASE_SELECT = `
  SELECT
    er.*,
    s.student_code,
    s.full_name AS student_name,
    s.phone_number AS student_phone,
    s.email AS student_email,
    co.course_code AS desired_course_code,
    co.course_name AS desired_course_name,
    cl.class_code AS requested_class_code,
    cl.class_name AS requested_class_name,
    cl.current_enrolled AS requested_class_current_enrolled,
    cl.max_capacity AS requested_class_max_capacity,
    cl.status AS requested_class_status,
    cons.full_name AS consultant_name,
    recv.full_name AS deposit_receiver_name,
    rev.full_name AS reviewer_name
  FROM enrollment_requests er
  JOIN students s ON s.id = er.student_id
  LEFT JOIN courses co ON co.id = er.desired_course_id
  LEFT JOIN classes cl ON cl.id = er.requested_class_id
  LEFT JOIN users cons ON cons.id = er.consultant_id
  LEFT JOIN users recv ON recv.id = er.deposit_receiver_id
  LEFT JOIN users rev ON rev.id = er.reviewed_by
`;

export class EnrollmentRequestRepository {
  static async list(filter: {
    status?: string;
    requestedClassId?: number;
    consultantId?: number;
    search?: string;
  }): Promise<EnrollmentRequestWithDetails[]> {
    const conditions: string[] = ['1=1'];
    const params: any[] = [];
    let idx = 1;

    if (filter.status && filter.status !== 'ALL') {
      if (filter.status === 'OPEN') {
        conditions.push(`er.status IN ('PENDING_APPROVAL', 'AWAITING_PLACEMENT')`);
      } else {
        conditions.push(`er.status = $${idx++}`);
        params.push(filter.status);
      }
    }
    if (filter.requestedClassId) {
      conditions.push(`er.requested_class_id = $${idx++}`);
      params.push(filter.requestedClassId);
    }
    if (filter.consultantId) {
      conditions.push(`er.consultant_id = $${idx++}`);
      params.push(filter.consultantId);
    }
    if (filter.search && filter.search.trim()) {
      const q = `%${filter.search.trim()}%`;
      conditions.push(
        `(s.full_name ILIKE $${idx} OR s.phone_number ILIKE $${idx} OR s.student_code ILIKE $${idx} OR COALESCE(cl.class_code, '') ILIKE $${idx})`
      );
      params.push(q);
      idx++;
    }

    const sql = `
      ${BASE_SELECT}
      WHERE ${conditions.join(' AND ')}
      ORDER BY
        CASE er.status
          WHEN 'PENDING_APPROVAL' THEN 1
          WHEN 'AWAITING_PLACEMENT' THEN 2
          WHEN 'REJECTED' THEN 3
          ELSE 4
        END,
        er.created_at DESC
    `;
    const res = await query(sql, params);
    return res.rows.map(mapRow);
  }

  static async getSummary(consultantId?: number): Promise<EnrollmentRequestSummary> {
    const where = consultantId ? 'WHERE consultant_id = $1' : '';
    const params = consultantId ? [consultantId] : [];
    const res = await query(
      `
        SELECT
          COUNT(*) FILTER (WHERE status = 'PENDING_APPROVAL') AS pending_approval_count,
          COUNT(*) FILTER (WHERE status = 'AWAITING_PLACEMENT') AS awaiting_placement_count,
          COUNT(*) FILTER (WHERE status = 'APPROVED') AS approved_count,
          COUNT(*) FILTER (WHERE status = 'REJECTED') AS rejected_count,
          COALESCE(SUM(deposit_amount) FILTER (WHERE status IN ('PENDING_APPROVAL', 'AWAITING_PLACEMENT')), 0) AS total_pending_deposit
        FROM enrollment_requests
        ${where}
      `,
      params
    );
    const row = res.rows[0] || {};
    const pendingApprovalCount = Number(row.pending_approval_count || 0);
    const awaitingPlacementCount = Number(row.awaiting_placement_count || 0);
    return {
      pendingApprovalCount,
      awaitingPlacementCount,
      approvedCount: Number(row.approved_count || 0),
      rejectedCount: Number(row.rejected_count || 0),
      totalOpenCount: pendingApprovalCount + awaitingPlacementCount,
      totalPendingDeposit: Number(row.total_pending_deposit || 0),
    };
  }

  static async findById(id: number): Promise<EnrollmentRequestWithDetails | null> {
    const res = await query(`${BASE_SELECT} WHERE er.id = $1`, [id]);
    if (res.rows.length === 0) return null;
    return mapRow(res.rows[0]);
  }

  static async findByIdForUpdate(id: number): Promise<any | null> {
    const res = await query(`SELECT * FROM enrollment_requests WHERE id = $1 FOR UPDATE`, [id]);
    return res.rows[0] || null;
  }

  static async findActiveByStudentId(studentId: number): Promise<EnrollmentRequestWithDetails | null> {
    const res = await query(
      `${BASE_SELECT} WHERE er.student_id = $1 AND er.status IN ('PENDING_APPROVAL', 'AWAITING_PLACEMENT') LIMIT 1`,
      [studentId]
    );
    if (res.rows.length === 0) return null;
    return mapRow(res.rows[0]);
  }

  static async create(dto: {
    studentId: number;
    leadId: number | null;
    desiredCourseId: number | null;
    requestedClassId: number | null;
    consultantId: number | null;
    originalTuition: number;
    discountAmount: number;
    finalAmount: number;
    depositAmount: number;
    depositPaymentMethod: PaymentMethod | null;
    depositTransactionRef: string | null;
    depositReceiverId: number | null;
    depositPaidAt: string | null;
    status: EnrollmentRequestStatus;
    notes: string | null;
  }): Promise<EnrollmentRequestWithDetails> {
    const res = await query(
      `
        INSERT INTO enrollment_requests (
          student_id, lead_id, desired_course_id, requested_class_id, consultant_id,
          original_tuition, discount_amount, final_amount,
          deposit_amount, deposit_payment_method, deposit_transaction_ref,
          deposit_receiver_id, deposit_paid_at, status, notes
        )
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        RETURNING id
      `,
      [
        dto.studentId,
        dto.leadId,
        dto.desiredCourseId,
        dto.requestedClassId,
        dto.consultantId,
        dto.originalTuition,
        dto.discountAmount,
        dto.finalAmount,
        dto.depositAmount,
        dto.depositPaymentMethod,
        dto.depositTransactionRef,
        dto.depositReceiverId,
        dto.depositPaidAt,
        dto.status,
        dto.notes,
      ]
    );
    const created = await this.findById(Number(res.rows[0].id));
    if (!created) throw new Error('Không thể tải lại yêu cầu đăng ký nhập học vừa tạo');
    return created;
  }

  static async markApproved(
    id: number,
    payload: {
      requestedClassId: number;
      desiredCourseId: number;
      originalTuition: number;
      discountAmount: number;
      finalAmount: number;
      reviewedBy: number;
      approvedEnrollmentId: number;
      notes?: string | null;
    }
  ): Promise<EnrollmentRequestWithDetails | null> {
    await query(
      `
        UPDATE enrollment_requests
        SET status = 'APPROVED',
            requested_class_id = $2,
            desired_course_id = $3,
            original_tuition = $4,
            discount_amount = $5,
            final_amount = $6,
            reviewed_by = $7,
            reviewed_at = CURRENT_TIMESTAMP,
            approved_enrollment_id = $8,
            notes = COALESCE($9, notes),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `,
      [
        id,
        payload.requestedClassId,
        payload.desiredCourseId,
        payload.originalTuition,
        payload.discountAmount,
        payload.finalAmount,
        payload.reviewedBy,
        payload.approvedEnrollmentId,
        payload.notes ?? null,
      ]
    );
    return this.findById(id);
  }

  static async markRejected(
    id: number,
    reviewedBy: number,
    reason: string
  ): Promise<EnrollmentRequestWithDetails | null> {
    await query(
      `
        UPDATE enrollment_requests
        SET status = 'REJECTED',
            rejection_reason = $2,
            reviewed_by = $3,
            reviewed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $1
      `,
      [id, reason.trim(), reviewedBy]
    );
    return this.findById(id);
  }
}
