export type GradeLevel = 9 | 10;
export type CoreSubject = 'Mathematics' | 'Science';
export type SubjectSelection = CoreSubject;
export type QuestionType = 'mcq' | 'long_answer';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface ChapterMeta {
  id: number;
  name: string;
  weightage: string;
}

export interface BackendChapterOut {
  id: number;
  name: string;
  book_id: number;
  grade: number | null;
  subject: string | null;
}

export interface DiagnosticQuestion {
  id: string;
  grade: GradeLevel;
  subject: CoreSubject;
  chapterId: number;
  chapter: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  marks: number;
  prompt: string;
  options?: string[];
  sampleVoiceTranscript?: string;
}

export interface MockQuestionFull extends DiagnosticQuestion {
  correctIndex?: number;
  explanation?: string;
  rubricKeywords?: string[];
  modelAnswer?: string;
  practiceTip: string;
}

export interface LeadUserPayload {
  name: string;
  mobileNumber: string;
  grade: GradeLevel;
  interestedSubjects: CoreSubject[];
  utm?: Record<string, string>;
}

export interface LeadUserResponse {
  userId: string;
  name: string;
  mobileNumber: string;
  grade: GradeLevel;
  interestedSubjects: CoreSubject[];
  otpRequired: boolean;
}

export interface TestGenerationPayload {
  userId: string;
  grade: GradeLevel;
  subject: SubjectSelection;
  difficulty: DifficultyLevel[];
  type: QuestionType[];
  chapters: number[];
  total_questions?: number;
}

export interface GeneratedTestResponse {
  testId: string;
  grade: GradeLevel;
  subject: SubjectSelection;
  estimatedMinutes: number;
  questions: DiagnosticQuestion[];
}

export interface StudentAnswerPayload {
  questionId: string;
  type: QuestionType;
  selectedIndex?: number;
  textAnswer?: string;
  inputMode: 'tap' | 'voice' | 'typed';
  voiceDurationSec?: number;
}

export interface TopicDiagnosis {
  chapter: string;
  subject: CoreSubject;
  accuracyPct: number;
  practiceTip: string;
}

export interface QuestionReviewItem {
  questionId: string;
  chapter: string;
  subject: CoreSubject;
  type: QuestionType;
  prompt: string;
  marks: number;
  earnedMarks: number;
  status: 'strong' | 'needs_attention' | 'weak';
  inputMode: 'tap' | 'voice' | 'typed';
  studentAnswer: string;
  correctAnswer: string;
  explanation: string;
  matchedKeywords: string[];
  missingKeywords: string[];
}

export interface PracticePlanStep {
  priority: string;
  title: string;
  action: string;
}

export interface DiagnosticReportResponse {
  testId: string;
  readinessPct: number;
  earnedMarks: number;
  totalMarks: number;
  strongTopics: TopicDiagnosis[];
  attentionTopics: TopicDiagnosis[];
  weakTopics: TopicDiagnosis[];
  questionReviews: QuestionReviewItem[];
  recommendedPlan: PracticePlanStep[];
}

export interface CallbackRequestPayload {
  userId: string;
  name: string;
  mobileNumber: string;
  grade: GradeLevel;
  weakTopics: string[];
  preferredSlot: string;
}

export interface CallbackResponse {
  booked: boolean;
  referenceId: string;
  message: string;
}

export type TestAttemptStatus = 'in_progress' | 'submitted' | 'graded';

export interface LeadRecord {
  id: number;
  mobile_number: string;
  name: string;
  grade: number;
  interested_subjects: string[];
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: number;
  lead_id: number;
  free_test_attempts: number;
  strengths: string[];
  weaknesses: string[];
  lead: LeadRecord | null;
  created_at: string;
  updated_at: string;
}

export interface UserStrengthsPayload {
  strengths: string[];
  weaknesses: string[];
}

export interface TopicPerformance {
  chapter_id: number | null;
  topic: string;
  question_count: number;
  earned_score: number;
  max_score: number;
  accuracy: number;
  status: 'strong' | 'average' | 'weak';
}

export interface UserPerformanceResponse {
  strengths: string[];
  weaknesses: string[];
  topics: TopicPerformance[];
}

export interface TestAttemptSummary {
  id: number;
  user_id: number;
  grade: number;
  subject: string;
  chapter_ids: number[];
  status: TestAttemptStatus;
  score: number | null;
  max_score: number | null;
  started_at: string;
  submitted_at: string | null;
}

export type TestAttemptDetail =
  | {
      status: 'in_progress';
      test: GeneratedTestResponse;
    }
  | {
      status: 'submitted' | 'graded';
      report: DiagnosticReportResponse;
    };
