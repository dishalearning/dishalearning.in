'use client';

import { useEffect, useState } from 'react';
import { CheckSquare, ExternalLink, MapPin, Phone, Target, Zap } from 'lucide-react';
import { fetchChaptersFor, getCachedChaptersFor } from '@/lib/api';
import type { ChapterMeta, CoreSubject, GradeLevel, SubjectSelection } from '@/lib/types';

interface LandingSectionsProps {
  onSelectTargetFromSyllabus: (grade: GradeLevel, subject: SubjectSelection) => void;
}

const REVIEWS = [
  {
    quote:
      '“The best institute in Sec 46. Teachers give amazing output to the parents. Fees is reasonable and teachers help students beyond their limits.”',
    author: 'Gokul Gupta · Google Review',
  },
  {
    quote:
      '“Excellent teachers who help students go beyond their level. Their hard work, guidance and true motivation have helped a lot of students.”',
    author: 'Sara Narula · Google Review',
  },
  {
    quote:
      '“I have improved a lot joining this prestigious institution... thank you sir and ma’am.”',
    author: 'Sheryl Shibu Therattil · Google Review',
  },
  {
    quote:
      '“The way they teach is too amazing, the humor and teaching methods make tough concepts easy to grasp.”',
    author: 'Aryan Dadwal · Google Review',
  },
];

