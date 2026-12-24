'use client';

import { useEffect, useState } from 'react';
import { Phone, User } from 'lucide-react';
import {
  clearAuthToken,
  createLeadUser,
  generateDiagnosticTest,
  getCurrentUserProfile,
  getTestAttempt,
  hasAuthToken,
  hydrateChaptersCache,
  preloadChapters,
  submitDiagnosticTest,
  verifyLeadOtp,
} from '@/lib/api';
import type {
  BackendChapterOut,
  DiagnosticReportResponse,
  GeneratedTestResponse,
  GradeLevel,
  StudentAnswerPayload,
  SubjectSelection,
  UserProfile,
} from '@/lib/types';
import { DiagnosticReport } from './DiagnosticReport';
import { LandingSections } from './LandingSections';
import { LeadFormCard } from './LeadFormCard';
import { StudentDashboard } from './StudentDashboard';
import { TestRunner } from './TestRunner';

type ActiveView = 'landing' | 'test' | 'report' | 'history';

function readUtmParams(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  const params = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'gclid', 'fbclid']) {
    const val = params.get(key);
    if (val) utm[key] = val;
  }
  return utm;
}

interface DishaAppProps {
  initialChapters?: BackendChapterOut[];
}

export function DishaApp({ initialChapters = [] }: DishaAppProps) {
  hydrateChaptersCache(initialChapters);
  const [view, setView] = useState<ActiveView>('landing');

  const [grade, setGrade] = useState<GradeLevel>(10);
  const [subject, setSubject] = useState<SubjectSelection>('Mathematics');

  const [loggedInUser, setLoggedInUser] = useState<UserProfile | null>(null);

  const [leadBusy, setLeadBusy] = useState(false);
  const [studentInfo, setStudentInfo] = useState<{
    userId: string;
    name: string;
    mobileNumber: string;
    grade: GradeLevel;
    subject: SubjectSelection;
    chapters: number[];
  } | null>(null);

  const [testLoading, setTestLoading] = useState(false);
  const [testError, setTestError] = useState('');
  const [otpRequired, setOtpRequired] = useState(false);
  const [activeTest, setActiveTest] = useState<GeneratedTestResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, StudentAnswerPayload>>({});

  const [grading, setGrading] = useState(false);
  const [gradingStep, setGradingStep] = useState(0);
  const [reportError, setReportError] = useState('');
  const [report, setReport] = useState<DiagnosticReportResponse | null>(null);

  useEffect(() => {
    void preloadChapters().catch(() => {});
    if (hasAuthToken()) {
      getCurrentUserProfile()
        .then((profile) => setLoggedInUser(profile))
        .catch(() => {
          clearAuthToken();
        });
    }
  }, []);

  const launchGeneratedTest = async (info: NonNullable<typeof studentInfo>) => {
    setTestError('');
    setTestLoading(true);
    setView('test');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    try {
      const generated = await generateDiagnosticTest({
        userId: info.userId,
        grade: info.grade,
        subject: info.subject,
        difficulty: ['hard'],
        type: ['mcq'],
        chapters: info.chapters,
        total_questions: 40,
      });

      setActiveTest(generated);
      setAnswers({});
      setLoggedInUser((prev) =>
        prev ? { ...prev, free_test_attempts: prev.free_test_attempts + 1 } : prev
      );
    } catch (err) {
      setActiveTest(null);
      setTestError(
        err instanceof Error ? err.message : 'Unable to generate your test right now.'
      );
    } finally {
      setTestLoading(false);
    }
  };

  const handleLeadSubmit = async (formData: {
    name: string;
    mobileNumber: string;
    grade: GradeLevel;
    subject: SubjectSelection;
    chapters: number[];
  }) => {
    setLeadBusy(true);
    try {
      if (
        loggedInUser?.lead &&
        hasAuthToken() &&
        loggedInUser.lead.mobile_number === formData.mobileNumber
      ) {
        const nextInfo = {
          userId: String(loggedInUser.id),
          name: formData.name,
          mobileNumber: formData.mobileNumber,
          grade: formData.grade,
          subject: formData.subject,
          chapters: formData.chapters,
        };
        setStudentInfo(nextInfo);
        setOtpRequired(false);
        await launchGeneratedTest(nextInfo);
        return;
      }

      const interestedSubjects = [formData.subject];

      const userRes = await createLeadUser({
        name: formData.name,
        mobileNumber: formData.mobileNumber,
        grade: formData.grade,
        interestedSubjects: [...interestedSubjects],
        utm: readUtmParams(),
      });

      const nextInfo = {
        userId: userRes.userId,
        name: formData.name,
        mobileNumber: formData.mobileNumber,
        grade: formData.grade,
        subject: formData.subject,
        chapters: formData.chapters,
      };
      setStudentInfo(nextInfo);

      if (userRes.otpRequired) {
        setOtpRequired(true);
        setTestLoading(false);
        setView('test');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setOtpRequired(false);
        await launchGeneratedTest(nextInfo);
      }
    } finally {
      setLeadBusy(false);
    }
  };

  const handleVerifyOtp = async (otp: number) => {
    if (!studentInfo) return;
    const verified = await verifyLeadOtp({ mobileNumber: studentInfo.mobileNumber, otp });
    if (verified.user) {
      setLoggedInUser(verified.user);
    }
    const nextInfo = verified.userId
      ? { ...studentInfo, userId: verified.userId }
      : studentInfo;
    setStudentInfo(nextInfo);
    setOtpRequired(false);
    await launchGeneratedTest(nextInfo);
  };

  const handleUpdateAnswer = (questionId: string, payload: StudentAnswerPayload) => {
    setAnswers((prev) => ({ ...prev, [questionId]: payload }));
  };

  const handleFinishTest = async () => {
    if (!activeTest || !studentInfo) return;

    setView('report');
    setReportError('');
    setReport(null);
    setGrading(true);
    setGradingStep(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const stepInterval = setInterval(() => {
      setGradingStep((s) => (s < 3 ? s + 1 : s));
    }, 260);

    const orderedAnswers: StudentAnswerPayload[] = activeTest.questions.map(
      (q) =>
        answers[q.id] || {
          questionId: q.id,
          type: q.type,
          selectedIndex: -1,
          textAnswer: '',
          inputMode: q.type === 'mcq' ? 'tap' : 'voice',
        }
    );

    try {
      const result = await submitDiagnosticTest({
        testId: activeTest.testId,
        userId: studentInfo.userId,
        grade: studentInfo.grade,
        subject: studentInfo.subject,
        answers: orderedAnswers,
      });
      setReport(result);
      if (hasAuthToken()) {
        getCurrentUserProfile()
          .then((profile) => setLoggedInUser(profile))
          .catch(() => {});
      }
    } catch (err) {
      setReportError(
        err instanceof Error ? err.message : 'Unable to submit test right now.'
      );
    } finally {
      clearInterval(stepInterval);
      setGrading(false);
    }
  };

  const handleBackToLanding = () => {
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDashboard = () => {
    setView('history');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    clearAuthToken();
    setLoggedInUser(null);
    setView('landing');
  };

  const handleOpenAttempt = async (attemptId: number) => {
    const detail = await getTestAttempt(attemptId);
    const activeUser = loggedInUser;
    const info = {
      userId: activeUser ? String(activeUser.id) : '0',
      name: activeUser?.lead?.name || 'Student',
      mobileNumber: activeUser?.lead?.mobile_number || '',
      grade: (detail.status === 'in_progress'
        ? detail.test.grade
        : activeUser?.lead?.grade === 9
        ? 9
        : 10) as GradeLevel,
      subject: (detail.status === 'in_progress'
        ? detail.test.subject
        : 'Mathematics') as SubjectSelection,
      chapters: [] as number[],
    };
    setStudentInfo(info);

    if (detail.status === 'in_progress') {
      setOtpRequired(false);
      setTestError('');
      setActiveTest(detail.test);
      setAnswers({});
      setView('test');
    } else {
      setReportError('');
      setGrading(false);
      setReport(detail.report);
      setView('report');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartNewFromDashboard = () => {
    if (loggedInUser?.lead) {
      setGrade(loggedInUser.lead.grade === 9 ? 9 : 10);
    }
    setView('landing');
    setTimeout(() => {
      document.getElementById('startTestCard')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleSelectTargetFromSyllabus = (nextGrade: GradeLevel, nextSubject: SubjectSelection) => {
    setGrade(nextGrade);
    setSubject(nextSubject);
    setView('landing');
    document.getElementById('startTestCard')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="kbRoot" className="kb" data-theme="light">
      {/* Announcement Ribbon */}
      {view === 'landing' && (
        <div className="promo-ribbon">
          <span className="promo-pill">Class 9 &amp; 10</span>
          <span>
            Free Maths &amp; Science MCQ Checkup for Class 9th &amp; 10th · Small-Batch Offline Classes in Sector 46/C, Chandigarh
          </span>
        </div>
      )}

      {/* Sticky Header */}
      <header className="top">
        <button
          type="button"
          className="brand"
          aria-label="Disha Learning Home"
          onClick={handleBackToLanding}
        >
          <span className="brand-logo-wrap">
            <img src="/logo.png" alt="Disha Learning Logo" className="brand-logo-img" />
          </span>
          <span className="brand-text-col">
            <span>Disha Learning</span>
            <span className="brand-sub wide">Sector 46/C, Chandigarh · Est. 2009</span>
          </span>
        </button>

        {view === 'landing' && (
          <nav className="nav" aria-label="Primary navigation">
            <a href="#startTestCard" className="link">
              Free AI Test
            </a>
            <a href="#syllabusSection" className="link">
              9th &amp; 10th Syllabus
            </a>
            <a href="#reviewsSection" className="link">
              Results &amp; Reviews
            </a>
            <a href="#visitSection" className="link">
              Visit Center
            </a>
          </nav>
        )}

        <div className="top-actions">
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleOpenDashboard}
          >
            <User size={15} aria-hidden="true" />
            <span>{loggedInUser ? 'My Tests' : 'Login / My Tests'}</span>
          </button>

          <a href="tel:+919779103449" className="btn top-call-btn" aria-label="Call Disha Learning">
            <Phone size={16} aria-hidden="true" />
            <span className="wide">+91 9779103449</span>
          </a>
        </div>
      </header>

      <main className="main">
        {view === 'landing' && (
          <div className="landing-wrap">
            {/* Hero Stage */}
            <section
              className="hero-stage"
              aria-label="Free Class 9 and 10 AI Board Diagnostic"
            >
              <div className="hero-grid">
                <div className="hero-copy">
                  <div className="hero-pill">
                    <span>CBSE Class 9 &amp; 10 · Chandigarh &amp; Tricity</span>
                  </div>

                  <h1 className="hero-title">
                    See Where Your Child Stands Before Boards —{' '}
                    <span className="hero-accent">Strong &amp; Weak Chapters</span> Clearly Mapped.
                  </h1>

                  <p className="hero-sub">
                    Take a free CBSE Maths &amp; Science MCQ checkup together at home. Your child
                    simply taps through focused multiple-choice questions on any phone—no typing
                    needed. Get a clear chapter report and honest guidance from our Sector 46/C
                    teachers.
                  </p>

                  <ul className="hero-benefits">
                    <li>
                      <span className="benefit-icon" aria-hidden="true">
                        ✓
                      </span>
                      <span>
                        <strong>Tap-Only MCQs on Phone:</strong> No typing or lengthy writing—just
                        focused CBSE concept questions that pinpoint gaps accurately
                      </span>
                    </li>
                    <li>
                      <span className="benefit-icon amber" aria-hidden="true">
                        ★
                      </span>
                      <span>
                        <strong>Clear Chapter-by-Chapter Picture:</strong> Know which CBSE topics
                        are solid and which need help before exam pressure builds
                      </span>
                    </li>
                    <li>
                      <span className="benefit-icon cobalt" aria-hidden="true">
                        →
                      </span>
                      <span>
                        <strong>Small Batches, Reasonable Fees:</strong> Offline mentoring at Sector
                        46/C since 2009—where every student gets noticed
                      </span>
                    </li>
                  </ul>

                  <div className="trust-grid" aria-label="Disha Learning credibility">
                    <div className="trust-card gold">
                      <strong>4.8 ★ Google</strong>
                      <span>Tricity Parent Reviews</span>
                    </div>
                    <div className="trust-card">
                      <strong>17 Years</strong>
                      <span>Small Batches Since 2009</span>
                    </div>
                    <div className="trust-card">
                      <strong>Sec 46/C</strong>
                      <span>CBSE Class 9–12 Offline</span>
                    </div>
                  </div>
                </div>

                <LeadFormCard
                  grade={grade}
                  subject={subject}
                  initialName={loggedInUser?.lead?.name}
                  initialPhone={loggedInUser?.lead?.mobile_number}
                  onGradeChange={setGrade}
                  onSubjectChange={setSubject}
                  onSubmit={handleLeadSubmit}
                  busy={leadBusy}
                />
              </div>
            </section>

            <LandingSections onSelectTargetFromSyllabus={handleSelectTargetFromSyllabus} />
          </div>
        )}

        {view === 'history' && (
          <StudentDashboard
            user={loggedInUser}
            onAuthenticated={(profile) => setLoggedInUser(profile)}
            onLogout={handleLogout}
            onOpenAttempt={handleOpenAttempt}
            onStartNewTest={handleStartNewFromDashboard}
            onBack={handleBackToLanding}
          />
        )}

        {view === 'test' && (
          <TestRunner
            loading={testLoading}
            error={testError}
            otpStep={{ required: otpRequired, phone: studentInfo?.mobileNumber || '' }}
            test={activeTest}
            answers={answers}
            onVerifyOtp={handleVerifyOtp}
            onCancelOtp={handleBackToLanding}
            onRetry={studentInfo ? () => void launchGeneratedTest(studentInfo) : undefined}
            onUpdateAnswer={handleUpdateAnswer}
            onFinishTest={handleFinishTest}
            onExitTest={handleBackToLanding}
          />
        )}

        {view === 'report' && studentInfo && (
          <DiagnosticReport
            grading={grading}
            gradingStep={gradingStep}
            error={reportError}
            studentName={studentInfo.name}
            studentPhone={studentInfo.mobileNumber}
            userId={studentInfo.userId}
            grade={studentInfo.grade}
            report={report}
            onBackToTest={() => setView('test')}
            onRetake={handleBackToLanding}
          />
        )}
      </main>

      {view === 'landing' && (
        <div className="mobile-sticky-cta">
          <div className="sticky-cta-text">
            <strong>Free CBSE 9th &amp; 10th Checkup</strong>
            <span>Quick MCQs · Instant chapter report</span>
          </div>
          <a href="#startTestCard" className="btn primary">
            Start Free Test →
          </a>
        </div>
      )}

      {view === 'landing' ? (
        <footer className="foot">
          <div className="foot-main">
            <div className="foot-brand-col">
              <div className="foot-brand-head">
                <span className="foot-logo-badge">
                  <img src="/logo.png" alt="Disha Learning" className="brand-logo-img" />
                </span>
                <div>
                  <strong className="foot-brand-name">Disha Learning</strong>
                  <div className="foot-brand-tag">Sector 46/C, Chandigarh · Est. Nov 2009</div>
                </div>
              </div>
              <p className="foot-desc">
                Honest, small-batch CBSE coaching at reasonable fees in Chandigarh &amp; Tricity.
                Personal attention for Classes 9th–12th in Maths &amp; Science.
              </p>
              <div className="foot-rating-pill">
                <span>★ 4.8 / 5 Google Rating</span>
              </div>
            </div>

            <div className="foot-col">
              <h3 className="foot-heading">Free Checkup</h3>
              <ul className="foot-links">
                <li>
                  <button
                    type="button"
                    className="foot-link-btn"
                    onClick={() => handleSelectTargetFromSyllabus(10, 'Mathematics')}
                  >
                    Class 10 CBSE Maths Test
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="foot-link-btn"
                    onClick={() => handleSelectTargetFromSyllabus(10, 'Science')}
                  >
                    Class 10 CBSE Science Test
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="foot-link-btn"
                    onClick={() => handleSelectTargetFromSyllabus(9, 'Mathematics')}
                  >
                    Class 9 CBSE Maths Test
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="foot-link-btn"
                    onClick={() => handleSelectTargetFromSyllabus(9, 'Science')}
                  >
                    Class 9 CBSE Science Test
                  </button>
                </li>
              </ul>
            </div>

            <div className="foot-col">
              <h3 className="foot-heading">Offline Batches</h3>
              <ul className="foot-links">
                <li>
                  <a href="#startTestCard">Class 9 CBSE Maths &amp; Science</a>
                </li>
                <li>
                  <a href="#startTestCard">Class 10 CBSE Board Batch</a>
                </li>
                <li>
                  <a href="#visitSection">Class 11 &amp; 12 Boards / JEE / NEET</a>
                </li>
                <li>
                  <a href="#reviewsSection">Parent &amp; Student Reviews</a>
                </li>
              </ul>
            </div>

            <div className="foot-col">
              <h3 className="foot-heading">Visit &amp; Helpline</h3>
              <div className="foot-contact-list">
                <p>#3449, Sector 46/C, Chandigarh (160047)</p>
                <p>Mon – Fri · 1:00 PM – 8:00 PM</p>
                <p>
                  <a href="tel:+919779103449">+91 9779103449</a> ·{' '}
                  <a href="tel:+918847342181">+91 8847342181</a>
                </p>
              </div>
              <div className="foot-cta-row">
                <a href="tel:+919779103449" className="foot-cta-btn">
                  Call Center
                </a>
                <a
                  href="https://wa.me/919779103449?text=Hi%20Disha%20Learning%2C%20we%20are%20from%20Chandigarh%2FTricity%20and%20would%20like%20to%20know%20about%20your%20small-batch%20CBSE%20offline%20classes."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="foot-cta-btn amber"
                >
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="foot-bottom">
            <span>© {new Date().getFullYear()} Disha Learning, Chandigarh. All rights reserved.</span>
            <div className="foot-bottom-links">
              <a
                href="https://maps.google.com/?q=Disha+Learning+Sector+46C+Chandigarh"
                target="_blank"
                rel="noopener noreferrer"
              >
                Google Business Profile ↗
              </a>
              <a href="#startTestCard">Back to Top ↑</a>
            </div>
          </div>
        </footer>
      ) : (
        <footer className="foot-slim">
          <span>
            <strong>Disha Learning</strong> · Free AI Diagnostic · Need help?{' '}
            <a href="tel:+919779103449">+91 9779103449</a>
          </span>
        </footer>
      )}
    </div>
  );
}
