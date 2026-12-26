/**
 * Script bổ sung thêm dữ liệu mẫu phong phú (nhân sự, lớp học, Lead, học viên, ghi danh,
 * doanh thu tháng 11-12/2026, lịch Placement Test và chi phí Marketing để hiển thị ROI thật).
 * Chạy an toàn nhiều lần (idempotent) và không xóa dữ liệu hiện có.
 */

import bcrypt from 'bcryptjs';
import { query, pool } from '../database/pool.js';

const EXTRA_STAFF = [
  {
    username: 'baotram_sale',
    email: 'baotram.sale@eduflow.vn',
    fullName: 'Đặng Bảo Trâm',
    phone: '0902000101',
    roleCode: 'SALES',
  },
  {
    username: 'hoanganh_sale',
    email: 'hoanganh.sale@eduflow.vn',
    fullName: 'Nguyễn Hoàng Anh',
    phone: '0902000102',
    roleCode: 'SALES',
  },
  {
    username: 'giahuy_sale',
    email: 'giahuy.sale@eduflow.vn',
    fullName: 'Phan Gia Huy',
    phone: '0902000103',
    roleCode: 'SALES',
  },
  {
    username: 'minhchau_sale',
    email: 'minhchau.sale@eduflow.vn',
    fullName: 'Võ Minh Châu',
    phone: '0902000104',
    roleCode: 'SALES',
  },
  {
    username: 'thuyduong_academic',
    email: 'thuyduong.academic@eduflow.vn',
    fullName: 'Hoàng Thùy Dương',
    phone: '0902000201',
    roleCode: 'ACADEMIC',
  },
  {
    username: 'quangminh_academic',
    email: 'quangminh.academic@eduflow.vn',
    fullName: 'Đỗ Quang Minh',
    phone: '0902000202',
    roleCode: 'ACADEMIC',
  },
  {
    username: 'emma_clark',
    email: 'emma.native@eduflow.vn',
    fullName: 'Ms. Emma Clark (Native Speaker)',
    phone: '0902000301',
    roleCode: 'TEACHER',
    specialization: 'IELTS 9.0 Speaking & Pronunciation',
    isNative: true,
    bio: 'Giảng viên bản ngữ Anh (UK), 7 năm giảng dạy IELTS Speaking và luyện thi Cambridge.',
  },
  {
    username: 'ngoctram_teacher',
    email: 'ngoctram.teacher@eduflow.vn',
    fullName: 'Cô Bùi Ngọc Trâm (Ms. Alice)',
    phone: '0902000302',
    roleCode: 'TEACHER',
    specialization: 'TOEIC 980/990 & Giao tiếp công sở',
    isNative: false,
    bio: 'Chuyên đào tạo TOEIC cấp tốc cho sinh viên năm cuối và nhân viên văn phòng.',
  },
];

const EXTRA_CLASSES = [
  {
    classCode: 'IELTS-65-K16',
    className: 'IELTS Fighter 6.5 K16 - Tối 2-4-6',
    courseCode: 'IELTS-65',
    teacherName: 'ThS. Nguyễn Thị Thu Hà (Ms. Emily)',
    scheduleDays: 'MON_WED_FRI',
    timeSlot: '19:45-21:15',
    room: 'Room 201 - Tầng 2',
    startDate: '2026-11-16',
    maxCapacity: 12,
    status: 'IN_PROGRESS',
  },
  {
    classCode: 'IELTS-75-M06',
    className: 'IELTS Master 7.5+ M06 - Tối 3-5-7',
    courseCode: 'IELTS-75',
    teacherName: 'Ms. Emma Clark (Native Speaker)',
    scheduleDays: 'TUE_THU_SAT',
    timeSlot: '18:00-19:30',
    room: 'Room VIP 301 - Tầng 3',
    startDate: '2026-11-24',
    maxCapacity: 10,
    status: 'OPEN',
  },
  {
    classCode: 'TOEIC-650-T19',
    className: 'TOEIC Express 650+ T19 - Cuối tuần',
    courseCode: 'TOEIC-650',
    teacherName: 'Cô Bùi Ngọc Trâm (Ms. Alice)',
    scheduleDays: 'WEEKEND',
    timeSlot: '09:00-11:00',
    room: 'Room 102 - Tầng 1',
    startDate: '2026-12-05',
    maxCapacity: 10,
    status: 'OPEN',
  },
  {
    classCode: 'COMM-PRO-C12',
    className: 'Giao Tiếp Phản Xạ C12 - Tối 3-5-7',
    courseCode: 'COMM-PRO',
    teacherName: 'Mr. Oliver Smith (Native Speaker)',
    scheduleDays: 'TUE_THU_SAT',
    timeSlot: '19:45-21:15',
    room: 'Room 103 - Tầng 1',
    startDate: '2026-12-08',
    maxCapacity: 12,
    status: 'OPEN',
  },
  {
    classCode: 'IELTS-FD-K18',
    className: 'IELTS Foundation K18 - Khai giảng tháng 1',
    courseCode: 'IELTS-FD',
    teacherName: 'Thầy Trần Minh Đức (Mr. David)',
    scheduleDays: 'MON_WED_FRI',
    timeSlot: '18:00-19:30',
    room: 'Room 203 - Tầng 2',
    startDate: '2027-01-05',
    maxCapacity: 15,
    status: 'PLANNING',
  },
];

