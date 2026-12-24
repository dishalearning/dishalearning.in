'use client';

import { MessageCircle, PhoneCall, RotateCcw } from 'lucide-react';
import type { DiagnosticReportResponse, GradeLevel, TopicDiagnosis } from '@/lib/types';
import { RichContent } from './RichContent';

interface DiagnosticReportProps {
  grading: boolean;
  gradingStep: number;
  error?: string;
  studentName: string;
  studentPhone: string;
  userId: string;
  grade: GradeLevel;
  report: DiagnosticReportResponse | null;
  onBackToTest?: () => void;
  onRetake: () => void;
}

const GRADING_STEPS = [
  'Checking MCQ answers across chapters',
  'Measuring topic-by-topic accuracy',
  'Mapping strong & weak CBSE chapters',
  'Building personalized practice roadmap',
];

function TopicList({
  items,
  emptyLabel,
}: {
  items: TopicDiagnosis[];
  emptyLabel: string;
}) {
  if (items.length === 0) {
    return <p className="topic-empty">{emptyLabel}</p>;
  }
  return (
    <div className="col">
      {items.map((item) => (
        <div key={item.chapter} className="topic-item">
          <div className="topic-item-head">
            <span>{item.chapter}</span>
            <span>{item.accuracyPct}%</span>
          </div>
          <div className="topic-item-tip">{item.practiceTip}</div>
        </div>
      ))}
    </div>
  );
}

