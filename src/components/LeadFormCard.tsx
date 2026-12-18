'use client';

import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { getChaptersFor, normalizeIndianPhone } from '@/lib/api';
import type { GradeLevel, SubjectSelection } from '@/lib/types';

interface LeadFormCardProps {
  grade: GradeLevel;
  subject: SubjectSelection;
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
  onGradeChange,
  onSubjectChange,
  onSubmit,
  busy,
}: LeadFormCardProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedChapters, setSelectedChapters] = useState<number[]>([]);
  const [error, setError] = useState('');

  const availableChapters = useMemo(() => getChaptersFor(grade, subject), [grade, subject]);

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

    try {
      await onSubmit({
        name: trimmedName,
        mobileNumber: cleanedPhone,
        grade,
        subject,
        chapters: selectedChapters,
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
          <h2 className="lead-card-title">Unlock Your Free AI Test</h2>
          <span className="panel-badge badge-amber">FREE · 8 Mins</span>
        </div>
        <p className="lead-card-sub">
          Get an instant chapter-by-chapter Board Readiness Score &amp; weak topic fix plan.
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
            WhatsApp / Mobile Number *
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
                placeholder="10-digit mobile for report"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </label>

          <div className="field">
            <span>Select Your Class *</span>
            <div className="seg-group" role="radiogroup" aria-label="Select Class">
              <button
                type="button"
                className={`seg-btn ${grade === 9 ? 'active' : ''}`}
                role="radio"
                aria-checked={grade === 9}
                onClick={() => handleGradeSwitch(9)}
              >
                Class 9 Foundation
              </button>
              <button
                type="button"
                className={`seg-btn ${grade === 10 ? 'active' : ''}`}
                role="radio"
                aria-checked={grade === 10}
                onClick={() => handleGradeSwitch(10)}
              >
                Class 10 Boards
              </button>
            </div>
          </div>

          <div className="field">
            <span>Subjects to Diagnose *</span>
            <div className="seg-group seg-group-3" role="radiogroup" aria-label="Select Subject">
              {(['Mathematics', 'Science', 'Both'] as const).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  className={`seg-btn ${subject === sub ? 'active' : ''}`}
                  role="radio"
                  aria-checked={subject === sub}
                  onClick={() => handleSubjectSwitch(sub)}
                >
                  {sub === 'Mathematics' ? 'Maths' : sub}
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
              {availableChapters.map((ch) => (
                <label key={ch.id} className="chapter-chip">
                  <input
                    type="checkbox"
                    checked={selectedChapters.includes(ch.id)}
                    onChange={() => toggleChapter(ch.id)}
                  />
                  <span>{ch.name}</span>
                </label>
              ))}
            </div>
          </details>

          {error && (
            <div className="alert-error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn primary btn-lg" disabled={busy}>
            <span>{busy ? 'Generating Your Custom Test…' : 'Start My Free AI Test Now'}</span>
            <ArrowRight size={18} aria-hidden="true" />
          </button>

          <p className="lead-reassure">
            MCQs + Speak-Your-Answer Long Questions · Zero spam guarantee
          </p>
        </form>
      </div>
    </section>
  );
}
