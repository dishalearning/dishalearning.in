'use client';

import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  LogOut,
  Play,
  RefreshCw,
} from 'lucide-react';
import {
  getTestHistory,
  normalizeIndianPhone,
  sendLoginOtp,
  verifyLeadOtp,
} from '@/lib/api';
import type { TestAttemptSummary, UserProfile } from '@/lib/types';

interface StudentDashboardProps {
  user: UserProfile | null;
  onAuthenticated: (user: UserProfile) => void;
  onLogout: () => void;
  onOpenAttempt: (attemptId: number) => Promise<void>;
  onStartNewTest: () => void;
  onBack: () => void;
}

const MAX_FREE_TESTS = 5;

function formatAttemptDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function StudentDashboard({
  user,
  onAuthenticated,
  onLogout,
  onOpenAttempt,
  onStartNewTest,
  onBack,
}: StudentDashboardProps) {
  const [phoneInput, setPhoneInput] = useState('');
  const [pendingPhone, setPendingPhone] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [history, setHistory] = useState<TestAttemptSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [openingId, setOpeningId] = useState<number | null>(null);

  const loadHistory = async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const items = await getTestHistory({ page: 1, size: 20 });
      setHistory(items);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : 'Unable to load test runs.'
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      void loadHistory();
    } else {
      setHistory([]);
    }
  }, [user?.id]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const cleaned = normalizeIndianPhone(phoneInput);
    if (!/^[6-9]\d{9}$/.test(cleaned)) {
      setAuthError('Enter a valid 10-digit Indian mobile number (without +91).');
      return;
    }

    setAuthBusy(true);
    try {
      await sendLoginOtp(cleaned);
      setPendingPhone(cleaned);
      setOtpInput('');
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to send OTP right now.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const trimmedOtp = otpInput.trim();
    if (!/^\d{4,6}$/.test(trimmedOtp)) {
      setAuthError('Enter the 6-digit OTP sent to your mobile.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await verifyLeadOtp({
        mobileNumber: pendingPhone,
        otp: Number(trimmedOtp),
      });
      if (res.user) {
        onAuthenticated(res.user);
        setPendingPhone('');
        setOtpInput('');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleOpenClick = async (attemptId: number) => {
    setHistoryError('');
    setOpeningId(attemptId);
    try {
      await onOpenAttempt(attemptId);
    } catch (err) {
      setHistoryError(
        err instanceof Error ? err.message : 'Unable to open test attempt.'
      );
    } finally {
      setOpeningId(null);
    }
  };

  if (!user) {
    return (
      <section className="history-wrap" aria-label="Student Login">
        <div className="panel pad col">
          <div className="history-head">
            <div>
              <h1 className="panel-heading">Student Login</h1>
              <p className="loading-sub">
                Sign in with your registered mobile number &amp; OTP to view past test runs and
                reports.
              </p>
            </div>
            <button type="button" className="btn btn-sm" onClick={onBack}>
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Home</span>
            </button>
          </div>

          {!pendingPhone ? (
            <form className="col" onSubmit={handleSendOtp} noValidate>
              <label className="field" htmlFor="loginPhoneInput">
                Registered Mobile Number *
                <div className="phone-input-wrap">
                  <span className="phone-prefix" aria-hidden="true">
                    +91
                  </span>
                  <input
                    id="loginPhoneInput"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    maxLength={12}
                    placeholder="10-digit mobile number"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                  />
                </div>
              </label>

              {authError && (
                <div className="alert-error" role="alert">
                  {authError}
                </div>
              )}

              <div className="actions">
                <button type="submit" className="btn primary" disabled={authBusy}>
                  <span>{authBusy ? 'Sending OTP…' : 'Send Login OTP'}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </form>
          ) : (
            <form className="col" onSubmit={handleVerifyLogin} noValidate>
              <p className="loading-sub">
                Enter the 6-digit OTP sent to <strong>+91 {pendingPhone}</strong>.
              </p>

              <label className="field" htmlFor="loginOtpInput">
                6-Digit OTP *
                <input
                  id="loginOtpInput"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="e.g., 123456"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                />
              </label>

              {authError && (
                <div className="alert-error" role="alert">
                  {authError}
                </div>
              )}

              <div className="actions">
                <button type="submit" className="btn primary" disabled={authBusy}>
                  {authBusy ? 'Verifying…' : 'Verify & View My Tests'}
                </button>
                <button
                  type="button"
                  className="btn"
                  disabled={authBusy}
                  onClick={() => {
                    setPendingPhone('');
                    setAuthError('');
                  }}
                >
                  Change Number
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    );
  }

  const remainingAttempts = Math.max(0, MAX_FREE_TESTS - user.free_test_attempts);

  return (
    <section className="history-wrap col" aria-label="My Test Runs">
      {/* Profile & Quota Summary */}
      <div className="panel pad col">
        <div className="history-head">
          <div>
            <span className="panel-badge">
              {user.lead ? `Class ${user.lead.grade} · +91 ${user.lead.mobile_number}` : 'Student'}
            </span>
            <h1 className="report-title">
              {user.lead ? `${user.lead.name}’s Test Runs` : 'My Test Runs'}
            </h1>
          </div>
          <div className="actions">
            <button type="button" className="btn btn-sm" onClick={onBack}>
              <ArrowLeft size={15} aria-hidden="true" />
              <span>Home</span>
            </button>
            <button type="button" className="btn btn-sm" onClick={onLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <div className="history-stats">
          <div className="history-stat-box">
            <span className="count-label">Tests Taken</span>
            <strong>
              {user.free_test_attempts} / {MAX_FREE_TESTS}
            </strong>
          </div>
          <div className="history-stat-box">
            <span className="count-label">Remaining Free Tests</span>
            <strong>{remainingAttempts}</strong>
          </div>
          <div className="history-stat-box">
            <span className="count-label">Strong Topics</span>
            <strong>{user.strengths.length}</strong>
          </div>
          <div className="history-stat-box">
            <span className="count-label">Weak Topics</span>
            <strong>{user.weaknesses.length}</strong>
          </div>
        </div>

        {(user.strengths.length > 0 || user.weaknesses.length > 0) && (
          <div className="topic-chips-row">
            {user.strengths.map((t) => (
              <span key={`str-${t}`} className="kw-chip kw-hit">
                Strong: {t}
              </span>
            ))}
            {user.weaknesses.map((t) => (
              <span key={`wk-${t}`} className="kw-chip kw-miss">
                Weak: {t}
              </span>
            ))}
          </div>
        )}

        <div className="actions">
          <button
            type="button"
            className="btn primary"
            disabled={remainingAttempts === 0}
            onClick={onStartNewTest}
          >
            <Play size={15} aria-hidden="true" />
            <span>
              {remainingAttempts === 0
                ? 'Free Test Limit Reached'
                : 'Start New Diagnostic Test'}
            </span>
          </button>
          <button
            type="button"
            className="btn"
            disabled={historyLoading}
            onClick={() => void loadHistory()}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>{historyLoading ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* History List */}
      <div className="panel pad col">
        <h2 className="panel-heading">Past Test Attempts</h2>

        {historyError && (
          <div className="alert-error" role="alert">
            {historyError}
          </div>
        )}

        {historyLoading && history.length === 0 ? (
          <p className="loading-sub">Loading your test runs…</p>
        ) : history.length === 0 ? (
          <p className="loading-sub">
            You haven’t taken any tests yet. Click &ldquo;Start New Diagnostic Test&rdquo; above to
            begin!
          </p>
        ) : (
          <div className="history-list">
            {history.map((item) => {
              const isGraded = item.status === 'graded' || item.status === 'submitted';
              const pct =
                item.score !== null && item.max_score
                  ? Math.round((item.score / item.max_score) * 100)
                  : null;
              return (
                <article key={item.id} className="history-card">
                  <div className="history-card-info">
                    <div className="q-meta">
                      <span className="q-num">Test #{item.id}</span>
                      <span className="panel-badge">
                        Class {item.grade} · {item.subject}
                      </span>
                      <span
                        className={`review-status-pill ${
                          item.status === 'graded'
                            ? 'pill-strong'
                            : item.status === 'submitted'
                            ? 'pill-amber'
                            : 'pill-weak'
                        }`}
                      >
                        {item.status === 'in_progress'
                          ? 'In Progress'
                          : item.status === 'graded'
                          ? 'Graded'
                          : 'Submitted'}
                      </span>
                    </div>
                    <div className="count-label">
                      Started {formatAttemptDate(item.started_at)} · {item.chapter_ids.length}{' '}
                      chapter{item.chapter_ids.length === 1 ? '' : 's'}
                    </div>
                  </div>

                  <div className="history-card-right">
                    {isGraded && item.score !== null && item.max_score !== null && (
                      <div className="history-score">
                        <strong>{pct !== null ? `${pct}%` : '—'}</strong>
                        <span className="count-label">
                          {item.score} / {item.max_score}
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      className="btn primary btn-sm"
                      disabled={openingId === item.id}
                      onClick={() => void handleOpenClick(item.id)}
                    >
                      {openingId === item.id
                        ? 'Loading…'
                        : item.status === 'in_progress'
                        ? 'Resume Test'
                        : 'View Report'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
