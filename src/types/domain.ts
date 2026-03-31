import type { UserRole } from './auth';

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FileAttachment {
  url: string;
  key: string;
  name: string;
  mimeType: string | null;
  provider: 'local' | 'cloudinary';
}

export interface School {
  id: string;
  name: string;
  slug: string;
  contactEmail: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface SchoolAdminSummary {
  membershipId: string;
  userId: string;
  schoolId: string;
  role: 'school_admin';
  status: 'pending' | 'active' | 'inactive';
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  email: string;
  isActive: boolean;
  schoolName?: string | null;
}

export interface AdminUserMembership {
  membershipId: string;
  userId: string;
  schoolId: string;
  role: UserRole;
  status: 'pending' | 'active' | 'inactive';
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  email: string;
  isActive: boolean;
  schoolName?: string | null;
  linkedStudents?: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  }>;
  linkedParents?: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  }>;
}

export interface SchoolConfig {
  id: string;
  schoolId: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  principalName: string | null;
  gradingScale: 'numeric_20' | 'numeric_10' | 'literal';
  schoolRules: string;
}

export interface User {
  id: string;
  schoolId: string | null;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

export interface LinkedStudent {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  classIds: string[];
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  phoneNumber: string | null;
  email: string;
  avatarUrl: string | null;
}

export interface FamilyLinks {
  parents: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  }>;
  children: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  }>;
}

export interface AcademicCycle {
  id: string;
  schoolId: string;
  name: string;
  year: number;
  term: string | null;
  startDate: string | null;
  endDate: string | null;
  isClosed: boolean;
  createdAt: string;
}

export type GradeLevel = 'initial' | 'primary' | 'secondary';

export interface AcademicGrade {
  id: string;
  schoolId: string;
  name: string;
  level: GradeLevel;
  order: number;
  description: string | null;
  isActive: boolean;
}

export interface Course {
  id: string;
  schoolId: string;
  name: string;
  code: string | null;
  area: string | null;
  isActive: boolean;
}

export interface GradeCourseConfig {
  id: string;
  schoolId: string;
  gradeId: string;
  courseId: string;
  isRequired: boolean;
  weeklyHours: number | null;
  order: number;
  isActive: boolean;
  course?: Course | null;
}

export interface Section {
  id: string;
  schoolId: string;
  cycleId: string;
  gradeId: string;
  name: string;
  capacity: number | null;
  isActive: boolean;
  grade?: AcademicGrade | null;
  cycle?: AcademicCycle | null;
}