const VIET_NAMES = [
  'Nguyễn Minh Quân', 'Trần Ngọc Hân', 'Lê Quốc Khánh', 'Phạm Thảo Vy',
  'Hoàng Đức Thịnh', 'Vũ Phương Linh', 'Đặng Tuấn Kiệt', 'Bùi Khánh An',
  'Đỗ Gia Bảo', 'Ngô Thùy Trang', 'Dương Hoàng Nam', 'Phan Ngọc Ánh',
  'Võ Tiến Dũng', 'Lý Mỹ Duyên', 'Trịnh Công Thành', 'Hồ Bảo Ngọc',
  'Tạ Minh Nhật', 'Mai Phương Thảo', 'Cao Việt Hưng', 'Đinh Bảo Châu',
  'Lưu Quang Huy', 'Kiều Ngọc Trâm', 'Chu Anh Tuấn', 'Thái Hà My',
  'Nguyễn Trọng Phúc', 'Trần Thanh Tùng', 'Lê Hải Yến', 'Phạm Đăng Khoa',
  'Hoàng Khánh Linh', 'Vũ Thành Đạt', 'Đặng Quỳnh Như', 'Bùi Đức Anh',
  'Đỗ Ngọc Bích', 'Ngô Minh Triết', 'Dương Lan Chi', 'Phan Nhật Minh',
  'Võ Tú Anh', 'Lý Hoàng Long', 'Trịnh Kim Ngân', 'Hồ Chí Kiên',
  'Tạ Thúy Vy', 'Mai Đình Khôi', 'Cao Ngọc Lan', 'Đinh Xuân Trường',
  'Lưu Hải Đăng', 'Kiều Bảo Trân', 'Chu Minh Đức', 'Thái Ngọc Mai',
];

const LOST_REASONS = [
  'Học phí vượt quá ngân sách dự kiến',
  'Chưa sắp xếp được lịch học buổi tối',
  'Chuyển sang học online 1-1',
  'Tạm hoãn kế hoạch thi sang năm sau',
  'Khoảng cách di chuyển hơi xa cơ sở',
];

const CHANNELS = ['FB_ADS', 'WEBSITE', 'HOTLINE', 'WALK_IN', 'REFERRAL'] as const;
const INTERESTS = ['IELTS', 'TOEIC', 'COMMUNICATION'] as const;

