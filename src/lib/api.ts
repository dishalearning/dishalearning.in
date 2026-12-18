import { QUESTION_BANK, SYLLABUS_DATA } from './mock-data';
import type {
  CallbackRequestPayload,
  CallbackResponse,
  ChapterMeta,
  CoreSubject,
  DiagnosticQuestion,
  DiagnosticReportResponse,
  GeneratedTestResponse,
  GradeLevel,
  LeadUserPayload,
  LeadUserResponse,
  QuestionReviewItem,
  StudentAnswerPayload,
  SubjectSelection,
  TestGenerationPayload,
  TopicDiagnosis,
} from './types';

/**
 * API Scaffolding Configuration
 * ---------------------------------------------------------------------------
 * Set `useMock: false` and `NEXT_PUBLIC_API_BASE_URL` when quiz-engine is live.
 */
export const API_CONFIG = {
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.dishalearning.in',
  useMock: true,
  requireOtp: false,
  endpoints: {
    createUser: '/users',
    verifyOtp: '/users/verify-otp',
    generateTest: '/tests/generate',
    submitTest: '/tests/submit',
    requestCallback: '/leads/callback',
  },
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function postJson<TResponse>(path: string, payload: unknown): Promise<TResponse> {
  const res = await fetch(`${API_CONFIG.baseUrl}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(errText || `Request failed (${res.status})`);
  }
  return res.json() as Promise<TResponse>;
}

export function normalizeIndianPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function getChaptersFor(grade: GradeLevel, subject: SubjectSelection): ChapterMeta[] {
  const g = SYLLABUS_DATA[grade] || SYLLABUS_DATA[10];
  if (subject === 'Both') {
    return [...g.Mathematics, ...g.Science];
  }
  return g[subject];
}

export async function createLeadUser(payload: LeadUserPayload): Promise<LeadUserResponse> {
  if (!API_CONFIG.useMock) {
    return postJson<LeadUserResponse>(API_CONFIG.endpoints.createUser, payload);
  }

  await sleep(240);
  return {
    userId: `stu_${Date.now().toString(36)}`,
    name: payload.name,
    mobileNumber: payload.mobileNumber,
    grade: payload.grade,
    interestedSubjects: payload.interestedSubjects,
    otpRequired: API_CONFIG.requireOtp,
  };
}

export async function verifyLeadOtp(payload: {
  mobileNumber: string;
  otp: number;
}): Promise<{ verified: boolean }> {
  if (!API_CONFIG.useMock) {
    return postJson<{ verified: boolean }>(API_CONFIG.endpoints.verifyOtp, payload);
  }
  await sleep(220);
  return { verified: true };
}

export async function generateDiagnosticTest(
  payload: TestGenerationPayload
): Promise<GeneratedTestResponse> {
  if (!API_CONFIG.useMock) {
    return postJson<GeneratedTestResponse>(API_CONFIG.endpoints.generateTest, payload);
  }

  await sleep(550);

  const grade: GradeLevel = payload.grade === 9 ? 9 : 10;
  const subjects: CoreSubject[] =
    payload.subject === 'Both' ? ['Mathematics', 'Science'] : [payload.subject];

  let pool = QUESTION_BANK.filter(
    (q) => q.grade === grade && subjects.includes(q.subject)
  );

  if (payload.chapters.length > 0) {
    const filtered = pool.filter((q) => payload.chapters.includes(q.chapterId));
    if (filtered.length > 0) pool = filtered;
  }

  const mcqs = pool.filter((q) => q.type === 'mcq').slice(0, payload.subject === 'Both' ? 4 : 3);
  const longs = pool
    .filter((q) => q.type === 'long_answer')
    .slice(0, payload.subject === 'Both' ? 2 : 1);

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
    return postJson<DiagnosticReportResponse>(API_CONFIG.endpoints.submitTest, payload);
  }

  await sleep(900);
  return evaluateMockDiagnostic(payload.testId, payload.answers);
}

export async function requestFacultyCallback(
  payload: CallbackRequestPayload
): Promise<CallbackResponse> {
  if (!API_CONFIG.useMock) {
    return postJson<CallbackResponse>(API_CONFIG.endpoints.requestCallback, payload);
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
