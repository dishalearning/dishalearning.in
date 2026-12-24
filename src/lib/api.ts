import { repairBrokenLatexControlChars } from './markdown';
import { QUESTION_BANK, SYLLABUS_DATA } from './mock-data';
import type {
  BackendChapterOut,
  CallbackRequestPayload,
  CallbackResponse,
  ChapterMeta,
  CoreSubject,
  DiagnosticQuestion,
  DiagnosticReportResponse,
  DifficultyLevel,
  GeneratedTestResponse,
  GradeLevel,
  LeadRecord,
  LeadUserPayload,
  LeadUserResponse,
  QuestionReviewItem,
  StudentAnswerPayload,
  SubjectSelection,
  TestAttemptDetail,
  TestAttemptStatus,
  TestAttemptSummary,
  TestGenerationPayload,
  TopicDiagnosis,
  UserPerformanceResponse,
  UserProfile,
  UserStrengthsPayload,
} from './types';

/**
 * API Configuration
 * ---------------------------------------------------------------------------
 * Set `NEXT_PUBLIC_USE_MOCK=true` to fall back to local mock data.
 */
export const API_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000',
  useMock: process.env.NEXT_PUBLIC_USE_MOCK === 'true',
  requireOtp: true,
  endpoints: {
    health: '/health',
    createUser: '/users/create',
    sendOtp: '/users/sendOtp',
    login: '/users/login',
    userProfile: '/users/me',
    userStrengths: '/users/me/strengths',
    userPerformance: '/users/me/performance',
    chapters: '/chapters',
    generateTest: '/tests/generate',
    testHistory: '/tests/history',
    testAttempt: (attemptId: string | number) => `/tests/${attemptId}`,
    submitTest: (attemptId: string | number) => `/tests/${attemptId}/submit`,
    allLeads: '/leads/all',
    requestCallback: '/leads/callback',
  },
};

const TOKEN_STORAGE_KEY = 'disha_access_token_v1';
const LETTERS = ['A', 'B', 'C', 'D'] as const;

interface GlobalResponse<T> {
  success: boolean;
  data: T | null;
  error: unknown;
  trace_id: string | null;
}

interface BackendUserCreationResponse {
  lead_id: number;
  mobile_number: string;
  message: string;
}

interface BackendLoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: UserProfile;
}

interface BackendTestQuestionOut {
  id: number;
  position: number;
  chapter_id: number | null;
  difficulty: DifficultyLevel;
  type: 'mcq' | 'short_answer' | 'long_answer';
  topic: string | null;
  question: string;
  max_score: number;
}

interface BackendTestQuestionResultOut extends BackendTestQuestionOut {
  correct_answer: string;
  user_answer: string | null;
  is_correct: boolean | null;
  awarded_score: number | null;
  feedback: string | null;
}

interface BackendTestAttemptOut {
  id: number;
  user_id: number;
  grade: number;
  subject: string;
  chapter_ids: number[];
  status: 'in_progress' | 'submitted' | 'graded';
  started_at: string;
  questions: BackendTestQuestionOut[];
}

interface BackendTestAttemptResultOut extends TestAttemptSummary {
  questions: BackendTestQuestionResultOut[];
}

class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setAuthToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore storage errors
  }
}

export function hasAuthToken(): boolean {
  return Boolean(getAuthToken());
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function extractErrorMessage(raw: string, status: number): string {
  if (!raw) return `Request failed (${status})`;
  try {
    const parsed = JSON.parse(raw) as {
      detail?: string | Array<{ msg?: string }>;
      error?: string;
    };
    if (typeof parsed.detail === 'string') return parsed.detail;
    if (Array.isArray(parsed.detail) && parsed.detail[0]?.msg) {
      return parsed.detail[0].msg;
    }
    if (typeof parsed.error === 'string') return parsed.error;
  } catch {
    // fall back to raw text
  }
  return raw;
}

async function apiRequest<TData>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown } = {}
): Promise<TData> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_CONFIG.baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new ApiError(extractErrorMessage(errText, res.status), res.status);
  }

  const envelope = (await res.json()) as GlobalResponse<TData>;
  if (!envelope.success || envelope.data === null) {
    throw new ApiError(
      typeof envelope.error === 'string' ? envelope.error : 'Unexpected API response',
      res.status
    );
  }
  return envelope.data;
}

