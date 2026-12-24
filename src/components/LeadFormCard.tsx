'use client';

import { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  fetchChaptersFor,
  getCachedChaptersFor,
  normalizeIndianPhone,
} from '@/lib/api';
import type { ChapterMeta, GradeLevel, SubjectSelection } from '@/lib/types';

interface LeadFormCardProps {
  grade: GradeLevel;
  subject: SubjectSelection;
  initialName?: string;
  initialPhone?: string;
  onGradeChange: (g: GradeLevel) => void;
  onSubjectChange: (s: SubjectSelection) => void;
  onSubmit: (data: {
    name: string;
    mobileNumber: string;
    grade: GradeLevel;
    subject: SubjectSelection;
    chapters: number[];
  }) => Promise<void>;
  busy: boolean;
}

export function LeadFormCard({
  grade,
  subject,
  initialName = '',
  initialPhone = '',
  onGradeChange,
  onSubjectChange,
  onSubmit,
  busy,
}: LeadFormCardProps) {
  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [selectedChapters, setSelectedChapters] = useState<number[]>([]);
  const [availableChapters, setAvailableChapters] = useState<ChapterMeta[]>(
    () => getCachedChaptersFor(grade, subject) ?? []
  );
  const [chaptersLoading, setChaptersLoading] = useState(
    () => getCachedChaptersFor(grade, subject) === null
  );
  const [chaptersError, setChaptersError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialName && !name) setName(initialName);
  }, [initialName]);

  useEffect(() => {
    if (initialPhone && !phone) setPhone(initialPhone);
  }, [initialPhone]);

  useEffect(() => {
    const cached = getCachedChaptersFor(grade, subject);
    if (cached !== null) {
      setAvailableChapters(cached);
      setChaptersLoading(false);
      setChaptersError('');
      return;
    }

    let cancelled = false;
    setChaptersLoading(true);
    setChaptersError('');

    fetchChaptersFor(grade, subject)
      .then((list) => {
        if (!cancelled) setAvailableChapters(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setAvailableChapters([]);
          setChaptersError(
            err instanceof Error ? err.message : 'Failed to load chapters.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setChaptersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [grade, subject]);

  const handleGradeSwitch = (nextGrade: GradeLevel) => {
    onGradeChange(nextGrade);
    setSelectedChapters([]);
  };

  const handleSubjectSwitch = (nextSubject: SubjectSelection) => {
    onSubjectChange(nextSubject);
    setSelectedChapters([]);
  };

  const toggleChapter = (id: number) => {
    setSelectedChapters((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const cleanedPhone = normalizeIndianPhone(phone);

    if (trimmedName.length < 2) {
      setError('Please enter the student’s full name.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanedPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    const chaptersToUse =
      selectedChapters.length > 0
        ? selectedChapters
        : availableChapters.map((ch) => ch.id);

    if (chaptersToUse.length === 0) {
      setError(
        chaptersError ||
          `No chapters available for Class ${grade} ${subject} yet.`
      );
      return;
    }

    try {
      await onSubmit({
        name: trimmedName,
        mobileNumber: cleanedPhone,
        grade,
        subject,
        chapters: chaptersToUse,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start test right now.');
    }
  };

  return (
    <section
      id="startTestCard"
      className="panel lead-card"
      aria-label="Start Free AI Diagnostic Test"
    >
      <div className="lead-card-stripe" aria-hidden="true" />
      <div className="pad">
        <div className="lead-card-head">
          <h2 className="lead-card-title">Start the Free Chapter Checkup</h2>
          <span className="panel-badge badge-amber">FREE · MCQs</span>
        </div>
        <p className="lead-card-sub">
          Enter student name &amp; parent/student phone to get a custom CBSE Maths &amp; Science report.
        </p>

        <form className="col" onSubmit={handleSubmit} noValidate>
          <label className="field" htmlFor="studentNameInput">
            Student Name *
            <input
              id="studentNameInput"
              type="text"
              autoComplete="name"
              maxLength={60}
              required
              placeholder="e.g., Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="field" htmlFor="studentPhoneInput">
            Parent / Student Phone (for Report) *
            <div className="phone-input-wrap">
              <span className="phone-prefix" aria-hidden="true">
                +91
              </span>
              <input
                id="studentPhoneInput"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={12}
                required
                placeholder="10-digit WhatsApp / mobile"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </label>

          <div className="field">
            <span>Select Class *</span>
            <div className="seg-group" role="radiogroup" aria-label="Select Class">
              <button
                type="button"
                className={`seg-btn ${grade === 9 ? 'active' : ''}`}
                role="radio"
                aria-checked={grade === 9}
                onClick={() => handleGradeSwitch(9)}
              >
                Class 9
              </button>
              <button
                type="button"
                className={`seg-btn ${grade === 10 ? 'active' : ''}`}
                role="radio"
                aria-checked={grade === 10}
                onClick={() => handleGradeSwitch(10)}
              >
                Class 10
              </button>
            </div>
          </div>

          <div className="field">
            <span>Subject to Check *</span>
            <div className="seg-group" role="radiogroup" aria-label="Select Subject">
              {(['Mathematics', 'Science'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`seg-btn ${subject === sub ? 'active' : ''}`}
                  role="radio"
                  aria-checked={subject === sub}
                  onClick={() => handleSubjectSwitch(sub)}
                >
                  {sub === 'Mathematics' ? 'Maths' : 'Science'}
                </button>
              ))}
            </div>
          </div>

          <details className="chapter-picker">
            <summary className="chapter-picker-toggle">
              <span>Pick specific chapters (optional)</span>
              <span className="count-label">
                {selectedChapters.length > 0
                  ? `${selectedChapters.length} selected`
                  : 'Full Board Syllabus'}
              </span>
            </summary>
            <div className="chapter-chip-list">
              {chaptersLoading ? (
                <span className="count-label">Loading chapters…</span>
              ) : chaptersError ? (
                <span className="alert-error">{chaptersError}</span>
              ) : availableChapters.length === 0 ? (
                <span className="count-label">
                  No chapters available for Class {grade} {subject} yet.
                </span>
              ) : (
                availableChapters.map((ch) => (
                  <label key={ch.id} className="chapter-chip">
                    <input
                      type="checkbox"
                      checked={selectedChapters.includes(ch.id)}
                      onChange={() => toggleChapter(ch.id)}
                    />
                    <span>{ch.name}</span>
                  </label>
                ))
              )}
            </div>
          </details>

          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn primary btn-lg" disabled={busy}>
            <span>{busy ? 'Preparing Your Test…' : 'Start Free Test'}</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </form>
      </div>
    </section>
  );
}