export function LandingSections({ onSelectTargetFromSyllabus }: LandingSectionsProps) {
  const [sylTab, setSylTab] = useState<{ grade: GradeLevel; subject: CoreSubject }>({
    grade: 10,
    subject: 'Mathematics',
  });
  const [chapters, setChapters] = useState<ChapterMeta[]>(
    () => getCachedChaptersFor(sylTab.grade, sylTab.subject) ?? []
  );
  const [chaptersLoading, setChaptersLoading] = useState(
    () => getCachedChaptersFor(sylTab.grade, sylTab.subject) === null
  );
  const [chaptersError, setChaptersError] = useState('');
  const [mapLoaded, setMapLoaded] = useState(false);

  useEffect(() => {
    const cached = getCachedChaptersFor(sylTab.grade, sylTab.subject);
    if (cached !== null) {
      setChapters(cached);
      setChaptersLoading(false);
      setChaptersError('');
      return;
    }

    let cancelled = false;
    setChaptersLoading(true);
    setChaptersError('');

    fetchChaptersFor(sylTab.grade, sylTab.subject)
      .then((list) => {
        if (!cancelled) setChapters(list);
      })
      .catch((err) => {
        if (!cancelled) {
          setChapters([]);
          setChaptersError(
            err instanceof Error ? err.message : 'Unable to load chapters right now.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setChaptersLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [sylTab.grade, sylTab.subject]);

  return (
    <>
      {/* How It Works */}
      <section id="howItWorksSection" className="section-block" aria-label="How the Diagnostic Works">
        <div className="section-head">
          <span className="section-kicker">Simple For Parents &amp; Students</span>
          <h2 className="section-title">An Honest Checkup in 3 Easy Steps.</h2>
          <p className="section-sub">
            Made for mobile phones—quick tap-only MCQs you can finish at home with zero typing.
          </p>
        </div>

        <div className="steps-grid">
          <article className="panel pad step-card">
            <div className="step-icon-row">
              <span className="step-num">
                <Zap size={18} aria-hidden="true" />
              </span>
              <span className="step-tag">STEP 01</span>
            </div>
            <h3 className="step-card-title">Pick Class 9 or 10 CBSE</h3>
            <p className="step-card-desc">
              Choose Maths or Science. We generate a focused test from important NCERT &amp; CBSE
              Board chapters.
            </p>
          </article>

          <article className="panel pad step-card step-amber">
            <div className="step-icon-row">
              <span className="step-num">
                <CheckSquare size={18} aria-hidden="true" />
              </span>
              <span className="step-tag">STEP 02</span>
            </div>
            <h3 className="step-card-title">Tap Through Quick CBSE MCQs</h3>
            <p className="step-card-desc">
              No typing on a phone keyboard. Focused multiple-choice questions test real concept
              clarity across chapters.
            </p>
          </article>

          <article className="panel pad step-card step-cobalt">
            <div className="step-icon-row">
              <span className="step-num">
                <Target size={18} aria-hidden="true" />
              </span>
              <span className="step-tag">STEP 03</span>
            </div>
            <h3 className="step-card-title">Review Report &amp; Meet Our Teachers</h3>
            <p className="step-card-desc">
              See strong vs weak chapters immediately—and visit our Sector 46/C center if you’d like
              personal small-batch support.
            </p>
          </article>
        </div>
      </section>

      {/* Syllabus Coverage Tabs */}
      <section
        id="syllabusSection"
        className="section-block"
        aria-label="Class 9 and 10 Syllabus Coverage"
      >
        <div className="section-head">
          <span className="section-kicker">CBSE &amp; NCERT Aligned</span>
          <h2 className="section-title">Class 9 &amp; 10 CBSE Chapters Covered.</h2>
        </div>

        <div className="panel">
          <div className="list-header pad">
            <div>
              <h3 className="panel-heading">Preview Chapters Included</h3>
              <p className="section-sub">
                See the CBSE chapters available in this checkup before starting.
              </p>
            </div>
            <div className="syllabus-tabs" role="tablist" aria-label="Syllabus Grade and Subject">
              {(
                [
                  { grade: 10, subject: 'Mathematics', label: '10th Maths' },
                  { grade: 10, subject: 'Science', label: '10th Science' },
                  { grade: 9, subject: 'Mathematics', label: '9th Maths' },
                  { grade: 9, subject: 'Science', label: '9th Science' },
                ] as const
              ).map((tab) => {
                const active = sylTab.grade === tab.grade && sylTab.subject === tab.subject;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`btn syllabus-tab ${active ? 'active' : ''}`}
                    onClick={() => setSylTab({ grade: tab.grade, subject: tab.subject })}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="syllabus-grid pad">
            {chaptersLoading ? (
              <p className="count-label">
                Loading Class {sylTab.grade} {sylTab.subject} chapters…
              </p>
            ) : chaptersError ? (
              <p className="count-label">{chaptersError}</p>
            ) : chapters.length === 0 ? (
              <p className="count-label">
                No chapters added yet for Class {sylTab.grade} {sylTab.subject}.
              </p>
            ) : (
              chapters.map((ch) => (
                <div
                  key={ch.id}
                  className={`syl-card ${sylTab.subject === 'Science' ? 'science' : ''}`}
                >
                  <strong>{ch.name}</strong>
                  <span className="syl-weight">
                    Class {sylTab.grade} · {sylTab.subject}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="summary-bar">
            <span className="summary-label">
              Want to see how your child scores in Class {sylTab.grade} {sylTab.subject}?
            </span>
            <button
              type="button"
              className="btn primary"
              onClick={() => onSelectTargetFromSyllabus(sylTab.grade, sylTab.subject)}
            >
              Take Free Class {sylTab.grade}{' '}
              {sylTab.subject === 'Mathematics' ? 'Maths' : 'Science'} Test →
            </button>
          </div>
        </div>
      </section>

      {/* Google Reviews & Experience */}
      <section
        id="reviewsSection"
        className="section-block"
        aria-label="Student Reviews on Google"
      >
        <div className="section-head">
          <span className="section-kicker">Chandigarh &amp; Tricity Trust</span>
          <h2 className="section-title">Why Tricity Parents Choose Our Small Batches.</h2>
          <p className="section-sub">
            17 years of calm, concept-first mentoring in Sector 46/C—small batch sizes, reasonable
            fees, and teachers who know every student by name.
          </p>
        </div>

        <div className="reviews-grid">
          <div className="panel pad rating-summary-card">
            <div className="rating-big">4.8 ★</div>
            <div className="rating-meta">Average Google Rating</div>
            <div className="rating-stat">
              <strong>86%</strong> five-star parent &amp; student ratings
            </div>
            <div className="rating-exp">
              <strong>Small Batches · Reasonable Fees</strong>
              <span>Est. Nov 2009 · #3449, Sector 46/C, Chandigarh</span>
            </div>
          </div>

          {REVIEWS.map((rev) => (
            <blockquote key={rev.author} className="panel pad review-card">
              <div className="review-stars" aria-label="5 out of 5 stars">
                ★★★★★
              </div>
              <p className="review-quote">{rev.quote}</p>
              <footer className="review-author">— {rev.author}</footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* Google Business Profile / Visit Us */}
      <section
        id="visitSection"
        className="section-block"
        aria-label="Visit Disha Learning in Chandigarh"
      >
        <div className="section-head">
          <span className="section-kicker">Offline Classes · Sector 46/C, Chandigarh</span>
          <h2 className="section-title">
            Looking for Personal Attention in a Small Batch? Come Meet Us.
          </h2>
        </div>

        <div className="panel visit-grid">
          <div className="pad visit-info">
            <span className="panel-badge badge-amber">Small Batches · Reasonable Fees</span>
            <h3 className="panel-heading">Disha Learning — Sector 46/C Center</h3>
            <p className="section-sub">
              Offline CBSE coaching for Classes 9th, 10th, 11th &amp; 12th (Mathematics &amp;
              Science, plus JEE/NEET foundation). Bring your child’s free diagnostic report for a
              warm, no-pressure 1-on-1 chat with our teachers.
            </p>

            <div className="visit-details">
              <div className="visit-row">
                <strong>Center Address</strong>
                <span>#3449, Sector 46/C, Chandigarh (Serving Chandigarh, Mohali &amp; Panchkula)</span>
              </div>
              <div className="visit-row">
                <strong>Why Parents Prefer Disha</strong>
                <span>Small batch sizes, regular doubt clearing &amp; honest fee structure</span>
              </div>
              <div className="visit-row">
                <strong>Timings &amp; Direct Helpline (Mon – Fri, 1 PM – 8 PM)</strong>
                <span>
                  <a href="tel:+919779103449">+91 9779103449</a> ·{' '}
                  <a href="tel:+918847342181">+91 8847342181</a>
                </span>
              </div>
            </div>

            <div className="actions">
              <a href="tel:+919779103449" className="btn primary">
                <Phone size={16} aria-hidden="true" />
                <span>Call +91 9779103449</span>
              </a>
              <a
                href="https://wa.me/919779103449?text=Hi%20Disha%20Learning%2C%20we%20are%20looking%20for%20small-batch%20CBSE%20offline%20classes%20in%20Chandigarh%20and%20would%20like%20to%20visit%20Sector%2046%2FC."
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-amber"
              >
                Ask About Batches on WhatsApp
              </a>
            </div>
          </div>

          <div className="visit-map-box">
            {!mapLoaded ? (
              <div className="map-placeholder">
                <MapPin size={28} color="var(--green)" aria-hidden="true" />
                <p className="map-place-title">Disha Learning · Sector 46/C, Chandigarh</p>
                <p className="map-place-sub">
                  Interactive map loads on tap so ad clicks load instantaneously on 4G/5G.
                </p>
                <div className="actions">
                  <button type="button" className="btn" onClick={() => setMapLoaded(true)}>
                    Load Google Map
                  </button>
                  <a
                    href="https://maps.google.com/?q=Disha+Learning+Sector+46C+Chandigarh"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn"
                  >
                    <span>Open in Maps</span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </div>
              </div>
            ) : (
              <iframe
                title="Disha Learning Sector 46/C Chandigarh Google Map"
                src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d905.4136219952284!2d76.7634665246705!3d30.697314882049962!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x390fec4230c95f01%3A0x5d1b19688b9e39d1!2sDisha%20Learning%2CChandigarh!5e0!3m2!1sen!2sin!4v1663610557067!5m2!1sen!2sin"
                className="map-frame"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
