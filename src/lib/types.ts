export type GradeLevel = 9 | 10;
export type SubjectSelection = 'Mathematics' | 'Science' | 'Both';
export type CoreSubject = 'Mathematics' | 'Science';
export type QuestionType = 'mcq' | 'long_answer';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface ChapterMeta {
  id: number;
  name: string;
  weightage: string;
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
