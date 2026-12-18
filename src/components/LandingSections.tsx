'use client';

import { useState } from 'react';
import { ExternalLink, MapPin, Mic, Phone, Target, Zap } from 'lucide-react';
import { SYLLABUS_DATA } from '@/lib/mock-data';
import type { CoreSubject, GradeLevel, SubjectSelection } from '@/lib/types';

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
  const [mapLoaded, setMapLoaded] = useState(false);

  const chapters = SYLLABUS_DATA[sylTab.grade][sylTab.subject];

  return (
    <>
      {/* How It Works */}
      <section id="howItWorksSection" className="section-block" aria-label="How the Diagnostic Works">
        <div className="section-head">
          <span className="section-kicker">Fast &amp; Steady · Like Disha’s Formula</span>
          <h2 className="section-title">No Typing Essays. Just Tap, Speak &amp; Conquer Boards.</h2>
          <p className="section-sub">
            Built for phones so Class 9 &amp; 10 students finish in 8 minutes without frustration.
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
            <h3 className="step-card-title">Custom AI Paper in 5 Seconds</h3>
            <p className="step-card-desc">
              Pick Class 9 or 10 and Maths, Science, or Both. Our engine picks high-weightage CBSE
              Board &amp; NCERT concepts.
            </p>
          </article>

          <article className="panel pad step-card step-amber">
            <div className="step-icon-row">
              <span className="step-num">
                <Mic size={18} aria-hidden="true" />
              </span>
              <span className="step-tag">STEP 02</span>
            </div>
            <h3 className="step-card-title">Tap MCQs &amp; Speak Long Answers</h3>
            <p className="step-card-desc">
              Hate typing 5-line derivations on mobile? Tap the mic and explain your reasoning aloud
              in plain English.
            </p>
          </article>

          <article className="panel pad step-card step-cobalt">
            <div className="step-icon-row">
              <span className="step-num">
                <Target size={18} aria-hidden="true" />
              </span>
              <span className="step-tag">STEP 03</span>
            </div>
            <h3 className="step-card-title">Instant Strong/Weak Chapter Map</h3>
            <p className="step-card-desc">
              Get color-coded strong vs weak chapters, missing CBSE marking keywords, and exact
              NCERT exercises to fix first.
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
          <span className="section-kicker">NCERT &amp; CBSE Blueprint</span>
          <h2 className="section-title">Every High-Weightage 9th &amp; 10th Chapter Covered.</h2>
        </div>

        <div className="panel">
          <div className="list-header pad">
            <div>
              <h3 className="panel-heading">Pick a Class &amp; Subject to Preview</h3>
              <p className="section-sub">Check marks distribution before starting your free test.</p>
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
            {chapters.map((ch) => (
              <div
                key={ch.id}
                className={`syl-card ${sylTab.subject === 'Science' ? 'science' : ''}`}
              >
                <strong>{ch.name}</strong>
                <span className="syl-weight">Board Weightage: ~{ch.weightage}</span>
              </div>
            ))}
          </div>

          <div className="summary-bar">
            <span className="summary-label">
              Ready to test your Class {sylTab.grade} {sylTab.subject} readiness right now?
            </span>
            <button
              type="button"
              className="btn primary"
              onClick={() => onSelectTargetFromSyllabus(sylTab.grade, sylTab.subject)}
            >
              Test Class {sylTab.grade} {sylTab.subject} Free →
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
          <span className="section-kicker">Proven Chandigarh Results</span>
          <h2 className="section-title">4.8★ Rated by Sector 46 Parents &amp; Toppers.</h2>
          <p className="section-sub">
            16+ years of mentoring Board, JEE &amp; NEET achievers in Chandigarh since November 2009.
          </p>
        </div>

        <div className="reviews-grid">
          <div className="panel pad rating-summary-card">
            <div className="rating-big">4.8 ★</div>
            <div className="rating-meta">Average Google Rating across 36+ reviews</div>
            <div className="rating-stat">
              <strong>86%</strong> five-star parent &amp; student ratings
            </div>
            <div className="rating-exp">
              <strong>16+ Years of Excellence</strong>
              <span>Established Nov 2009 · #3449, Sector 46/C, Chandigarh</span>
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
          <span className="section-kicker">Offline + Hybrid Doubt Support</span>
          <h2 className="section-title">
            Turn Weak Chapters into 95+ Marks. Visit Disha Learning, Sector 46/C.
          </h2>
        </div>

        <div className="panel visit-grid">
          <div className="pad visit-info">
            <span className="panel-badge badge-amber">Google Business Profile</span>
            <h3 className="panel-heading">Disha Learning Coaching Center</h3>
            <p className="section-sub">
              Classes 9th, 10th, 11th &amp; 12th (Mathematics &amp; Science · Boards, JEE &amp; NEET).
              Walk in with your AI Diagnostic Report for a free 1-on-1 counseling session.
            </p>

            <div className="visit-details">
              <div className="visit-row">
                <strong>Center Address</strong>
                <span>#3449, Sector 46/C, Chandigarh</span>
              </div>
              <div className="visit-row">
                <strong>Counseling &amp; Batch Timings</strong>
                <span>Mon – Fri · 1:00 PM to 8:00 PM</span>
              </div>
              <div className="visit-row">
                <strong>Direct Helpline</strong>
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
                href="https://wa.me/919779103449?text=Hi%20Disha%20Learning%2C%20I%20visited%20your%20page%20and%20want%20to%20know%20more%20about%20Class%209%2F10%20batches."
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-amber"
              >
                WhatsApp Counselor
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