function parseMcqPromptAndOptions(rawQuestion: string): {
  prompt: string;
  options?: string[];
} {
  const repaired = repairBrokenLatexControlChars(rawQuestion).trim();
  const lines = repaired.split(/\r?\n/);
  const stemLines: string[] = [];
  const optionList: string[] = [];
  const optionByLetter: Partial<Record<(typeof LETTERS)[number], string>> = {};
  let lastLetter: (typeof LETTERS)[number] | null = null;
  const optionRe = /^[\(\[]?([A-Da-d])[\)\.\:]\s+(.+)$/;

  for (const line of lines) {
    const optMatch = line.match(optionRe);
    if (optMatch) {
      const letter = optMatch[1].toUpperCase() as (typeof LETTERS)[number];
      const text = optMatch[2].trim();
      lastLetter = letter;
      optionList.push(text);
      optionByLetter[letter] = text;
    } else if (lastLetter !== null && line.trim()) {
      const updated = `${optionByLetter[lastLetter]}\n${line.trim()}`;
      optionByLetter[lastLetter] = updated;
      optionList[optionList.length - 1] = updated;
    } else if (lastLetter === null) {
      stemLines.push(line);
    }
  }

  const orderedByLetter = LETTERS.map((l) => optionByLetter[l]);
  if (orderedByLetter.every((opt): opt is string => Boolean(opt))) {
    return {
      prompt: stemLines.join('\n').trim() || repaired,
      options: orderedByLetter,
    };
  }

  if (optionList.length === 4) {
    return {
      prompt: stemLines.join('\n').trim() || repaired,
      options: optionList,
    };
  }
  return { prompt: repaired };
}

function toCoreSubject(subjectLabel: string): CoreSubject {
  return subjectLabel.toLowerCase().includes('sci') ? 'Science' : 'Mathematics';
}

function toSubjectSelection(subjectLabel: string): SubjectSelection {
  return toCoreSubject(subjectLabel);
}

function mapAttemptToGeneratedTest(
  attempt: BackendTestAttemptOut,
  subjectOverride?: SubjectSelection
): GeneratedTestResponse {
  const questions: DiagnosticQuestion[] = attempt.questions.map((q) => {
    const parsed =
      q.type === 'mcq'
        ? parseMcqPromptAndOptions(q.question)
        : { prompt: q.question };
    return {
      id: String(q.id),
      grade: attempt.grade === 9 ? 9 : 10,
      subject: toCoreSubject(attempt.subject),
      chapterId: q.chapter_id ?? 0,
      chapter: q.topic || (q.chapter_id ? `Chapter ${q.chapter_id}` : attempt.subject),
      type: q.type === 'mcq' ? 'mcq' : 'long_answer',
      difficulty: q.difficulty,
      marks: q.max_score,
      prompt: parsed.prompt,
      options: parsed.options,
    };
  });

  return {
    testId: String(attempt.id),
    grade: attempt.grade === 9 ? 9 : 10,
    subject: subjectOverride || toSubjectSelection(attempt.subject),
    estimatedMinutes: Math.max(5, Math.round(questions.length * 1.2)),
    questions,
  };
}

function buildDiagnosticReport(
  result: BackendTestAttemptResultOut,
  performance: UserPerformanceResponse | null,
  answers: StudentAnswerPayload[] = []
): DiagnosticReportResponse {
  const answerMetaById = new Map(answers.map((item) => [item.questionId, item]));

  const questionReviews: QuestionReviewItem[] = result.questions.map((q) => {
    const meta = answerMetaById.get(String(q.id));
    const parsed =
      q.type === 'mcq'
        ? parseMcqPromptAndOptions(q.question)
        : { prompt: q.question };
    const earned = q.awarded_score ?? 0;
    const reviewStatus: QuestionReviewItem['status'] =
      q.is_correct === true ? 'strong' : 'weak';

    const rawFeedback = q.feedback || '';
    const isRedundantMcqFeedback =
      q.type === 'mcq' &&
      (rawFeedback === 'Correct' ||
        rawFeedback === 'Unanswered' ||
        rawFeedback.startsWith('Incorrect. Correct answer:'));

    return {
      questionId: String(q.id),
      chapter: q.topic || (q.chapter_id ? `Chapter ${q.chapter_id}` : result.subject),
      subject: toCoreSubject(result.subject),
      type: q.type === 'mcq' ? 'mcq' : 'long_answer',
      prompt: parsed.prompt,
      marks: q.max_score,
      earnedMarks: earned,
      status: reviewStatus,
      inputMode: meta?.inputMode || (q.type === 'mcq' ? 'tap' : 'typed'),
      studentAnswer: q.user_answer || 'Skipped',
      correctAnswer: q.correct_answer,
      explanation: isRedundantMcqFeedback ? '' : rawFeedback,
      matchedKeywords: [],
      missingKeywords: [],
    };
  });

  const strongTopics: TopicDiagnosis[] = [];
  const attentionTopics: TopicDiagnosis[] = [];
  const weakTopics: TopicDiagnosis[] = [];

  if (performance) {
    for (const topic of performance.topics) {
      const accuracyPct = Math.round(topic.accuracy * 100);
      const item: TopicDiagnosis = {
        chapter: topic.topic,
        subject: toCoreSubject(result.subject),
        accuracyPct,
        practiceTip: `${topic.earned_score} / ${topic.max_score} marks across ${topic.question_count} questions.`,
      };
      if (topic.status === 'strong') strongTopics.push(item);
      else if (topic.status === 'average') attentionTopics.push(item);
      else weakTopics.push(item);
    }
  }

  const totalMarks =
    result.max_score ?? result.questions.reduce((sum, q) => sum + q.max_score, 0);
  const earnedMarks =
    result.score ?? result.questions.reduce((sum, q) => sum + (q.awarded_score ?? 0), 0);
  const readinessPct = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;

  return {
    testId: String(result.id),
    readinessPct,
    earnedMarks,
    totalMarks,
    strongTopics,
    attentionTopics,
    weakTopics,
    questionReviews,
    recommendedPlan: [
      ...(weakTopics.length > 0
        ? [
            {
              priority: 'Priority 1 · Fix First',
              title: `Rebuild fundamentals in ${weakTopics.map((w) => w.chapter).join(', ')}`,
              action: weakTopics[0].practiceTip,
            },
          ]
        : []),
      ...(attentionTopics.length > 0
        ? [
            {
              priority: 'Priority 2 · Quick Marks',
              title: `Tighten accuracy in ${attentionTopics.map((a) => a.chapter).join(', ')}`,
              action: attentionTopics[0].practiceTip,
            },
          ]
        : []),
      {
        priority: 'Board Habit',
        title: 'Practice timed chapter sets with Disha Faculty',
        action:
          'Review incorrect answers above and re-attempt weak chapters to push accuracy above 70%.',
      },
    ],
  };
}

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) sp.set(k, String(v));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export async function checkHealth(): Promise<{ status: string }> {
  if (!API_CONFIG.useMock) {
    return apiRequest<{ status: string }>(API_CONFIG.endpoints.health);
  }
  return { status: 'ok' };
}

