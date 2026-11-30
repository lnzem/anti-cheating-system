export const UserRole = {
  ADMIN: "ADMIN",
  STUDENT: "STUDENT",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const ExamSessionStatus = {
  IN_PROGRESS: "IN_PROGRESS",
  SUBMITTED: "SUBMITTED",
  FLAGGED: "FLAGGED",
} as const;
export type ExamSessionStatus =
  (typeof ExamSessionStatus)[keyof typeof ExamSessionStatus];

export const ViolationType = {
  TAB_SWITCH: "TAB_SWITCH",
  COPY_PASTE: "COPY_PASTE",
  RIGHT_CLICK: "RIGHT_CLICK",
  FULLSCREEN_EXIT: "FULLSCREEN_EXIT",
  FACE_NOT_DETECTED: "FACE_NOT_DETECTED",
  MULTIPLE_FACES: "MULTIPLE_FACES",
  DEVTOOLS_OPEN: "DEVTOOLS_OPEN",
  WINDOW_BLUR: "WINDOW_BLUR",
  KEYBOARD_SHORTCUT: "KEYBOARD_SHORTCUT",
  PRINT_SCREEN: "PRINT_SCREEN",
} as const;
export type ViolationType = (typeof ViolationType)[keyof typeof ViolationType];

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number;
  points: number;
}

export interface User {
  id: string;
  email: string;
  password?: string;
  name: string;
  role: UserRole;
  createdAt?: Date | string;
}

export type PublicUser = Omit<User, "password">;

export interface Exam {
  id: string;
  title: string;
  description: string;
  duration: number;
  questions: Question[];
  createdById: string;
  createdBy?: { name: string } | PublicUser;
  isActive: boolean;
  createdAt: Date | string;
  updatedAt: Date | string;
  _count?: {
    sessions: number;
  };
}

export type ExamAnswers = Record<string, number>;

export interface ExamSession {
  id: string;
  examId: string;
  studentId: string;
  startedAt: Date | string;
  submittedAt: Date | string | null;
  answers: ExamAnswers | string | null;
  score: number | null;
  status: ExamSessionStatus;
  exam?: Exam;
  student?: { name: string; email: string } | PublicUser;
  violations?: ViolationLog[];
  _count?: {
    violations: number;
  };
}

export interface ViolationLog {
  id: string;
  sessionId: string;
  type: ViolationType;
  description: string;
  timestamp: Date | string;
  metadata?: Record<string, unknown> | string | null;
  session?: ExamSession;
}

export interface AuthTokenPayload {
  userId: string;
  role: UserRole;
  email?: string;
  name?: string;
  iat?: number;
  exp?: number;
}