export interface SchoolClass {
  id: string;
  schoolId: string;
  cycleId: string;
  gradeId: string;
  sectionId: string;
  courseId: string | null;
  name: string;
  subject: string | null;
  displayName: string | null;
  teacherId: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Schedule {
  id: string;
  classId: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  room: string | null;
}

export interface Enrollment {
  id: string;
  cycleId: string;
  sectionId: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  birthDate: string | null;
  notes: string | null;
  status: 'pending' | 'accepted' | 'rejected';
  studentUserId: string | null;
  expedient: Record<string, unknown>;
  createdAt: string;
  cycle?: AcademicCycle | null;
  section?: Section | null;
}

export interface AttendanceRecord {
  id: string;
  classId: string;
  studentId: string;
  student?: User;
  attendanceDate: string;
  status: 'present' | 'absent' | 'late';
  remarks: string | null;
  createdAt: string;
}

export interface Announcement {
  id: string;
  schoolId: string;
  classId: string;
  teacherId: string | null;
  title: string;
  message: string;
  type: 'announcement' | 'reminder' | 'material' | 'link';
  linkUrl: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentMimeType: string | null;
  attachments: FileAttachment[];
  createdAt: string;
}

export interface StudentAnnouncement {
  id: string;
  classId: string;
  title: string;
  message: string;
  type: 'announcement' | 'reminder' | 'material' | 'link';
  linkUrl: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentMimeType: string | null;
  attachments: FileAttachment[];
  createdAt: string;
}

export interface ParentAnnouncement extends StudentAnnouncement {
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
}

export interface AnnouncementComment {
  id: string;
  announcementId: string;
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  message: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  schoolId: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface Task {
  id: string;
  classId: string;
  teacherId: string | null;
  title: string;
  description: string;
  taskType: 'homework' | 'practice' | 'exam' | 'project' | 'participation' | 'other';
  submissionMode: 'student_submission' | 'teacher_only';
  affectsGrade: boolean;
  maxScore: number | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  attachmentMimeType: string | null;
  attachments: FileAttachment[];
  dueDate: string;
  createdAt: string;
}

export interface StudentTask extends Task {
  myRawScore: number | null;
  myScaledScore: string | null;
  myFeedback: string | null;
  myGradedAt: string | null;
}

export interface ParentTask extends Task {
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
  myRawScore: number | null;
  myScaledScore: string | null;
  myFeedback: string | null;
  myGradedAt: string | null;
  submissionStatus: 'pending' | 'submitted' | 'late';
  submissionContent: string | null;
  submittedAt: string | null;
}

export interface TaskSubmission {
  id: string;
  taskId: string;
  studentId: string;
  content: string | null;
  status: 'pending' | 'submitted' | 'late';
  submittedAt: string | null;
}

export interface TaskGrade {
  studentId: string;
  rawScore: number | null;
  scaledScore: string | null;
  feedback: string | null;
  gradedAt: string | null;
}

export interface TaskGradebookStudent extends TaskGrade {
  firstName: string;
  lastName: string;
  email: string;
  submissionStatus: 'pending' | 'submitted' | 'late';
  submissionContent: string | null;
  submittedAt: string | null;
}

export interface TaskGradebook {
  task: Task;
  students: TaskGradebookStudent[];
}

export interface GradeRecord {
  id: string;
  classId: string;
  studentId: string;
  cycleId: string;
  evaluationName: string;
  rawScore: number;
  scaledScore: string;
  isClosed: boolean;
  createdAt: string;
}

export interface GradeSummaryConfig {
  id: string;
  classId: string;
  cycleId: string;
  examsWeight: number;
  participationsWeight: number;
  tasksWeight: number;
  passingScore: number;
  minimumAttendancePercentage: number;
  isClosed: boolean;
}

export interface GradeSummaryStudent {
  studentId: string;
  firstName: string;
  lastName: string;
  email: string;
  examsAverage: number;
  participationsAverage: number;
  tasksAverage: number;
  finalScore: number;
  finalScaledScore: string;
  latestFeedback: string | null;
  latestFeedbackTaskTitle: string | null;
  attendedRecords: number;
  totalAttendanceRecords: number;
  attendancePercentage: number;
  status: 'passed' | 'failed' | 'failed_attendance' | 'failed_both';
  gradedActivities: number;
}

export interface GradeClassSummary {
  classId: string;
  cycleId: string;
  config: GradeSummaryConfig;
  students: GradeSummaryStudent[];
}

export interface ParentGradeSummary extends GradeClassSummary {
  studentId: string;
  studentFirstName: string;
  studentLastName: string;
}

export interface Incident {
  id: string;
  studentId: string;
  reportedById: string | null;
  severity: 'minor' | 'moderate' | 'severe';
  description: string;
  createdAt: string;
}

export interface ReportAttendanceKpi {
  cycleId: string;
  totalRecords: number;
  attendedRecords: number;
  attendancePercentage: number;
}

export interface ReportGradesKpi {
  cycleId: string;
  overallAverage: number;
  averagesByGrade: Array<{
    gradeId: string;
    gradeName: string;
    average: number;
  }>;
}

export interface ReportPendingTasksKpi {
  totalPendingTasks: number;
  pendingByClass: Array<{
    classId: string;
    className: string;
    total: number;
  }>;
}

export interface ReportDisciplineKpi {
  cycleId: string;
  totalIncidents: number;
  bySeverity: {
    minor: number;
    moderate: number;
    severe: number;
  };
}

export interface IssuedDocument {
  id: string;
  templateId: string | null;
  studentId: string;
  issuedById: string | null;
  documentType: string;
  title: string;
  fileUrl: string;
  createdAt: string;
}