const MARKETING_COST_SEED: Array<{
  periodMonth: string;
  channel: (typeof CHANNELS)[number];
  amount: number;
  notes: string;
}> = [
  // 2026-09
  { periodMonth: '2026-09', channel: 'FB_ADS', amount: 22000000, notes: 'Chiến dịch Back-to-School IELTS' },
  { periodMonth: '2026-09', channel: 'WEBSITE', amount: 11000000, notes: 'Google Search & SEO IELTS/TOEIC' },
  { periodMonth: '2026-09', channel: 'HOTLINE', amount: 4500000, notes: 'Telesales & SMS brandname tháng 9' },
  { periodMonth: '2026-09', channel: 'WALK_IN', amount: 3000000, notes: 'Standee, tờ rơi & sự kiện cơ sở' },
  { periodMonth: '2026-09', channel: 'REFERRAL', amount: 2500000, notes: 'Voucher giới thiệu bạn bè' },
  // 2026-10
  { periodMonth: '2026-10', channel: 'FB_ADS', amount: 26000000, notes: 'Chạy lead form IELTS 6.5 & TOEIC 650' },
  { periodMonth: '2026-10', channel: 'WEBSITE', amount: 13500000, notes: 'Google Ads + landing page thi thử miễn phí' },
  { periodMonth: '2026-10', channel: 'HOTLINE', amount: 5000000, notes: 'Chi phí tổng đài & chăm sóc khách cũ' },
  { periodMonth: '2026-10', channel: 'WALK_IN', amount: 3500000, notes: 'Workshop luyện Speaking cuối tuần' },
  { periodMonth: '2026-10', channel: 'REFERRAL', amount: 3000000, notes: 'Thưởng giới thiệu học viên mới' },
  // 2026-11
  { periodMonth: '2026-11', channel: 'FB_ADS', amount: 24000000, notes: 'Ưu đãi học bổng tháng 11 (20/11)' },
  { periodMonth: '2026-11', channel: 'WEBSITE', amount: 12000000, notes: 'Google Search + remarketing học viên' },
  { periodMonth: '2026-11', channel: 'HOTLINE', amount: 4800000, notes: 'Gọi lại data Placement Test Q3-Q4' },
  { periodMonth: '2026-11', channel: 'WALK_IN', amount: 2800000, notes: 'Biển bảng & quầy tư vấn trường ĐH' },
  { periodMonth: '2026-11', channel: 'REFERRAL', amount: 3500000, notes: 'Chương trình rủ bạn học chung' },
  // 2026-12
  { periodMonth: '2026-12', channel: 'FB_ADS', amount: 28000000, notes: 'Chiến dịch tuyển sinh lớp tháng 1/2027' },
  { periodMonth: '2026-12', channel: 'WEBSITE', amount: 14000000, notes: 'Google Ads từ khóa IELTS cấp tốc cuối năm' },
  { periodMonth: '2026-12', channel: 'HOTLINE', amount: 5200000, notes: 'Hotline ưu đãi sớm đầu năm mới' },
  { periodMonth: '2026-12', channel: 'WALK_IN', amount: 3200000, notes: 'Mini-event test thử IELTS Giáng sinh' },
  { periodMonth: '2026-12', channel: 'REFERRAL', amount: 4000000, notes: 'Thưởng học phí khi giới thiệu học viên' },
];

