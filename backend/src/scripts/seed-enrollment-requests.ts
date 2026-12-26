/**
 * Seed 4 yêu cầu đăng ký nhập học mẫu (idempotent) để phòng Giáo vụ & Admin
 * xem trực quan hàng đợi duyệt lớp, chờ xếp lớp và tiền đặt cọc thu trước.
 */

import { EnrollmentRequestService } from '../services/enrollment-request.service.js';
import { query, pool } from '../database/pool.js';

async function seedEnrollmentRequests() {
  console.log('Bắt đầu thêm 4 yêu cầu đăng ký nhập học mẫu...');

  const salesRes = await query<{ id: number; full_name: string }>(
    `SELECT u.id, u.full_name
     FROM users u JOIN roles r ON u.role_id = r.id
     WHERE r.role_code = 'SALES' AND u.is_active = TRUE
     ORDER BY u.id LIMIT 3`
  );
  const salesIds = salesRes.rows.map((r) => r.id);
  if (salesIds.length === 0) throw new Error('Không tìm thấy tài khoản SALES');

  const openClassesRes = await query<{ id: number; class_code: string }>(
    `SELECT id, class_code FROM classes
     WHERE status IN ('OPEN', 'IN_PROGRESS') AND current_enrolled < max_capacity
     ORDER BY CASE WHEN class_code IN ('IELTS-65-K08', 'TOEIC-650-T19', 'IELTS-75-M06') THEN 0 ELSE 1 END, id
     LIMIT 3`
  );
  const cls1 = openClassesRes.rows[0];
  const cls2 = openClassesRes.rows[1] || cls1;

  const coursesRes = await query<{ id: number; course_code: string }>(
    `SELECT id, course_code FROM courses WHERE course_code IN ('IELTS-FD', 'COMM-PRO') ORDER BY id`
  );
  const crsFd = coursesRes.rows.find((c) => c.course_code === 'IELTS-FD')?.id ?? null;
  const crsComm = coursesRes.rows.find((c) => c.course_code === 'COMM-PRO')?.id ?? null;

  const samples = [
    {
      fullName: 'Nguyễn Thảo Linh (Chờ duyệt lớp)',
      phoneNumber: '0945111001',
      email: 'thaolinh.req1@example.vn',
      interest: 'IELTS' as const,
      sourceChannel: 'FB_ADS' as const,
      requestedClassId: cls1.id,
      desiredCourseId: null,
      discountAmount: 500000,
      depositAmount: 3000000,
      depositPaymentMethod: 'BANK_TRANSFER' as const,
      depositTransactionRef: 'VCB-DEP-122001',
      notes: 'Học viên đã chuyển khoản cọc 3 triệu giữ chỗ, mong muốn học ca tối cùng bạn.',
      salesId: salesIds[0],
    },
    {
      fullName: 'Trần Hoàng Phúc (Chờ duyệt lớp)',
      phoneNumber: '0945111002',
      email: 'hoangphuc.req2@example.vn',
      interest: 'TOEIC' as const,
      sourceChannel: 'WEBSITE' as const,
      requestedClassId: cls2.id,
      desiredCourseId: null,
      discountAmount: 0,
      depositAmount: 0,
      depositPaymentMethod: null,
      depositTransactionRef: null,
      notes: 'Tư vấn viên đề xuất xếp lớp còn chỗ trống này, học viên sẽ đóng học phí khi khai giảng.',
      salesId: salesIds[1] ?? salesIds[0],
    },
    {
      fullName: 'Lê Minh Khang (Chờ Giáo vụ xếp)',
      phoneNumber: '0945111003',
      email: 'minhkhang.req3@example.vn',
      interest: 'IELTS' as const,
      sourceChannel: 'WALK_IN' as const,
      requestedClassId: null,
      desiredCourseId: crsFd,
      discountAmount: 300000,
      depositAmount: 2000000,
      depositPaymentMethod: 'CASH' as const,
      depositTransactionRef: null,
      notes: 'Khách đã đóng cọc 2 triệu tại quầy. Nhờ Giáo vụ xem lịch rảnh buổi tối 2-4-6 để xếp lớp phù hợp.',
      salesId: salesIds[2] ?? salesIds[0],
    },
    {
      fullName: 'Phạm Bảo Anh (Chờ Giáo vụ xếp)',
      phoneNumber: '0945111004',
      email: 'baoanh.req4@example.vn',
      interest: 'COMMUNICATION' as const,
      sourceChannel: 'REFERRAL' as const,
      requestedClassId: null,
      desiredCourseId: crsComm,
      discountAmount: 0,
      depositAmount: 0,
      depositPaymentMethod: null,
      depositTransactionRef: null,
      notes: 'Học viên bận thi cuối kỳ đến cuối tháng 12, nhờ Giáo vụ xếp lớp Giao tiếp khai giảng đầu năm.',
      salesId: salesIds[0],
    },
  ];

  let added = 0;
  for (const s of samples) {
    const existLead = await query<{ id: number }>(
      'SELECT id FROM leads WHERE phone_number = $1',
      [s.phoneNumber]
    );
    let leadId: number;
    if (existLead.rows.length > 0) {
      leadId = existLead.rows[0].id;
    } else {
      const lRes = await query<{ id: number }>(
        `INSERT INTO leads (full_name, phone_number, email, interest, source_channel, pipeline_stage, assigned_sales_id, notes)
         VALUES ($1, $2, $3, $4, $5, 'ENROLLED', $6, $7) RETURNING id`,
        [s.fullName, s.phoneNumber, s.email, s.interest, s.sourceChannel, s.salesId, s.notes]
      );
      leadId = lRes.rows[0].id;
    }

    try {
      const created = await EnrollmentRequestService.submitRequest(
        {
          leadId,
          requestedClassId: s.requestedClassId,
          desiredCourseId: s.desiredCourseId,
          discountAmount: s.discountAmount,
          depositAmount: s.depositAmount,
          depositPaymentMethod: s.depositPaymentMethod,
          depositTransactionRef: s.depositTransactionRef,
          notes: s.notes,
        },
        s.salesId
      );
      console.log(`  + #${created.id} [${created.status}] ${created.studentName} (${created.requestedClassCode || 'Chưa chọn lớp'})`);
      added++;
    } catch (err: any) {
      if (err?.statusCode === 409) {
        console.log(`  = Bỏ qua ${s.fullName} (đã có yêu cầu đang chờ)`);
      } else {
        throw err;
      }
    }
  }

  console.log(`Hoàn tất! Đã thêm ${added} yêu cầu đăng ký nhập học mẫu.`);
}

seedEnrollmentRequests()
  .catch((err) => {
    console.error('Lỗi seed enrollment_requests:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
