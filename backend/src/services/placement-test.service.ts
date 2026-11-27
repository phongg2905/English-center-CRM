import { withTransaction } from '../database/pool.js';
import { PlacementTestRepository, MAX_ROOM_CAPACITY } from '../repositories/placement-test.repository.js';
import { LeadRepository } from '../repositories/lead.repository.js';
import {
  PlacementTestWithDetails,
  BookTestDto,
  RecordScoreDto,
  UpdateAttendanceDto,
  PlacementTestFilterQuery,
  PaginatedPlacementTests,
  CourseRecommendation,
  ShiftSlotAvailability,
  CourseSummary,
  ClassSummary,
  ExaminerAvailabilityItem,
  ExaminerAvailabilityResponse,
  AlternativeSlotSuggestion,
} from '../types/placement-test.types.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/logger.js';

const STANDARD_TEST_SLOTS = [
  '09:00 - 10:30',
  '14:00 - 15:30',
  '14:30 - 16:00',
  '18:00 - 19:30',
];

const SCHEDULE_DAY_MAP: Record<string, number[]> = {
  MON_WED_FRI: [1, 3, 5],
  TUE_THU_SAT: [2, 4, 6],
  WEEKEND: [6, 0],
};

function normalizeVN(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function teacherMatchesClass(classTeacherName: string | null | undefined, teacherFullName: string): boolean {
  if (!classTeacherName || !teacherFullName) return false;
  const clsNorm = normalizeVN(classTeacherName);
  const userNorm = normalizeVN(teacherFullName);
  if (!clsNorm || !userNorm) return false;
  if (clsNorm.includes(userNorm) || userNorm.includes(clsNorm)) return true;
  // Khớp thêm tên tiếng Anh trong ngoặc (VD: "Ms. Emily", "Mr. David")
  const aliasMatch = teacherFullName.match(/\(([^)]+)\)/);
  if (aliasMatch?.[1]) {
    const aliasNorm = normalizeVN(aliasMatch[1]);
    if (aliasNorm && clsNorm.includes(aliasNorm)) return true;
  }
  return false;
}

function parseTimeSlotRange(slot: string): { start: number; end: number } | null {
  const matches = slot.match(/(\d{1,2}):(\d{2})/g);
  if (!matches || matches.length < 2) return null;
  const [sh, sm] = matches[0].split(':').map(Number);
  const [eh, em] = matches[1].split(':').map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return null;
  return { start: sh * 60 + sm, end: eh * 60 + em };
}

function timeSlotsOverlap(slotA: string, slotB: string): boolean {
  const a = parseTimeSlotRange(slotA);
  const b = parseTimeSlotRange(slotB);
  if (!a || !b) {
    return slotA.trim() === slotB.trim();
  }
  return a.start < b.end && b.start < a.end;
}

function addDaysToIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function getWeekdayFromIso(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export class PlacementTestService {
  /**
   * Tính điểm IELTS Overall chuẩn quốc tế theo quy tắc làm tròn 0.25 / 0.75
   */
  static calculateIeltsOverall(
    listening?: number | null,
    reading?: number | null,
    writing?: number | null,
    speaking?: number | null
  ): number | null {
    const scores = [listening, reading, writing, speaking].filter(
      (s): s is number => typeof s === 'number' && !isNaN(s)
    );

    if (scores.length === 0) return null;

    const avg = scores.reduce((sum, val) => sum + val, 0) / scores.length;
    const whole = Math.floor(avg);
    const decimal = avg - whole;

    let rounded = whole;
    if (decimal < 0.25) {
      rounded = whole;
    } else if (decimal < 0.75) {
      rounded = whole + 0.5;
    } else {
      rounded = whole + 1.0;
    }

    return Math.min(9.0, Math.max(0.0, rounded));
  }

  /**
   * Đặt lịch thi Placement Test cho Lead (Book Test)
   * Chống trùng lịch & kiểm tra quá tải phòng thi (UC-02 / BR-03) trong Transaction ACID
   */
  static async bookTest(
    dto: BookTestDto,
    userId: number,
    userRole: string
  ): Promise<PlacementTestWithDetails> {
    // 1. Kiểm tra ngày thi hợp lệ (định dạng YYYY-MM-DD và không thể ở quá khứ)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dto.testDate || !dateRegex.test(dto.testDate)) {
      throw AppError.badRequest('Ngày thi không hợp lệ. Định dạng yêu cầu: YYYY-MM-DD');
    }

    const todayStr = new Date().toISOString().split('T')[0];
    if (dto.testDate < todayStr) {
      throw AppError.badRequest('Ngày thi không thể là ngày trong quá khứ');
    }

    if (!dto.timeSlot || dto.timeSlot.trim().length === 0) {
      throw AppError.badRequest('Khung giờ thi (timeSlot) không được để trống');
    }

    const room = dto.room && dto.room.trim() ? dto.room.trim() : 'Phòng Lab 201';

    return withTransaction(async () => {
      // 2. Kiểm tra Lead có tồn tại không
      const lead = await LeadRepository.findById(dto.leadId);
      if (!lead) {
        throw AppError.notFound(`Không tìm thấy hồ sơ Lead với ID = ${dto.leadId}`);
      }

      const testType = dto.testType || (lead.interest as any) || 'IELTS';

      // 3. Kiểm tra chống trùng lịch (Anti-collision Check - BR-03):
      const existingActiveTest = await PlacementTestRepository.findActiveByLeadId(dto.leadId);
      if (existingActiveTest) {
        throw AppError.conflict(
          `Lead "${lead.fullName}" hiện đã có lịch thi chưa hoàn tất vào ngày ${existingActiveTest.testDate} (Ca: ${existingActiveTest.timeSlot}). Vui lòng cập nhật hoặc hủy lịch cũ trước khi tạo lịch mới.`
        );
      }

      // 4. Kiểm tra sức chứa phòng thi (Room Capacity Check - BR-03):
      const currentOccupancy = await PlacementTestRepository.countRoomOccupancy(
        dto.testDate,
        dto.timeSlot,
        room
      );

      if (currentOccupancy >= MAX_ROOM_CAPACITY) {
        throw AppError.badRequest(
          `Phòng thi "${room}" trong ca "${dto.timeSlot}" ngày ${dto.testDate} đã đủ sức chứa tối đa (${currentOccupancy}/${MAX_ROOM_CAPACITY} thí sinh). Vui lòng chọn phòng thi hoặc ca thi khác.`
        );
      }

      // 4b. Kiểm tra trùng lịch dạy/coi thi nếu có phân công Giảng viên chấm test (examinerId)
      let validatedExaminerId: number | null = null;
      if (dto.examinerId) {
        const availability = await this.getAvailableExaminers(dto.testDate, dto.timeSlot, room);
        const targetTeacher = availability.teachers.find((t) => t.teacherId === Number(dto.examinerId));
        if (!targetTeacher) {
          throw AppError.notFound(`Không tìm thấy giảng viên đang hoạt động với ID = ${dto.examinerId}`);
        }
        if (!targetTeacher.isAvailable) {
          throw AppError.conflict(
            `Không thể phân công giảng viên "${targetTeacher.fullName}": ${targetTeacher.conflictReason}. Vui lòng chọn giảng viên khác hoặc chuyển khung giờ ca thi.`
          );
        }
        validatedExaminerId = targetTeacher.teacherId;
      }

      // 5. Tạo lịch thi mới (kèm bắt ngoại lệ ràng buộc CSDL 23505 / 23514)
      let createdTest: PlacementTestWithDetails;
      try {
        createdTest = await PlacementTestRepository.create({
          leadId: dto.leadId,
          testDate: dto.testDate,
          timeSlot: dto.timeSlot,
          room,
          testType,
          examinerId: validatedExaminerId,
          notes: dto.notes,
        });
      } catch (err: any) {
        if (err?.code === '23505') {
          throw AppError.conflict(
            `Thí sinh "${lead.fullName}" đã có lịch thi đang hoạt động hoặc bị trùng ca thi (${dto.testDate} - ${dto.timeSlot}) theo ràng buộc CSDL (BR-03).`
          );
        }
        if (err?.code === '23514') {
          throw AppError.badRequest(
            `Phòng thi "${room}" trong ca "${dto.timeSlot}" ngày ${dto.testDate} đã đạt sức chứa tối đa (${MAX_ROOM_CAPACITY}) theo ràng buộc CSDL (BR-03).`
          );
        }
        throw err;
      }

      // 6. Tự động đồng bộ trạng thái Lead sang "TEST_SCHEDULED" (Khớp với SRS FR-TEST-01 & BPMN)
      if (lead.pipelineStage !== 'ENROLLED' && lead.pipelineStage !== 'LOST') {
        try {
          await LeadRepository.updateStatus(dto.leadId, 'TEST_SCHEDULED');
        } catch (err: any) {
          logger.warn('Cập nhật pipelineStage sang TEST_SCHEDULED cho Lead thất bại:', err.message);
        }
      }

      // 7. Ghi nhận vào Nhật ký chăm sóc (Interaction Log)
      try {
        await LeadRepository.createInteraction(dto.leadId, userId, {
          interactionType: 'SYSTEM_NOTE',
          potentialLevel: 'HOT',
          content: `Đã đặt lịch hẹn kiểm tra trình độ (${testType}) vào ngày ${dto.testDate} (${dto.timeSlot}) tại ${room}.`,
        });
      } catch (err: any) {
        logger.warn('Ghi log tương tác đặt lịch thi thất bại:', err.message);
      }

      logger.info(
        `✅ Đặt lịch thi thành công: Test ID=${createdTest.id} cho Lead "${lead.fullName}" ngày ${dto.testDate} (${dto.timeSlot})`
      );

      return createdTest;
    });
  }

  /**
   * Lấy danh sách các bài thi phân trang, lọc theo ngày/tuần/phòng/thí sinh
   */
  static async getTests(filters: PlacementTestFilterQuery): Promise<PaginatedPlacementTests> {
    return PlacementTestRepository.findAll(filters);
  }

  /**
   * Lấy chi tiết bài thi theo ID (kèm thông tin lớp học gợi ý nếu đã có điểm)
   */
  static async getTestById(
    id: number
  ): Promise<{ test: PlacementTestWithDetails; recommendedClasses?: ClassSummary[] }> {
    const test = await PlacementTestRepository.findById(id);
    if (!test) {
      throw AppError.notFound(`Không tìm thấy bài thi với ID = ${id}`);
    }

    let recommendedClasses: ClassSummary[] = [];
    if (test.suggestedCourseId) {
      recommendedClasses = await PlacementTestRepository.getOpenClassesByCourseId(
        test.suggestedCourseId
      );
    }

    return { test, recommendedClasses };
  }

  /**
   * Điểm danh thí sinh trong ca thi (PRESENT / ABSENT / CANCELLED)
   */
  static async updateAttendance(
    id: number,
    dto: UpdateAttendanceDto,
    userId: number,
    userRole: string
  ): Promise<PlacementTestWithDetails> {
    const test = await PlacementTestRepository.findById(id);
    if (!test) {
      throw AppError.notFound(`Không tìm thấy bài thi với ID = ${id}`);
    }

    if (userRole?.toUpperCase() === 'TEACHER' && test.examinerId !== userId) {
      throw AppError.forbidden('Giảng viên chỉ được cập nhật điểm danh cho thí sinh được phân công phụ trách');
    }

    const validStatuses = ['SCHEDULED', 'PRESENT', 'ABSENT', 'CANCELLED'];
    if (!validStatuses.includes(dto.attendanceStatus)) {
      throw AppError.badRequest(
        `Trạng thái điểm danh không hợp lệ. Các giá trị cho phép: ${validStatuses.join(', ')}`
      );
    }

    const updated = await PlacementTestRepository.updateAttendance(
      id,
      dto.attendanceStatus,
      dto.notes
    );

    if (!updated) {
      throw AppError.internal('Cập nhật trạng thái điểm danh thất bại');
    }

    // Nếu vắng mặt, ghi log để Sales gọi hẹn lịch lại theo BPMN EX-03
    if (dto.attendanceStatus === 'ABSENT') {
      try {
        await LeadRepository.createInteraction(test.leadId, userId, {
          interactionType: 'SYSTEM_NOTE',
          potentialLevel: 'WARM',
          content: `Thí sinh vắng mặt ca thi ngày ${test.testDate} (${test.timeSlot}). Ghi chú: ${dto.notes || 'Không có'}. Cần liên hệ sắp xếp ca thi lại.`,
        });
      } catch (err: any) {
        logger.warn('Ghi log điểm danh vắng mặt thất bại:', err.message);
      }
    }

    logger.info(`✅ Điểm danh bài thi ID=${id}: Trạng thái = ${dto.attendanceStatus}`);
    return updated;
  }

  /**
   * Thuật toán tự động đề xuất khóa học phù hợp dựa trên phổ điểm và mục tiêu (UC-SYS-03)
   */
  static async recommendCourse(
    overallScore: number,
    testType: string,
    leadInterest?: string
  ): Promise<CourseRecommendation> {
    const allCourses = await PlacementTestRepository.getActiveCourses();

    if (allCourses.length === 0) {
      throw AppError.notFound('Hệ thống chưa có khóa học nào đang mở kích hoạt');
    }

    // Ưu tiên lọc khóa học theo Test Type / Nhu cầu của học viên
    const targetCategory = (leadInterest || testType).toUpperCase();
    let eligibleCourses = allCourses;

    if (targetCategory.includes('IELTS')) {
      eligibleCourses = allCourses.filter((c) => c.courseCode.includes('IELTS'));
    } else if (targetCategory.includes('TOEIC')) {
      eligibleCourses = allCourses.filter((c) => c.courseCode.includes('TOEIC'));
    } else if (targetCategory.includes('COMM')) {
      eligibleCourses = allCourses.filter((c) => c.courseCode.includes('COMM'));
    }

    if (eligibleCourses.length === 0) {
      eligibleCourses = allCourses;
    }

    // Thuật toán so khớp điểm đầu vào:
    // Tìm khóa học mà overallScore nằm trong khoảng [minEntryScore, maxEntryScore]
    let matchedCourse: CourseSummary | undefined;
    let matchReason = '';

    // 1. So khớp chính xác trong khoảng entry score
    matchedCourse = eligibleCourses.find(
      (c) =>
        c.minEntryScore !== null &&
        c.maxEntryScore !== null &&
        overallScore >= c.minEntryScore &&
        overallScore <= c.maxEntryScore
    );

    if (matchedCourse) {
      matchReason = `Điểm Overall ${overallScore} phù hợp hoàn hảo với chuẩn đầu vào (${matchedCourse.minEntryScore} - ${matchedCourse.maxEntryScore}) của khóa học. Mục tiêu đầu ra: ${matchedCourse.targetOutput}.`;
    } else {
      // 2. Nếu điểm thấp hơn mức tối thiểu của tất cả các khóa -> Khuyên học khóa Foundation thấp nhất
      const sortedByMin = [...eligibleCourses].sort(
        (a, b) => (a.minEntryScore ?? 0) - (b.minEntryScore ?? 0)
      );
      const lowestCourse = sortedByMin[0];

      if (lowestCourse && overallScore < (lowestCourse.minEntryScore ?? 0)) {
        matchedCourse = lowestCourse;
        matchReason = `Điểm Overall ${overallScore} cần củng cố nền tảng cơ bản trước. Đề xuất học khóa Nền tảng ${lowestCourse.courseName} để xây dựng kiến thức cốt lõi.`;
      } else {
        // 3. Nếu điểm cao hơn mức tối đa của tất cả các khóa -> Khuyên học khóa Nâng cao cao nhất
        const highestCourse = sortedByMin[sortedByMin.length - 1];
        matchedCourse = highestCourse;
        matchReason = `Điểm Overall ${overallScore} đạt mức xuất sắc. Đề xuất khóa học Chuyên sâu ${highestCourse.courseName} để chinh phục mục tiêu cao nhất.`;
      }
    }

    // Lấy danh sách các lớp học mở khả dụng cho khóa học này
    const availableClasses = await PlacementTestRepository.getOpenClassesByCourseId(
      matchedCourse.id
    );

    return {
      course: matchedCourse,
      matchScore: overallScore,
      matchReason,
      availableClasses,
    };
  }

  /**
   * Nhập điểm 4 kỹ năng & Kích hoạt Thuật toán Đề xuất Khóa học (UC-02 / UC-SYS-03)
   */
  static async recordScore(
    id: number,
    dto: RecordScoreDto,
    userId: number,
    userRole: string
  ): Promise<{ test: PlacementTestWithDetails; recommendation: CourseRecommendation }> {
    const test = await PlacementTestRepository.findById(id);
    if (!test) {
      throw AppError.notFound(`Không tìm thấy bài thi với ID = ${id}`);
    }

    if (userRole?.toUpperCase() === 'TEACHER' && test.examinerId !== userId) {
      throw AppError.forbidden('Giảng viên chỉ được nhập điểm cho thí sinh được phân công phụ trách');
    }

    // Quy tắc nghiệp vụ BR-05 (UML-02): Không thể nhập điểm nếu trạng thái thí sinh đang là Vắng mặt hoặc Đã hủy
    if (test.attendanceStatus === 'ABSENT' || test.attendanceStatus === 'CANCELLED') {
      throw AppError.badRequest(
        `Theo quy tắc BR-05, không thể nhập điểm khi trạng thái thí sinh đang là "${test.attendanceStatus}". Vui lòng cập nhật điểm danh sang Có mặt (PRESENT) trước khi chấm điểm.`
      );
    }

    // Kiểm tra thang điểm hợp lệ (0.0 - 9.0)
    const scoreFields: Array<[string, number | undefined]> = [
      ['Listening', dto.listeningScore],
      ['Reading', dto.readingScore],
      ['Writing', dto.writingScore],
      ['Speaking', dto.speakingScore],
      ['Overall', dto.overallScore],
    ];

    for (const [name, val] of scoreFields) {
      if (typeof val === 'number') {
        if (isNaN(val) || val < 0.0 || val > 9.0) {
          throw AppError.badRequest(`Điểm ${name} không hợp lệ (${val}). Điểm số phải từ 0.0 đến 9.0`);
        }
      }
    }

    // Tự động tính Overall Score theo chuẩn quốc tế nếu chưa được nhập thủ công
    let overallScore = dto.overallScore;
    if (typeof overallScore !== 'number') {
      overallScore =
        this.calculateIeltsOverall(
          dto.listeningScore ?? test.listeningScore,
          dto.readingScore ?? test.readingScore,
          dto.writingScore ?? test.writingScore,
          dto.speakingScore ?? test.speakingScore
        ) ?? undefined;
    }

    const effectiveOverall = overallScore ?? 0.0;

    // Kích hoạt thuật toán tự động gợi ý khóa học (UC-SYS-03)
    let suggestedCourseId = dto.suggestedCourseId;
    let recommendation: CourseRecommendation;

    if (!suggestedCourseId) {
      recommendation = await this.recommendCourse(
        effectiveOverall,
        test.testType,
        test.leadInterest
      );
      suggestedCourseId = recommendation.course.id;
    } else {
      const allCourses = await PlacementTestRepository.getActiveCourses();
      const chosen = allCourses.find((c) => c.id === suggestedCourseId);
      if (!chosen) {
        throw AppError.notFound(`Không tìm thấy khóa học với ID = ${suggestedCourseId}`);
      }
      const openClasses = await PlacementTestRepository.getOpenClassesByCourseId(chosen.id);
      recommendation = {
        course: chosen,
        matchScore: effectiveOverall,
        matchReason: `Khóa học được cán bộ chuyên môn chỉ định thủ công. Mục tiêu đầu ra: ${chosen.targetOutput}.`,
        availableClasses: openClasses,
      };
    }

    // Cập nhật điểm số vào CSDL
    const updated = await PlacementTestRepository.updateScore(id, {
      listeningScore: dto.listeningScore ?? test.listeningScore,
      readingScore: dto.readingScore ?? test.readingScore,
      writingScore: dto.writingScore ?? test.writingScore,
      speakingScore: dto.speakingScore ?? test.speakingScore,
      overallScore: overallScore ?? test.overallScore,
      suggestedCourseId,
      examinerFeedback: dto.examinerFeedback,
    });

    if (!updated) {
      throw AppError.internal('Lưu điểm thi vào hệ thống thất bại');
    }

    // Ghi nhận vào Nhật ký chăm sóc của Lead
    try {
      await LeadRepository.createInteraction(test.leadId, userId, {
        interactionType: 'SYSTEM_NOTE',
        potentialLevel: 'HOT',
        content: `Đã có kết quả Placement Test: Overall ${effectiveOverall} (L: ${updated.listeningScore ?? '-'}, R: ${updated.readingScore ?? '-'}, W: ${updated.writingScore ?? '-'}, S: ${updated.speakingScore ?? '-'}). Đề xuất khóa học: ${recommendation.course.courseName}.`,
      });
    } catch (err: any) {
      logger.warn('Ghi log kết quả điểm thi thất bại:', err.message);
    }

    logger.info(
      `✅ Nhập điểm thi thành công ID=${id}: Overall=${overallScore}, Đề xuất khóa học "${recommendation.course.courseName}"`
    );

    return { test: updated, recommendation };
  }

  /**
   * Hủy lịch thi
   */
  static async cancelTest(id: number, userId: number): Promise<boolean> {
    const test = await PlacementTestRepository.findById(id);
    if (!test) {
      throw AppError.notFound(`Không tìm thấy bài thi với ID = ${id}`);
    }

    const success = await PlacementTestRepository.cancel(id);
    if (success) {
      try {
        await LeadRepository.createInteraction(test.leadId, userId, {
          interactionType: 'SYSTEM_NOTE',
          potentialLevel: 'COLD',
          content: `Đã hủy lịch thi ngày ${test.testDate} (${test.timeSlot}).`,
        });
      } catch (err: any) {
        logger.warn('Ghi log hủy lịch thi thất bại:', err.message);
      }
    }
    return success;
  }

  /**
   * Xóa hoàn toàn một thí sinh khỏi ca thi
   */
  static async deleteTest(id: number): Promise<boolean> {
    return PlacementTestRepository.delete(id);
  }

  /**
   * Hủy và xóa toàn bộ một ca thi
   */
  static async deleteShift(date: string, timeSlot: string, room?: string): Promise<number> {
    return PlacementTestRepository.deleteShift(date, timeSlot, room);
  }

  /**
   * Lấy tình trạng sức chứa ca thi & phòng thi theo khoảng thời gian (phục vụ Calendar View)
   */
  static async getShiftsAvailability(
    startDate: string,
    endDate: string,
    room?: string
  ): Promise<ShiftSlotAvailability[]> {
    if (!startDate || !endDate) {
      const today = new Date();
      startDate = today.toISOString().split('T')[0];
      const nextWeek = new Date(today);
      nextWeek.setDate(nextWeek.getDate() + 14);
      endDate = nextWeek.toISOString().split('T')[0];
    }
    return PlacementTestRepository.getShiftsAvailability(startDate, endDate, room);
  }

  /**
   * Kiểm tra Giảng viên rảnh/bận cho 1 ca thi cụ thể (check trùng lịch dạy lớp & ca test phòng khác)
   * Nếu TẤT CẢ giảng viên đều bận -> tự động quét và gợi ý các khung giờ còn GV rảnh gần nhất.
   */
  static async getAvailableExaminers(
    date: string,
    timeSlot: string,
    room?: string,
    excludeTestId?: number
  ): Promise<ExaminerAvailabilityResponse> {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw AppError.badRequest('Ngày thi không hợp lệ (định dạng YYYY-MM-DD)');
    }
    if (!timeSlot || !timeSlot.trim()) {
      throw AppError.badRequest('Khung giờ thi (timeSlot) không được để trống');
    }

    const weekStart = addDaysToIso(date, -3);
    const weekEnd = addDaysToIso(date, 4);

    const [teachers, activeClasses, rangeTests] = await Promise.all([
      PlacementTestRepository.getActiveTeachers(),
      PlacementTestRepository.getActiveClassesForConflict(),
      PlacementTestRepository.getTestsInDateRangeForConflict(weekStart, weekEnd),
    ]);

    const evaluateSlot = (targetDate: string, targetSlot: string, targetRoom?: string): ExaminerAvailabilityItem[] => {
      const weekday = getWeekdayFromIso(targetDate);
      const normTargetRoom = (targetRoom || '').trim().toLowerCase();

      return teachers
        .map((teacher): ExaminerAvailabilityItem => {
          const weeklyTestsCount = rangeTests.filter((t) => t.examinerId === teacher.id).length;

          // 1. Check trùng lịch dạy các lớp đang hoạt động
          const conflictingClass = activeClasses.find((cls) => {
            if (!teacherMatchesClass(cls.teacherName, teacher.fullName)) return false;
            const days = SCHEDULE_DAY_MAP[cls.scheduleDays] || [];
            if (!days.includes(weekday)) return false;
            if (cls.startDate && cls.startDate.split('T')[0] > targetDate) return false;
            return timeSlotsOverlap(cls.timeSlot, targetSlot);
          });

          if (conflictingClass) {
            return {
              teacherId: teacher.id,
              fullName: teacher.fullName,
              email: teacher.email,
              phoneNumber: teacher.phoneNumber,
              isAvailable: false,
              conflictType: 'CLASS',
              conflictReason: `Bận dạy lớp ${conflictingClass.classCode} (${conflictingClass.timeSlot})`,
              weeklyTestsCount,
            };
          }

          // 2. Check trùng ca test ở PHÒNG KHÁC trong cùng ngày & khung giờ
          const conflictingTest = rangeTests.find((t) => {
            if (t.examinerId !== teacher.id) return false;
            if (excludeTestId && t.id === excludeTestId) return false;
            if (t.testDate.split('T')[0] !== targetDate) return false;
            if (!timeSlotsOverlap(t.timeSlot, targetSlot)) return false;
            // Nếu cùng 1 phòng thi (ghép chung ca) thì giảng viên đó có thể phụ trách luôn cả ca
            const normTestRoom = (t.room || '').trim().toLowerCase();
            if (normTargetRoom && normTestRoom && normTargetRoom === normTestRoom) {
              return false;
            }
            return true;
          });

          if (conflictingTest) {
            return {
              teacherId: teacher.id,
              fullName: teacher.fullName,
              email: teacher.email,
              phoneNumber: teacher.phoneNumber,
              isAvailable: false,
              conflictType: 'OTHER_TEST',
              conflictReason: `Đang coi thi tại ${conflictingTest.room || 'phòng khác'} (${conflictingTest.timeSlot})`,
              weeklyTestsCount,
            };
          }

          return {
            teacherId: teacher.id,
            fullName: teacher.fullName,
            email: teacher.email,
            phoneNumber: teacher.phoneNumber,
            isAvailable: true,
            conflictType: 'NONE',
            conflictReason: null,
            weeklyTestsCount,
          };
        })
        .sort((a, b) => {
          if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
          if (a.weeklyTestsCount !== b.weeklyTestsCount) return a.weeklyTestsCount - b.weeklyTestsCount;
          return a.fullName.localeCompare(b.fullName, 'vi');
        });
    };

    const evaluatedTeachers = evaluateSlot(date, timeSlot, room);
    const availableCount = evaluatedTeachers.filter((t) => t.isAvailable).length;
    const allBusy = availableCount === 0;

    // Nếu TẤT CẢ giảng viên đều bận -> tự động tìm tối đa 4 khung giờ thay thế còn GV rảnh trong 4 ngày tới
    const suggestedSlots: AlternativeSlotSuggestion[] = [];
    if (allBusy && teachers.length > 0) {
      for (let offset = 0; offset <= 3 && suggestedSlots.length < 4; offset++) {
        const candDate = addDaysToIso(date, offset);
        for (const candSlot of STANDARD_TEST_SLOTS) {
          if (offset === 0 && candSlot === timeSlot) continue;
          const res = evaluateSlot(candDate, candSlot, room);
          const freeList = res.filter((t) => t.isAvailable);
          if (freeList.length > 0) {
            suggestedSlots.push({
              date: candDate,
              timeSlot: candSlot,
              availableTeachersCount: freeList.length,
              sampleTeacherNames: freeList.slice(0, 2).map((t) => t.fullName),
            });
            if (suggestedSlots.length >= 4) break;
          }
        }
      }
    }

    return {
      date,
      timeSlot,
      room,
      teachers: evaluatedTeachers,
      availableCount,
      allBusy,
      suggestedSlots,
    };
  }

  /**
   * Phân công (hoặc chuyển sang Giáo vụ trực tiếp) Giảng viên phụ trách ca test
   */
  static async assignExaminer(
    testId: number,
    examinerId: number | null,
    userId: number
  ): Promise<PlacementTestWithDetails> {
    const test = await PlacementTestRepository.findById(testId);
    if (!test) {
      throw AppError.notFound(`Không tìm thấy bài thi với ID = ${testId}`);
    }

    let examinerNameLog = 'Giáo vụ trực tiếp / Chờ phân công';
    if (examinerId !== null) {
      const availability = await this.getAvailableExaminers(
        test.testDate.split('T')[0],
        test.timeSlot,
        test.room || undefined,
        test.id
      );
      const target = availability.teachers.find((t) => t.teacherId === examinerId);
      if (!target) {
        throw AppError.notFound(`Không tìm thấy giảng viên đang hoạt động với ID = ${examinerId}`);
      }
      if (!target.isAvailable) {
        throw AppError.conflict(
          `Không thể phân công giảng viên "${target.fullName}": ${target.conflictReason}.`
        );
      }
      examinerNameLog = target.fullName;
    }

    const updated = await PlacementTestRepository.updateExaminer(testId, examinerId);
    if (!updated) {
      throw AppError.internal('Cập nhật phân công giảng viên chấm thi thất bại');
    }

    try {
      await LeadRepository.createInteraction(test.leadId, userId, {
        interactionType: 'SYSTEM_NOTE',
        potentialLevel: 'WARM',
        content: `Phân công giám khảo Placement Test (${test.testDate} · ${test.timeSlot}): ${examinerNameLog}.`,
      });
    } catch (err: any) {
      logger.warn('Ghi log phân công giám khảo thất bại:', err.message);
    }

    logger.info(`✅ Đã phân công giám khảo bài thi ID=${testId}: ${examinerNameLog}`);
    return updated;
  }
}