async function run() {
  console.log('Bắt đầu bổ sung dữ liệu mẫu mở rộng (nhân sự, doanh thu T11-T12, chi phí marketing)...');

  const passwordHash = await bcrypt.hash('123456', 10);

  // 1. Lấy map roles
  const rolesRes = await query<{ id: number; role_code: string }>('SELECT id, role_code FROM roles');
  const roleMap = new Map(rolesRes.rows.map((r) => [r.role_code, r.id]));

  // 2. Thêm nhân sự mới (mật khẩu mặc định 123456)
  for (const s of EXTRA_STAFF as any[]) {
    const roleId = roleMap.get(s.roleCode);
    if (!roleId) continue;
    await query(
      `INSERT INTO users (username, email, password_hash, full_name, phone_number, role_id, is_active, specialization, is_native, bio)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE, $7, $8, $9)
       ON CONFLICT (username) DO NOTHING`,
      [
        s.username,
        s.email,
        passwordHash,
        s.fullName,
        s.phone,
        roleId,
        s.specialization || null,
        Boolean(s.isNative),
        s.bio || null,
      ]
    );
  }

  const usersRes = await query<{ id: number; username: string; role_code: string }>(
    `SELECT u.id, u.username, r.role_code
     FROM users u JOIN roles r ON u.role_id = r.id
     WHERE u.is_active = TRUE
     ORDER BY u.id`
  );
  const adminId = usersRes.rows.find((u) => u.username === 'admin')?.id || 1;
  const salesUsers = usersRes.rows.filter(
    (u) =>
      u.role_code === 'SALES' &&
      !['salesuser', 'dangkiman', 'sagdsagd'].includes(u.username)
  );
  const teacherUsers = usersRes.rows.filter((u) => u.role_code === 'TEACHER');
  const academicUsers = usersRes.rows.filter((u) => u.role_code === 'ACADEMIC');

  console.log(
    `Nhân sự sẵn sàng: ${salesUsers.length} Sales, ${academicUsers.length} Giáo vụ, ${teacherUsers.length} Giảng viên.`
  );

  // 3. Thêm các lớp học mới
  const coursesRes = await query<{ id: number; course_code: string; standard_tuition: string }>(
    'SELECT id, course_code, standard_tuition FROM courses'
  );
  const courseByCode = new Map(
    coursesRes.rows.map((c) => [c.course_code, { id: c.id, tuition: Number(c.standard_tuition) }])
  );

  for (const cl of EXTRA_CLASSES) {
    const course = courseByCode.get(cl.courseCode);
    if (!course) continue;
    await query(
      `INSERT INTO classes (course_id, class_code, class_name, schedule_days, time_slot, room, teacher_name, start_date, max_capacity, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (class_code) DO NOTHING`,
      [
        course.id,
        cl.classCode,
        cl.className,
        cl.scheduleDays,
        cl.timeSlot,
        cl.room,
        cl.teacherName,
        cl.startDate,
        cl.maxCapacity,
        cl.status,
      ]
    );
  }

  const classesRes = await query<{
    id: number;
    class_code: string;
    course_id: number;
    max_capacity: number;
    current_enrolled: number;
    standard_tuition: string;
  }>(
    `SELECT cl.id, cl.class_code, cl.course_id, cl.max_capacity, cl.current_enrolled, co.standard_tuition
     FROM classes cl
     JOIN courses co ON co.id = cl.course_id
     WHERE cl.status IN ('OPEN', 'IN_PROGRESS', 'PLANNING')
       AND cl.current_enrolled < cl.max_capacity
     ORDER BY cl.id`
  );
  const classPool = classesRes.rows.map((c) => ({
    ...c,
    tuition: Number(c.standard_tuition),
    remaining: c.max_capacity - c.current_enrolled,
  }));

  // 4. Thêm 48 Lead mẫu phân bổ tháng 11 & 12/2026 (mỗi kênh & giai đoạn đều có data thật)
  let addedLeads = 0;
  let addedStudents = 0;
  let addedEnrollments = 0;
  let addedReceipts = 0;
  let addedTests = 0;

  // Plan 48 leads:
  // 26 ENROLLED (tạo student + enrollment + payment_receipts T11/T12 để đẩy doanh thu lên phong phú)
  // 8 TEST_SCHEDULED (tạo lịch Placement Test sắp tới từ 2026-12-20 đến 2026-12-27)
  // 6 CONTACTING
  // 5 NEW (nằm trong tháng 12 để chỉ số "Lead mới tháng này" nổi bật)
  // 3 LOST
  const stagePlan: Array<'ENROLLED' | 'TEST_SCHEDULED' | 'CONTACTING' | 'NEW' | 'LOST'> = [
    ...Array(26).fill('ENROLLED'),
    ...Array(8).fill('TEST_SCHEDULED'),
    ...Array(6).fill('CONTACTING'),
    ...Array(5).fill('NEW'),
    ...Array(3).fill('LOST'),
  ];

  // Weighted channels (FB_ADS & WEBSITE nhiều nhất)
  const channelWeights = [
    'FB_ADS', 'FB_ADS', 'FB_ADS', 'FB_ADS',
    'WEBSITE', 'WEBSITE', 'WEBSITE',
    'HOTLINE', 'HOTLINE',
    'REFERRAL', 'REFERRAL',
    'WALK_IN',
  ] as const;

  const shiftTimes = ['09:00 - 10:30', '14:00 - 15:30', '18:00 - 19:30'];
  const rooms = ['Room 101 - Tầng 1', 'Room 102 - Tầng 1', 'Room 201 - Tầng 2'];

  let receiptSeq = 500;

  for (let i = 0; i < VIET_NAMES.length; i++) {
    const fullName = VIET_NAMES[i];
    const phone = `0938${String(100001 + i).padStart(6, '0')}`;
    const email = `hocvien.demo${i + 1}@example.vn`;
    const stage = stagePlan[i];
    const sourceChannel = channelWeights[i % channelWeights.length];
    const interest = INTERESTS[i % INTERESTS.length];
    const salesUser = salesUsers[i % salesUsers.length];

    // Phân bổ ngày tạo lead: ~18 lead trong tháng 11/2026, ~30 lead trong tháng 12/2026
    const inDecember = i >= 18 || stage === 'NEW' || stage === 'TEST_SCHEDULED';
    const dayOfMonth = inDecember ? Math.min(19, 1 + (i % 19)) : 2 + (i % 26);
    const monthStr = inDecember ? '12' : '11';
    const createdAt = `2026-${monthStr}-${String(dayOfMonth).padStart(2, '0')}T${String(9 + (i % 9)).padStart(2, '0')}:15:00+07:00`;

    // Kiểm tra trùng phone trước
    const existLead = await query<{ id: number }>(
      'SELECT id FROM leads WHERE phone_number = $1',
      [phone]
    );
    let leadId: number;
    if (existLead.rows.length > 0) {
      leadId = existLead.rows[0].id;
    } else {
      const lostReason =
        stage === 'LOST' ? LOST_REASONS[i % LOST_REASONS.length] : null;
      const ins = await query<{ id: number }>(
        `INSERT INTO leads (full_name, phone_number, email, interest, source_channel, pipeline_stage, lost_reason, assigned_sales_id, notes, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)
         RETURNING id`,
        [
          fullName,
          phone,
          email,
          interest,
          sourceChannel,
          stage,
          lostReason,
          salesUser.id,
          `Khách hàng quan tâm khóa ${interest} (nguồn ${sourceChannel}).`,
          createdAt,
        ]
      );
      leadId = ins.rows[0].id;
      addedLeads++;

      // Thêm 1-2 interaction log cho các lead không còn ở NEW
      if (stage !== 'NEW') {
        await query(
          `INSERT INTO interaction_logs (lead_id, user_id, interaction_type, potential_level, content, created_at)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            leadId,
            salesUser.id,
            i % 3 === 0 ? 'DIRECT_MEETING' : 'PHONE_CALL',
            stage === 'ENROLLED' ? 'HOT' : stage === 'TEST_SCHEDULED' ? 'HOT' : stage === 'LOST' ? 'COLD' : 'WARM',
            stage === 'ENROLLED'
              ? 'Đã tư vấn lộ trình học chi tiết, học viên đồng ý ghi danh và đóng học phí.'
              : stage === 'TEST_SCHEDULED'
                ? 'Học viên đã chốt lịch kiểm tra năng lực đầu vào.'
                : stage === 'LOST'
                  ? `Khách tạm ngưng: ${lostReason}`
                  : 'Đã gọi tư vấn học phí và gửi lộ trình qua Zalo, hẹn gọi lại.',
            createdAt,
          ]
        );
      }
    }

    // Với ENROLLED: tạo student + enrollment + payment_receipts
    if (stage === 'ENROLLED') {
      const targetClass = classPool.find((c) => c.remaining > 0);
      if (!targetClass) continue;

      const studentCode = `STU-26-${String(300 + i).padStart(4, '0')}`;
      const existStu = await query<{ id: number }>(
        'SELECT id FROM students WHERE phone_number = $1 OR lead_id = $2',
        [phone, leadId]
      );
      let studentId: number;
      if (existStu.rows.length > 0) {
        studentId = existStu.rows[0].id;
      } else {
        const sRes = await query<{ id: number }>(
          `INSERT INTO students (student_code, lead_id, full_name, phone_number, email, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $6)
           RETURNING id`,
          [studentCode, leadId, fullName, phone, email, createdAt]
        );
        studentId = sRes.rows[0].id;
        addedStudents++;
      }

      const existEnroll = await query<{ id: number }>(
        'SELECT id FROM enrollments WHERE student_id = $1 AND class_id = $2',
        [studentId, targetClass.id]
      );
      let enrollmentId: number;
      if (existEnroll.rows.length > 0) {
        enrollmentId = existEnroll.rows[0].id;
      } else {
        const discount = i % 3 === 0 ? 500000 : i % 5 === 0 ? 1000000 : 0;
        const finalAmount = Math.max(0, targetClass.tuition - discount);
        const isPartial = i % 4 === 1;
        const enrollDate = `2026-${monthStr}-${String(dayOfMonth).padStart(2, '0')}`;

        const eRes = await query<{ id: number }>(
          `INSERT INTO enrollments (student_id, class_id, consultant_id, enrollment_date, original_tuition, discount_amount, final_amount, payment_status, status, notes, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ENROLLED', $9, $10, $10)
           RETURNING id`,
          [
            studentId,
            targetClass.id,
            salesUser.id,
            enrollDate,
            targetClass.tuition,
            discount,
            finalAmount,
            isPartial ? 'PARTIAL' : 'FULLY_PAID',
            `Ghi danh khóa mới tháng ${monthStr}/2026`,
            createdAt,
          ]
        );
        enrollmentId = eRes.rows[0].id;
        targetClass.remaining--;
        addedEnrollments++;

        // Biên lai thu học phí (1 hoặc 2 đợt)
        const receiverId = i % 2 === 0 ? adminId : (academicUsers[i % academicUsers.length]?.id || adminId);
        const receiptCode = `REC-2026${monthStr}-${String(receiptSeq++).padStart(4, '0')}`;
        const payMethod = i % 4 === 2 ? 'CASH' : 'BANK_TRANSFER';

        if (isPartial) {
          const firstPay = Math.round(finalAmount * 0.6 / 100000) * 100000;
          await query(
            `INSERT INTO payment_receipts (enrollment_id, receipt_code, amount, payment_method, transaction_reference, receiver_id, paid_at, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (receipt_code) DO NOTHING`,
            [
              enrollmentId,
              receiptCode,
              firstPay,
              payMethod,
              payMethod === 'BANK_TRANSFER' ? `VCB${monthStr}${dayOfMonth}${receiptSeq}` : null,
              receiverId,
              createdAt,
              'Đóng đợt 1 (60% học phí)',
            ]
          );
          addedReceipts++;
        } else {
          await query(
            `INSERT INTO payment_receipts (enrollment_id, receipt_code, amount, payment_method, transaction_reference, receiver_id, paid_at, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             ON CONFLICT (receipt_code) DO NOTHING`,
            [
              enrollmentId,
              receiptCode,
              finalAmount,
              payMethod,
              payMethod === 'BANK_TRANSFER' ? `MB${monthStr}${dayOfMonth}${receiptSeq}` : null,
              receiverId,
              createdAt,
              'Thanh toán trọn gói 100% học phí',
            ]
          );
          addedReceipts++;
        }
      }
    }

    // Với TEST_SCHEDULED: đặt lịch thi sắp tới (2026-12-21 -> 2026-12-26)
    if (stage === 'TEST_SCHEDULED') {
      const existTest = await query<{ id: number }>(
        `SELECT id FROM placement_tests WHERE lead_id = $1 AND attendance_status = 'SCHEDULED'`,
        [leadId]
      );
      if (existTest.rows.length === 0) {
        const testDay = 21 + (addedTests % 6);
        const testDate = `2026-12-${String(testDay).padStart(2, '0')}`;
        const slot = shiftTimes[addedTests % shiftTimes.length];
        const room = rooms[addedTests % rooms.length];
        const testType = interest === 'COMMUNICATION' ? 'GENERAL' : interest;
        const examiner = teacherUsers[addedTests % teacherUsers.length];

        await query(
          `INSERT INTO placement_tests (lead_id, test_date, time_slot, room, test_type, attendance_status, examiner_id)
           VALUES ($1, $2, $3, $4, $5, 'SCHEDULED', $6)`,
          [leadId, testDate, slot, room, testType, examiner?.id || null]
        );
        addedTests++;
      }
    }
  }

  // 5. Thêm 6 học viên trực tiếp (DIRECT, không qua Lead) để doanh thu đa dạng T11 & T12
  for (let j = 0; j < 6; j++) {
    const targetClass = classPool.find((c) => c.remaining > 0);
    if (!targetClass) break;
    const fullName = ['Trần Quốc Toản', 'Nguyễn Bích Phương', 'Lê Minh Nhật', 'Phạm Gia Linh', 'Vũ Hoàng Sơn', 'Đặng Tú Uyên'][j];
    const phone = `0979${String(200001 + j).padStart(6, '0')}`;
    const studentCode = `STU-DIR-${String(401 + j).padStart(3, '0')}`;
    const isDec = j >= 2;
    const monthStr = isDec ? '12' : '11';
    const day = isDec ? 4 + j * 2 : 12 + j * 4;
    const paidAt = `2026-${monthStr}-${String(day).padStart(2, '0')}T15:30:00+07:00`;

    const existStu = await query<{ id: number }>('SELECT id FROM students WHERE phone_number = $1', [phone]);
    if (existStu.rows.length > 0) continue;

    const sRes = await query<{ id: number }>(
      `INSERT INTO students (student_code, lead_id, full_name, phone_number, email, created_at, updated_at)
       VALUES ($1, NULL, $2, $3, $4, $5, $5) RETURNING id`,
      [studentCode, fullName, phone, `direct.${j + 1}@example.vn`, paidAt]
    );
    const salesUser = salesUsers[j % salesUsers.length];
    const eRes = await query<{ id: number }>(
      `INSERT INTO enrollments (student_id, class_id, consultant_id, enrollment_date, original_tuition, discount_amount, final_amount, payment_status, status, notes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, 0, $5, 'FULLY_PAID', 'ENROLLED', 'Học viên đăng ký trực tiếp tại quầy', $6, $6)
       RETURNING id`,
      [sRes.rows[0].id, targetClass.id, salesUser.id, `2026-${monthStr}-${String(day).padStart(2, '0')}`, targetClass.tuition, paidAt]
    );
    targetClass.remaining--;
    const receiptCode = `REC-2026${monthStr}-D${String(700 + j)}`;
    await query(
      `INSERT INTO payment_receipts (enrollment_id, receipt_code, amount, payment_method, transaction_reference, receiver_id, paid_at, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Đăng ký trực tiếp tại quầy')
       ON CONFLICT (receipt_code) DO NOTHING`,
      [
        eRes.rows[0].id,
        receiptCode,
        targetClass.tuition,
        j % 2 === 0 ? 'BANK_TRANSFER' : 'CASH',
        j % 2 === 0 ? `TCBDIR${monthStr}${day}${j}` : null,
        adminId,
        paidAt,
      ]
    );
    addedStudents++;
    addedEnrollments++;
    addedReceipts++;
  }

  // 6. Seed chi phí Marketing thật cho 4 tháng (2026-09 -> 2026-12)
  for (const mc of MARKETING_COST_SEED) {
    await query(
      `INSERT INTO marketing_costs (channel, period_month, amount, notes, updated_by)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (channel, period_month) DO UPDATE
         SET amount = EXCLUDED.amount,
             notes = EXCLUDED.notes,
             updated_by = EXCLUDED.updated_by`,
      [mc.channel, mc.periodMonth, mc.amount, mc.notes, adminId]
    );
  }

  console.log('====================================================');
  console.log(`✅ Hoàn tất bổ sung dữ liệu mẫu!`);
  console.log(`   + Leads mới:       ${addedLeads}`);
  console.log(`   + Học viên mới:    ${addedStudents}`);
  console.log(`   + Ghi danh mới:    ${addedEnrollments}`);
  console.log(`   + Biên lai thu mới:${addedReceipts}`);
  console.log(`   + Lịch test mới:   ${addedTests}`);
  console.log(`   + Chi phí MKT:     ${MARKETING_COST_SEED.length} dòng (T9 - T12/2026)`);
  console.log('====================================================');
}

run()
  .catch((err) => {
    console.error('❌ Lỗi khi seed dữ liệu mẫu mở rộng:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
