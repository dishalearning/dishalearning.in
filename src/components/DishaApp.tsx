'use client';

import { useEffect, useState } from 'react';
import { Moon, Phone, Sun } from 'lucide-react';
import {
  createLeadUser,
  generateDiagnosticTest,
  submitDiagnosticTest,
  verifyLeadOtp,
} from '@/lib/api';
import type {
  DiagnosticReportResponse,
  GeneratedTestResponse,
  GradeLevel,
  StudentAnswerPayload,
  SubjectSelection,
} from '@/lib/types';
import { DiagnosticReport } from './DiagnosticReport';
import { LandingSections } from './LandingSections';
import { LeadFormCard } from './LeadFormCard';
import { TestRunner } from './TestRunner';

type ActiveView = 'landing' | 'test' | 'report';
const THEME_STORAGE_KEY = 'disha_theme_v1';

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

export function DishaApp() {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [view, setView] = useState<ActiveView>('landing');

  const [grade, setGrade] = useState<GradeLevel>(10);
  const [subject, setSubject] = useState<SubjectSelection>('Both');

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
  const [otpRequired, setOtpRequired] = useState(false);
  const [activeTest, setActiveTest] = useState<GeneratedTestResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, StudentAnswerPayload>>({});

  const [grading, setGrading] = useState(false);
  const [gradingStep, setGradingStep] = useState(0);
  const [report, setReport] = useState<DiagnosticReportResponse | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') setTheme('dark');
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  };

  const launchGeneratedTest = async (info: NonNullable<typeof studentInfo>) => {
    setTestLoading(true);
    setView('test');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const generated = await generateDiagnosticTest({
      userId: info.userId,
      grade: info.grade,
      subject: info.subject,
      difficulty: ['easy', 'medium', 'hard'],
      type: ['mcq', 'long_answer'],
      chapters: info.chapters,
    });

    setActiveTest(generated);
    setAnswers({});
    setTestLoading(false);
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
      const interestedSubjects =
        formData.subject === 'Both'
          ? (['Mathematics', 'Science'] as const)
          : ([formData.subject] as const);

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
    await verifyLeadOtp({ mobileNumber: studentInfo.mobileNumber, otp });
    setOtpRequired(false);
    await launchGeneratedTest(studentInfo);
  };

  const handleUpdateAnswer = (questionId: string, payload: StudentAnswerPayload) => {
    setAnswers((prev) => ({ ...prev, [questionId]: payload }));
  };

  const handleFinishTest = async () => {
    if (!activeTest || !studentInfo) return;

    setView('report');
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
    } finally {
      clearInterval(stepInterval);
      setGrading(false);
    }
  };

  const handleBackToLanding = () => {
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTargetFromSyllabus = (nextGrade: GradeLevel, nextSubject: SubjectSelection) => {
    setGrade(nextGrade);
    setSubject(nextSubject);
    setView('landing');
    document.getElementById('startTestCard')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="kbRoot" className="kb" data-theme={theme}>
      {/* High-Impact EdTech Promo Ribbon */}
      {view === 'landing' && (
        <div className="promo-ribbon">
          <span className="promo-pill">Boards 2026–27</span>
          <span>
            Free AI Chapter Diagnostic for Class 9th &amp; 10th · Speak Long Answers, Get Instant Practice Plan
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
          <a href="tel:+919779103449" className="btn top-call-btn" aria-label="Call Disha Learning">
            <Phone size={16} aria-hidden="true" />
            <span className="wide">+91 9779103449</span>
          </a>

          <button
            type="button"
            className="theme"
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
            onClick={toggleTheme}
          >
            {theme === 'dark' ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </button>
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
                    <span>⚡ CLASS 9 &amp; 10 BOARD SPECIAL · 100% FREE AI TEST</span>
                  </div>

                  <h1 className="hero-title">
                    Score 95%+ in Boards —{' '}
                    <span className="hero-accent">Fix Your Weak Chapters</span> in 8 Mins.
                  </h1>

                  <p className="hero-sub">
                    Don’t lose easy Board marks to hidden gaps. Take Disha Learning’s AI diagnostic
                    with <strong>MCQs + Speak-Aloud Long Answers</strong> (zero essay typing on
                    phone) and get your exact NCERT practice roadmap instantly.
                  </p>

                  <ul className="hero-benefits">
                    <li>
                      <span className="benefit-icon" aria-hidden="true">
                        ✓
                      </span>
                      <span>
                        <strong>Voice-First Long Answers:</strong> Tap the mic and explain like
                        you’re talking to a teacher — AI grades concepts automatically
                      </span>
                    </li>
                    <li>
                      <span className="benefit-icon amber" aria-hidden="true">
                        ★
                      </span>
                      <span>
                        <strong>Pinpoint Mark Leaks:</strong> Instantly separates Strong chapters from
                        High-Weightage Weak topics
                      </span>
                    </li>
                    <li>
                      <span className="benefit-icon cobalt" aria-hidden="true">
                        →
                      </span>
                      <span>
                        <strong>Guided Practice Plan:</strong> Exact NCERT exercises + optional free
                        1-on-1 review at Sector 46/C Chandigarh
                      </span>
                    </li>
                  </ul>

                  <div className="trust-grid" aria-label="Disha Learning credibility">
                    <div className="trust-card gold">
                      <strong>4.8 ★ Google</strong>
                      <span>36+ Verified Parent Reviews</span>
                    </div>
                    <div className="trust-card">
                      <strong>16+ Years</strong>
                      <span>Mentoring Since Nov 2009</span>
                    </div>
                    <div className="trust-card">
                      <strong>9th–12th</strong>
                      <span>Boards · JEE · NEET Prep</span>
                    </div>
                  </div>
                </div>

                <LeadFormCard
                  grade={grade}
                  subject={subject}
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

        {view === 'test' && (
          <TestRunner
            loading={testLoading}
            otpStep={{ required: otpRequired, phone: studentInfo?.mobileNumber || '' }}
            test={activeTest}
            answers={answers}
            onVerifyOtp={handleVerifyOtp}
            onCancelOtp={handleBackToLanding}
            onUpdateAnswer={handleUpdateAnswer}
            onFinishTest={handleFinishTest}
            onExitTest={handleBackToLanding}
          />
        )}

        {view === 'report' && studentInfo && (
          <DiagnosticReport
            grading={grading}
            gradingStep={gradingStep}
            studentName={studentInfo.name}
            studentPhone={studentInfo.mobileNumber}
            userId={studentInfo.userId}
            grade={studentInfo.grade}
            report={report}
            onRetake={handleBackToLanding}
          />
        )}
      </main>

      {view === 'landing' && (
        <div className="mobile-sticky-cta">
          <div className="sticky-cta-text">
            <strong>Free 9th &amp; 10th AI Test</strong>
            <span>Speak answers · Get weak chapter map</span>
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
                  <div className="foot-brand-tag">Sector 46/C, Chandigarh · Since 2009</div>
                </div>
              </div>
              <p className="foot-desc">
                Fast diagnosis, steady mastery. Helping Class 9th–12th students ace Board exams, JEE
                &amp; NEET with concept-first mentoring and AI weak-topic insights.
              </p>
              <div className="foot-rating-pill">
                <span>★ 4.8 / 5 Google Rating</span>
                <span>·</span>
                <span>36+ Verified Reviews</span>
              </div>
            </div>

            <div className="foot-col">
              <h3 className="foot-heading">Free AI Diagnostic</h3>
              <ul className="foot-links">
                <li>
                  <button
                    type="button"
                    className="foot-link-btn"
                    onClick={() => handleSelectTargetFromSyllabus(10, 'Both')}
                  >
                    Class 10 Board AI Test
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="foot-link-btn"
                    onClick={() => handleSelectTargetFromSyllabus(9, 'Both')}
                  >
                    Class 9 Foundation Test
                  </button>
                </li>
                <li>
                  <a href="#howItWorksSection">How Speech Answers Work</a>
                </li>
                <li>
                  <a href="#syllabusSection">9th &amp; 10th Chapter Blueprint</a>
                </li>
              </ul>
            </div>

            <div className="foot-col">
              <h3 className="foot-heading">Coaching Programs</h3>
              <ul className="foot-links">
                <li>
                  <a href="#startTestCard">Class 9 Maths &amp; Science</a>
                </li>
                <li>
                  <a href="#startTestCard">Class 10 CBSE Board Target</a>
                </li>
                <li>
                  <a href="#visitSection">Class 11 &amp; 12 JEE / NEET</a>
                </li>
                <li>
                  <a href="#reviewsSection">Student &amp; Parent Reviews</a>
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
                  href="https://wa.me/919779103449?text=Hi%20Disha%20Learning%2C%20I%20would%20like%20to%20know%20more%20about%20Class%209%2F10%20batches."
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