export function DiagnosticReport({
  grading,
  gradingStep,
  error,
  studentName,
  studentPhone,
  userId,
  grade,
  report,
  onBackToTest,
  onRetake,
}: DiagnosticReportProps) {
  if (grading) {
    const pct = Math.min(100, Math.round(((gradingStep + 1) / GRADING_STEPS.length) * 100));
    return (
      <section className="report-wrap" aria-label="Analyzing Answers">
        <div className="panel pad col" role="status">
          <div className="progress-head">
            <span className="progress-title">{GRADING_STEPS[gradingStep] || 'Finalizing…'}</span>
            <span className="progress-pct">{pct}%</span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${pct}%` }} />
          </div>
          <div className="col step-list">
            {GRADING_STEPS.map((label, idx) => {
              const done = idx < gradingStep;
              const active = idx === gradingStep;
              return (
                <div key={label} className="step-row">
                  <span
                    className={`step-label ${
                      done ? 'step-state-done' : active ? 'step-state-active' : 'step-state-mute'
                    }`}
                  >
                    <span className="step-dot">{done ? '✓' : active ? '●' : '○'}</span>
                    <span>{label}</span>
                  </span>
                  <span className="count-label">
                    {done ? 'Done' : active ? 'Working…' : 'Queued'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="report-wrap" aria-label="Test Submission Error">
        <div className="panel pad col">
          <h2 className="panel-heading">Unable to submit test</h2>
          <div className="alert-error" role="alert">
            {error}
          </div>
          <div className="actions">
            {onBackToTest && (
              <button type="button" className="btn primary" onClick={onBackToTest}>
                Back to Test
              </button>
            )}
            <button type="button" className="btn" onClick={onRetake}>
              Back to Setup
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!report) return null;

  const weakNames = report.weakTopics.map((t) => t.chapter);
  const whatsappText = encodeURIComponent(
    `Hi Disha Learning! We completed the Class ${grade} CBSE diagnostic checkup for ${studentName} (${report.readinessPct}%, ${report.earnedMarks}/${report.totalMarks}). Weak chapters: ${
      weakNames.length > 0 ? weakNames.join(', ') : 'Needs board step-marking polish'
    }. We’d like to discuss your small-batch offline classes in Sector 46/C.`
  );

  return (
    <section className="report-wrap" aria-label="AI Diagnostic Report">
      {/* Summary Header */}
      <section className="panel pad report-hero">
        <div>
          <span className="panel-badge">Class {grade} Board Diagnostic</span>
          <h1 className="report-title">{studentName}’s Board Readiness Report</h1>
          <p className="report-sub">
            Based on your chapter-by-chapter MCQ accuracy and concept coverage.
          </p>
        </div>
        <div className="score-box">
          <div className="score-big">{report.readinessPct}%</div>
          <div className="score-marks">
            {report.earnedMarks} / {report.totalMarks} marks
          </div>
        </div>
      </section>

      {/* 3-Column Strong / Attention / Weak Breakdown */}
      <section className="topics-grid" aria-label="Strong and Weak Topics">
        <article className="panel pad topic-col topic-strong">
          <h2 className="topic-col-title">Strong Topics</h2>
          <p className="topic-col-sub">Lock these in with quick timed revision.</p>
          <TopicList
            items={report.strongTopics}
            emptyLabel="No topics above 75% yet — build momentum below."
          />
        </article>

        <article className="panel pad topic-col topic-amber">
          <h2 className="topic-col-title">Needs Attention</h2>
          <p className="topic-col-sub">Easy marks to recover with targeted practice.</p>
          <TopicList
            items={report.attentionTopics}
            emptyLabel="No borderline topics detected in this test."
          />
        </article>

        <article className="panel pad topic-col topic-weak">
          <h2 className="topic-col-title">Weak Topics (Fix First)</h2>
          <p className="topic-col-sub">Concept gaps detected — prioritize these chapters.</p>
          <TopicList
            items={report.weakTopics}
            emptyLabel="Great! Zero critical weak chapters found in this test."
          />
        </article>
      </section>

      {/* Recommended Practice Roadmap */}
      <section className="panel pad col" aria-label="Where to Practice Next">
        <h2 className="panel-heading">Where to Practice Next</h2>
        <div className="col">
          {report.recommendedPlan.map((step) => (
            <div key={step.title} className="plan-card">
              <span className="plan-priority">{step.priority}</span>
              <strong>{step.title}</strong>
              <span className="topic-item-tip">{step.action}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Offline Classes Conversion Panel */}
      <section className="panel pad cta-counsel-panel" aria-label="Get Help">
        <div>
          <h2 className="panel-heading">
            Want our Sector 46/C teachers to review this report with you?
          </h2>
          <p className="loading-sub">
            Visit Disha Learning (#3449, Sector 46/C, Chandigarh) or message us on WhatsApp for a
            free 1-on-1 report walkthrough and details on our small-batch, reasonably priced CBSE
            offline classes.
          </p>
        </div>

        <div className="cta-counsel-actions">
          <a
            href={`https://wa.me/919779103449?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn primary"
          >
            <MessageCircle size={16} aria-hidden="true" />
            <span>Discuss Report &amp; Batches on WhatsApp</span>
          </a>

          <a href="tel:+919779103449" className="btn">
            <PhoneCall size={16} aria-hidden="true" />
            <span>Call +91 9779103449</span>
          </a>

          <button type="button" className="btn" onClick={onRetake}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>Test Another Subject</span>
          </button>
        </div>
      </section>

      {/* Question-by-Question Review */}
      <details className="panel panel-collapsible" open>
        <summary className="panel-toggle">
          <span className="panel-toggle-title">
            <span className="panel-heading">Question-by-Question Review</span>
            <span className="count-label">{report.questionReviews.length} questions</span>
          </span>
          <span className="panel-chevron" aria-hidden="true">
            ▾
          </span>
        </summary>

        <div className="review-list">
          {report.questionReviews.map((rev, idx) => (
            <article key={rev.questionId} className="review-row">
              <div className="q-meta">
                <span className="q-num">Q{idx + 1}</span>
                <span>{rev.subject}</span>
                <span>{rev.chapter}</span>
                <span
                  className={`review-status-pill ${
                    rev.status === 'strong'
                      ? 'pill-strong'
                      : rev.status === 'needs_attention'
                      ? 'pill-amber'
                      : 'pill-weak'
                  }`}
                >
                  {rev.earnedMarks} / {rev.marks} marks
                </span>
              </div>

              <RichContent content={rev.prompt} className="q-review-prompt" />

              <div className="answer-box">
                <strong>Your Answer ({rev.inputMode}):</strong>{' '}
                <RichContent content={rev.studentAnswer} inline />
              </div>

              {rev.type === 'long_answer' &&
                (rev.matchedKeywords.length > 0 || rev.missingKeywords.length > 0) && (
                  <div className="kw-row">
                    {rev.matchedKeywords.map((kw) => (
                      <span key={`hit-${kw}`} className="kw-chip kw-hit">
                        ✓ {kw}
                      </span>
                    ))}
                    {rev.missingKeywords.map((kw) => (
                      <span key={`miss-${kw}`} className="kw-chip kw-miss">
                        Missing: {kw}
                      </span>
                    ))}
                  </div>
                )}

              <div className="answer-box">
                <strong>
                  {rev.type === 'mcq' ? 'Correct Answer:' : 'Model Board Answer:'}
                </strong>
                <RichContent content={rev.correctAnswer} />
                {rev.explanation && (
                  <>
                    <strong>AI Note:</strong>
                    <RichContent content={rev.explanation} />
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </details>
    </section>
  );
}