export async function getCurrentUserProfile(): Promise<UserProfile> {
  if (!API_CONFIG.useMock) {
    return apiRequest<UserProfile>(API_CONFIG.endpoints.userProfile);
  }
  await sleep(150);
  return {
    id: 1,
    lead_id: 1,
    free_test_attempts: 0,
    strengths: [],
    weaknesses: [],
    lead: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export async function updateUserStrengths(
  payload: UserStrengthsPayload
): Promise<UserProfile> {
  if (!API_CONFIG.useMock) {
    return apiRequest<UserProfile>(API_CONFIG.endpoints.userStrengths, {
      method: 'PUT',
      body: payload,
    });
  }
  await sleep(150);
  return {
    id: 1,
    lead_id: 1,
    free_test_attempts: 0,
    strengths: payload.strengths,
    weaknesses: payload.weaknesses,
    lead: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

export async function getUserPerformance(): Promise<UserPerformanceResponse> {
  if (!API_CONFIG.useMock) {
    return apiRequest<UserPerformanceResponse>(API_CONFIG.endpoints.userPerformance);
  }
  await sleep(150);
  return { strengths: [], weaknesses: [], topics: [] };
}

export async function getTestHistory(params?: {
  page?: number;
  size?: number;
  status?: TestAttemptStatus;
}): Promise<TestAttemptSummary[]> {
  if (!API_CONFIG.useMock) {
    const qs = buildQueryString({
      page: params?.page,
      size: params?.size,
      status: params?.status,
    });
    return apiRequest<TestAttemptSummary[]>(`${API_CONFIG.endpoints.testHistory}${qs}`);
  }
  await sleep(150);
  return [];
}

export async function getTestAttempt(
  attemptId: string | number
): Promise<TestAttemptDetail> {
  if (!API_CONFIG.useMock) {
    const data = await apiRequest<BackendTestAttemptOut | BackendTestAttemptResultOut>(
      API_CONFIG.endpoints.testAttempt(attemptId)
    );
    if (data.status === 'in_progress') {
      return {
        status: 'in_progress',
        test: mapAttemptToGeneratedTest(data as BackendTestAttemptOut),
      };
    }
    const performance = await getUserPerformance().catch(() => null);
    return {
      status: data.status,
      report: buildDiagnosticReport(data as BackendTestAttemptResultOut, performance),
    };
  }
  throw new ApiError('Mock test attempt lookup is not supported', 404);
}

export async function getAllLeads(params?: {
  page?: number;
  size?: number;
}): Promise<LeadRecord[]> {
  if (!API_CONFIG.useMock) {
    const qs = buildQueryString({
      page: params?.page,
      size: params?.size,
    });
    return apiRequest<LeadRecord[]>(`${API_CONFIG.endpoints.allLeads}${qs}`);
  }
  await sleep(150);
  return [];
}

export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function getChaptersFor(grade: GradeLevel, subject: SubjectSelection): ChapterMeta[] {
  const g = SYLLABUS_DATA[grade] || SYLLABUS_DATA[10];
  return g[subject];
}

let allChaptersCache: BackendChapterOut[] | null = null;
let allChaptersPromise: Promise<BackendChapterOut[]> | null = null;

export function hydrateChaptersCache(rows: BackendChapterOut[]): void {
  if (rows.length > 0 && allChaptersCache === null) {
    allChaptersCache = rows;
  }
}

function filterChaptersFromRows(
  rows: BackendChapterOut[],
  grade: GradeLevel,
  subject: SubjectSelection
): ChapterMeta[] {
  return rows
    .filter((ch) => {
      if (ch.grade !== grade) return false;
      const subj = (ch.subject || '').toLowerCase();
      if (subject === 'Mathematics') return subj.includes('math');
      if (subject === 'Science') return subj.includes('sci');
      return subj.includes('math') || subj.includes('sci');
    })
    .map((ch) => ({
      id: ch.id,
      name: ch.name,
      weightage: ch.subject || 'Board Syllabus',
    }));
}

export async function preloadChapters(): Promise<void> {
  if (API_CONFIG.useMock || allChaptersCache !== null) return;
  if (!allChaptersPromise) {
    allChaptersPromise = apiRequest<BackendChapterOut[]>(API_CONFIG.endpoints.chapters)
      .then((rows) => {
        allChaptersCache = rows;
        return rows;
      })
      .finally(() => {
        allChaptersPromise = null;
      });
  }
  await allChaptersPromise;
}

export function getCachedChaptersFor(
  grade: GradeLevel,
  subject: SubjectSelection
): ChapterMeta[] | null {
  if (API_CONFIG.useMock) return getChaptersFor(grade, subject);
  if (allChaptersCache === null) return null;
  return filterChaptersFromRows(allChaptersCache, grade, subject);
}

export async function fetchChaptersFor(
  grade: GradeLevel,
  subject: SubjectSelection
): Promise<ChapterMeta[]> {
  if (!API_CONFIG.useMock) {
    await preloadChapters();
    return filterChaptersFromRows(allChaptersCache || [], grade, subject);
  }
  return getChaptersFor(grade, subject);
}

export async function sendLoginOtp(
  mobileNumber: string
): Promise<{ mobile_number: string; message: string }> {
  if (!API_CONFIG.useMock) {
    return apiRequest<{ mobile_number: string; message: string }>(
      API_CONFIG.endpoints.sendOtp,
      { method: 'POST', body: { mobileNumber } }
    );
  }
  await sleep(180);
  return { mobile_number: mobileNumber, message: 'OTP generated successfully' };
}

export async function createLeadUser(payload: LeadUserPayload): Promise<LeadUserResponse> {
  if (!API_CONFIG.useMock) {
    let leadId = 0;
    try {
      const created = await apiRequest<BackendUserCreationResponse>(
        API_CONFIG.endpoints.createUser,
        { method: 'POST', body: payload }
      );
      leadId = created.lead_id;
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        await sendLoginOtp(payload.mobileNumber);
      } else {
        throw err;
      }
    }

    return {
      userId: leadId ? String(leadId) : payload.mobileNumber,
      name: payload.name,
      mobileNumber: payload.mobileNumber,
      grade: payload.grade,
      interestedSubjects: payload.interestedSubjects,
      otpRequired: API_CONFIG.requireOtp,
    };
  }

  await sleep(240);
  return {
    userId: `stu_${Date.now().toString(36)}`,
    name: payload.name,
    mobileNumber: payload.mobileNumber,
    grade: payload.grade,
    interestedSubjects: payload.interestedSubjects,
    otpRequired: false,
  };
}

export async function verifyLeadOtp(payload: {
  mobileNumber: string;
  otp: number;
}): Promise<{ verified: boolean; userId?: string; user?: UserProfile }> {
  if (!API_CONFIG.useMock) {
    const loginRes = await apiRequest<BackendLoginResponse>(
      API_CONFIG.endpoints.login,
      { method: 'POST', body: payload }
    );
    setAuthToken(loginRes.access_token);
    return {
      verified: true,
      userId: String(loginRes.user.id),
      user: loginRes.user,
    };
  }
  await sleep(220);
  return { verified: true };
}

export async function generateDiagnosticTest(
  payload: TestGenerationPayload
): Promise<GeneratedTestResponse> {
  if (!API_CONFIG.useMock) {
    const chapters =
      payload.chapters.length > 0
        ? payload.chapters
        : (await fetchChaptersFor(payload.grade, payload.subject)).map((ch) => ch.id);

    if (chapters.length === 0) {
      throw new ApiError(
        `No chapters available in the database for Class ${payload.grade} ${payload.subject}.`,
        404
      );
    }

    const attempt = await apiRequest<BackendTestAttemptOut>(
      API_CONFIG.endpoints.generateTest,
      {
        method: 'POST',
        body: {
          grade: payload.grade,
          subject: payload.subject,
          difficulty: payload.difficulty,
          type: payload.type,
          chapters,
          total_questions: payload.total_questions ?? 40,
        },
      }
    );

    return mapAttemptToGeneratedTest(attempt, payload.subject);
  }

  await sleep(550);

  const grade: GradeLevel = payload.grade === 9 ? 9 : 10;
  const subject: CoreSubject = payload.subject === 'Science' ? 'Science' : 'Mathematics';

  let pool = QUESTION_BANK.filter(
    (q) => q.grade === grade && q.subject === subject
  );

  if (payload.chapters.length > 0) {
    const filtered = pool.filter((q) => payload.chapters.includes(q.chapterId));
    if (filtered.length > 0) pool = filtered;
  }

  const includeMcq = !payload.type || payload.type.length === 0 || payload.type.includes('mcq');
  const includeLong = Boolean(payload.type?.includes('long_answer'));

  const mcqs = includeMcq ? pool.filter((q) => q.type === 'mcq').slice(0, 4) : [];
  const longs = includeLong ? pool.filter((q) => q.type === 'long_answer').slice(0, 1) : [];

  const questions: DiagnosticQuestion[] = [...mcqs, ...longs].map((q) => ({
    id: q.id,
    grade: q.grade,
    subject: q.subject,
    chapterId: q.chapterId,
    chapter: q.chapter,
    type: q.type,
    difficulty: q.difficulty,
    marks: q.marks,
    prompt: q.prompt,
    options: q.options,
    sampleVoiceTranscript: q.sampleVoiceTranscript,
  }));

  return {
    testId: `tst_${Date.now().toString(36)}`,
    grade,
    subject: payload.subject,
    estimatedMinutes: Math.max(5, Math.round(questions.length * 1.5)),
    questions,
  };
}

export async function submitDiagnosticTest(payload: {
  testId: string;
  userId: string;
  grade: GradeLevel;
  subject: SubjectSelection;
  answers: StudentAnswerPayload[];
}): Promise<DiagnosticReportResponse> {
  if (!API_CONFIG.useMock) {
    const formattedAnswers = payload.answers.map((ans) => {
      let answerText = '';
      if (ans.type === 'mcq') {
        if (
          typeof ans.selectedIndex === 'number' &&
          ans.selectedIndex >= 0 &&
          ans.selectedIndex < LETTERS.length
        ) {
          answerText = LETTERS[ans.selectedIndex];
        }
      } else {
        answerText = ans.textAnswer?.trim() || '';
      }
      return {
        question_id: Number(ans.questionId),
        answer: answerText,
      };
    });

    const result = await apiRequest<BackendTestAttemptResultOut>(
      API_CONFIG.endpoints.submitTest(payload.testId),
      {
        method: 'POST',
        body: { answers: formattedAnswers },
      }
    );
    const performance = await getUserPerformance().catch(() => null);

    return buildDiagnosticReport(result, performance, payload.answers);
  }

  await sleep(900);
  return evaluateMockDiagnostic(payload.testId, payload.answers);
}

export async function requestFacultyCallback(
  payload: CallbackRequestPayload
): Promise<CallbackResponse> {
  if (!API_CONFIG.useMock) {
    try {
      return await apiRequest<CallbackResponse>(API_CONFIG.endpoints.requestCallback, {
        method: 'POST',
        body: payload,
      });
    } catch (err) {
      if (!(err instanceof ApiError && err.status === 404)) {
        throw err;
      }
    }
  }

  await sleep(280);
  return {
    booked: true,
    referenceId: `DL-${Math.floor(1000 + Math.random() * 9000)}`,
    message: 'Callback booked! Disha Learning faculty (Sector 46/C) will connect with you shortly.',
  };
}

function evaluateMockDiagnostic(
  testId: string,
  answers: StudentAnswerPayload[]
): DiagnosticReportResponse {
  let totalMarks = 0;
  let earnedMarks = 0;

  const questionReviews: QuestionReviewItem[] = [];
  const topicBuckets = new Map<
    string,
    { chapter: string; subject: CoreSubject; earned: number; total: number; practiceTip: string }
  >();

  for (const ans of answers) {
    const q = QUESTION_BANK.find((item) => item.id === ans.questionId);
    if (!q) continue;

    totalMarks += q.marks;
    let earned = 0;
    let status: QuestionReviewItem['status'] = 'weak';
    let explanation = '';
    let matchedKeywords: string[] = [];
    let missingKeywords: string[] = [];

    if (q.type === 'mcq' && q.options) {
      const chosen = typeof ans.selectedIndex === 'number' ? ans.selectedIndex : -1;
      const isCorrect = chosen === q.correctIndex;
      earned = isCorrect ? q.marks : 0;
      status = isCorrect ? 'strong' : 'weak';
      explanation = q.explanation || '';
    } else {
      const raw = (ans.textAnswer || '').trim().toLowerCase();
      const keywords = q.rubricKeywords || [];
      matchedKeywords = keywords.filter((kw) => raw.includes(kw.toLowerCase()));
      missingKeywords = keywords.filter((kw) => !raw.includes(kw.toLowerCase()));

      if (!raw) {
        earned = 0;
        status = 'weak';
        explanation =
          'No spoken or typed answer submitted. Try speaking the core law, formula, or reasoning aloud.';
      } else {
        const kwRatio = keywords.length > 0 ? matchedKeywords.length / keywords.length : 0.5;
        const wordBonus = raw.split(/\s+/).length >= 16 ? 0.15 : 0;
        const scoreRatio = Math.min(1, kwRatio * 1.15 + wordBonus);
        earned = Math.round(q.marks * scoreRatio * 2) / 2;

        if (scoreRatio >= 0.72) {
          status = 'strong';
          explanation = 'Strong concept clarity covering key CBSE board marking points.';
        } else if (scoreRatio >= 0.4) {
          status = 'needs_attention';
          explanation =
            'Good start, but missing a few exact marking-scheme keywords examiners look for.';
        } else {
          status = 'weak';
          explanation =
            'Answer is too brief or misses the core formula/explanation required for board credit.';
        }
      }
    }

    earnedMarks += earned;

    const bucket = topicBuckets.get(q.chapter) || {
      chapter: q.chapter,
      subject: q.subject,
      earned: 0,
      total: 0,
      practiceTip: q.practiceTip,
    };
    bucket.earned += earned;
    bucket.total += q.marks;
    topicBuckets.set(q.chapter, bucket);

    questionReviews.push({
      questionId: q.id,
      chapter: q.chapter,
      subject: q.subject,
      type: q.type,
      prompt: q.prompt,
      marks: q.marks,
      earnedMarks: earned,
      status,
      inputMode: ans.inputMode,
      studentAnswer:
        q.type === 'mcq' && q.options
          ? typeof ans.selectedIndex === 'number' && ans.selectedIndex >= 0
            ? q.options[ans.selectedIndex]
            : 'Skipped'
          : ans.textAnswer?.trim() || 'Skipped',
      correctAnswer:
        q.type === 'mcq' && q.options && typeof q.correctIndex === 'number'
          ? q.options[q.correctIndex]
          : q.modelAnswer || '',
      explanation,
      matchedKeywords,
      missingKeywords: missingKeywords.slice(0, 4),
    });
  }

  const strongTopics: TopicDiagnosis[] = [];
  const attentionTopics: TopicDiagnosis[] = [];
  const weakTopics: TopicDiagnosis[] = [];

  for (const t of topicBuckets.values()) {
    const accuracyPct = t.total > 0 ? Math.round((t.earned / t.total) * 100) : 0;
    const item: TopicDiagnosis = {
      chapter: t.chapter,
      subject: t.subject,
      accuracyPct,
      practiceTip: t.practiceTip,
    };
    if (accuracyPct >= 75) strongTopics.push(item);
    else if (accuracyPct >= 45) attentionTopics.push(item);
    else weakTopics.push(item);
  }

  const readinessPct = totalMarks > 0 ? Math.round((earnedMarks / totalMarks) * 100) : 0;

  return {
    testId,
    readinessPct,
    earnedMarks,
    totalMarks,
    strongTopics,
    attentionTopics,
    weakTopics,
    questionReviews,
    recommendedPlan: [
      ...(weakTopics.length > 0
        ? [
            {
              priority: 'Priority 1 · Fix First',
              title: `Rebuild fundamentals in ${weakTopics.map((w) => w.chapter).join(', ')}`,
              action: weakTopics[0].practiceTip,
            },
          ]
        : []),
      ...(attentionTopics.length > 0
        ? [
            {
              priority: 'Priority 2 · Quick Marks',
              title: `Tighten step-marking in ${attentionTopics.map((a) => a.chapter).join(', ')}`,
              action: attentionTopics[0].practiceTip,
            },
          ]
        : []),
      {
        priority: 'Board Habit',
        title: 'Lock in full step-marking with Disha Faculty feedback',
        action:
          'Practice stating Given → Formula/Law → Final Unit cleanly in every 4-5 mark board question.',
      },
    ],
  };
}
