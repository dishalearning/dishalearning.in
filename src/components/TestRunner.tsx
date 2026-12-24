'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { GeneratedTestResponse, StudentAnswerPayload } from '@/lib/types';
import { RichContent } from './RichContent';
import { SpeechLongAnswer } from './SpeechLongAnswer';

interface TestRunnerProps {
  loading: boolean;
  error?: string;
  otpStep: { required: boolean; phone: string };
  test: GeneratedTestResponse | null;
  answers: Record<string, StudentAnswerPayload>;
  onVerifyOtp: (otp: number) => Promise<void>;
  onCancelOtp: () => void;
  onRetry?: () => void;
  onUpdateAnswer: (questionId: string, answer: StudentAnswerPayload) => void;
  onFinishTest: () => void;
  onExitTest: () => void;
}

const LETTERS = ['A', 'B', 'C', 'D'];

export function TestRunner({
  loading,
  error,
  otpStep,
  test,
  answers,
  onVerifyOtp,
  onCancelOtp,
  onRetry,
  onUpdateAnswer,
  onFinishTest,
  onExitTest,
}: TestRunnerProps) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);

  useEffect(() => {
    setCurrentIdx(0);
    setElapsedSec(0);
  }, [test?.testId]);

  useEffect(() => {
    if (!test || loading || otpStep.required) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [test, loading, otpStep.required]);

  if (loading) {
    return (
      <section className="test-wrap" aria-label="Preparing Diagnostic Test">
        <div className="panel pad col" role="status">
          <div className="loading-row">
            <div className="smooth-spinner" aria-hidden="true" />
            <div>
              <h2 className="loading-heading">Creating your custom AI diagnostic test…</h2>
              <p className="loading-sub">
                Selecting high-weightage CBSE Board MCQs across your chosen chapters.
              </p>
            </div>
          </div>
          <div className="progress-track" aria-hidden="true">
            <div className="progress-indeterminate" />
          </div>
          <div className="col">
            <div className="skeleton-line skeleton-meta" />
            <div className="skeleton-line skeleton-title" />
            <div className="skeleton-line skeleton-sub" />
          </div>
        </div>
      </section>
    );
  }

  if (otpStep.required) {
    const handleOtpSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setOtpError('');
      const numeric = Number(otpInput.trim());
      if (!/^\d{4,6}$/.test(otpInput.trim())) {
        setOtpError('Enter the 6-digit OTP sent to your mobile.');
        return;
      }
      setOtpBusy(true);
      try {
        await onVerifyOtp(numeric);
      } catch (err) {
        setOtpError(err instanceof Error ? err.message : 'Invalid OTP');
      } finally {
        setOtpBusy(false);
      }
    };

    return (
      <section className="test-wrap" aria-label="Verify Mobile OTP">
        <div className="panel pad col">
          <h2 className="panel-heading">Verify Mobile Number</h2>
          <p className="loading-sub">
            Enter the OTP sent to <strong>+91 {otpStep.phone}</strong> to start your free test.
          </p>
          <form className="col" onSubmit={handleOtpSubmit} noValidate>
            <label className="field" htmlFor="otpCodeInput">
              6-Digit OTP
              <input
                id="otpCodeInput"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="e.g., 123456"
                value={otpInput}
                onChange={(e) => setOtpInput(e.target.value)}
              />
            </label>
            {otpError && (
              <div className="alert-error" role="alert">
                {otpError}
              </div>
            )}
            <div className="actions">
              <button type="submit" className="btn primary" disabled={otpBusy}>
                {otpBusy ? 'Verifying…' : 'Verify & Start Test'}
              </button>
              <button type="button" className="btn" onClick={onCancelOtp}>
                Edit Phone
              </button>
            </div>
          </form>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="test-wrap" aria-label="Unable to Load Test">
        <div className="panel pad col">
          <h2 className="panel-heading">Unable to start test</h2>
          <div className="alert-error" role="alert">
            {error}
          </div>
          <div className="actions">
            {onRetry && (
              <button type="button" className="btn primary" onClick={onRetry}>
                Try Again
              </button>
            )}
            <button type="button" className="btn" onClick={onExitTest}>
              Back to Setup
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!test || test.questions.length === 0) return null;

  const total = test.questions.length;
  const q = test.questions[currentIdx];
  const currentAnswer = answers[q.id];
  const progressPct = Math.round(((currentIdx + 1) / total) * 100);
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;
  const timerStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <section className="test-wrap" aria-label="AI Diagnostic Test Runner">
      {/* Progress & Dot Nav */}
      <div className="panel pad test-status-bar">
        <div className="test-status-top">
          <div className="test-status-meta">
            <span className="q-num">
              Question {currentIdx + 1} of {total}
            </span>
            <span className="count-label">{timerStr}</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={onExitTest}>
            Exit
          </button>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
        >
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="q-dots" aria-label="Jump to question">
          {test.questions.map((item, idx) => {
            const ans = answers[item.id];
            const isAnswered =
              item.type === 'mcq'
                ? typeof ans?.selectedIndex === 'number' && ans.selectedIndex >= 0
                : Boolean(ans?.textAnswer?.trim());
            const isCurrent = idx === currentIdx;
            return (
              <button
                key={item.id}
                type="button"
                className={`q-dot ${isCurrent ? 'current' : isAnswered ? 'answered' : ''}`}
                onClick={() => setCurrentIdx(idx)}
                aria-label={`Question ${idx + 1}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Question Card */}
      <article className="panel pad col">
        <div className="q-meta">
          <span className="panel-badge">{q.subject}</span>
          <span className="q-chapter">{q.chapter}</span>
          <span className="q-type-tag">
            {q.type === 'mcq' ? `MCQ · ${q.marks} Mark` : `Speech Long Answer · ${q.marks} Marks`}
          </span>
        </div>

        <RichContent content={q.prompt} className="q-prompt" />

        {q.type === 'mcq' && q.options ? (
          <div className="mcq-options" role="radiogroup" aria-label="Multiple choice options">
            {q.options.map((opt, idx) => {
              const selected = currentAnswer?.selectedIndex === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={`mcq-opt-btn ${selected ? 'selected' : ''}`}
                  onClick={() =>
                    onUpdateAnswer(q.id, {
                      questionId: q.id,
                      type: 'mcq',
                      selectedIndex: idx,
                      inputMode: 'tap',
                    })
                  }
                >
                  <span className="mcq-letter">{LETTERS[idx]}</span>
                  <RichContent content={opt} inline />
                </button>
              );
            })}
          </div>
        ) : (
          <SpeechLongAnswer
            questionId={q.id}
            value={currentAnswer?.textAnswer || ''}
            sampleTranscript={q.sampleVoiceTranscript}
            onChange={(text, mode, durationSec) =>
              onUpdateAnswer(q.id, {
                questionId: q.id,
                type: 'long_answer',
                textAnswer: text,
                inputMode: mode,
                voiceDurationSec: durationSec,
              })
            }
          />
        )}

        <div className="test-nav-actions">
          <button
            type="button"
            className="btn"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Previous</span>
          </button>

          {currentIdx < total - 1 ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => setCurrentIdx((i) => Math.min(total - 1, i + 1))}
            >
              <span>Next Question</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn primary" onClick={onFinishTest}>
              <CheckCircle2 size={17} aria-hidden="true" />
              <span>Finish &amp; Get AI Report</span>
            </button>
          )}
        </div>
      </article>
    </section>
  );
}
