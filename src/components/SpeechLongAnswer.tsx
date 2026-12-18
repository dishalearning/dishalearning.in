'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, RotateCcw, Sparkles, Square } from 'lucide-react';
import { SpeechController, type SpeechState } from '@/lib/speech';

interface SpeechLongAnswerProps {
  questionId: string;
  value: string;
  sampleTranscript?: string;
  onChange: (nextText: string, mode: 'voice' | 'typed', durationSec: number) => void;
}

const WAVE_BAR_COUNT = 20;

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function SpeechLongAnswer({
  questionId,
  value,
  sampleTranscript,
  onChange,
}: SpeechLongAnswerProps) {
  const [speechState, setSpeechState] = useState<SpeechState>('idle');
  const [interimText, setInterimText] = useState('');
  const [level, setLevel] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [notice, setNotice] = useState('');
  const [inputMode, setInputMode] = useState<'voice' | 'typed'>('voice');

  const controllerRef = useRef<SpeechController | null>(null);
  const latestValueRef = useRef(value);
  const latestDurationRef = useRef(durationSec);

  latestValueRef.current = value;
  latestDurationRef.current = durationSec;

  useEffect(() => {
    const ctrl = new SpeechController({
      onStateChange: (next) => {
        setSpeechState(next);
        if (next === 'idle') setInterimText('');
      },
      onTranscript: ({ finalText, interimText: interim }) => {
        setInterimText(interim);
        setInputMode('voice');
        onChange(finalText, 'voice', latestDurationRef.current);
      },
      onLevel: (lvl) => setLevel(lvl),
      onDuration: (secs) => setDurationSec(secs),
      onError: (msg) => setNotice(msg),
    });

    controllerRef.current = ctrl;
    return () => {
      ctrl.stop();
    };
    // Reset controller per questionId so recordings never bleed across questions
  }, [questionId]);

  // Keep duration synced cleanly when switching questions
  useEffect(() => {
    setDurationSec(0);
    setInterimText('');
    setNotice('');
  }, [questionId]);

  const isActive = speechState !== 'idle';

  const wordCount = useMemo(() => {
    const trimmed = value.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [value]);

  const barHeights = useMemo(() => {
    return Array.from({ length: WAVE_BAR_COUNT }, (_, idx) => {
      if (!isActive) return 4;
      const wave = Math.abs(Math.sin(idx * 0.65 + level * 9));
      return Math.max(4, Math.round(4 + level * 18 * (0.45 + wave * 0.55)));
    });
  }, [isActive, level]);

  const handleMicToggle = () => {
    setNotice('');
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    if (isActive) {
      ctrl.stop();
    } else {
      ctrl.start(latestValueRef.current);
    }
  };

  const handleSimulateVoice = () => {
    setNotice('');
    const ctrl = controllerRef.current;
    if (!ctrl) return;
    const demo =
      sampleTranscript ||
      'First we write the given values, apply the standard NCERT formula step by step, and verify the units in the final answer.';
    ctrl.simulateDictation(demo, latestValueRef.current);
  };

  const handleClear = () => {
    controllerRef.current?.stop();
    controllerRef.current?.resetDuration();
    setInterimText('');
    setNotice('');
    onChange('', inputMode, 0);
  };

  return (
    <div className="speech-box">
      <div className="speech-hero">
        <button
          type="button"
          className={`mic-btn ${isActive ? 'listening' : ''}`}
          aria-pressed={isActive}
          aria-label={isActive ? 'Stop voice recording' : 'Tap to speak your answer'}
          onClick={handleMicToggle}
        >
          <span className="mic-ring" aria-hidden="true" />
          {isActive ? <Square size={24} aria-hidden="true" /> : <Mic size={28} aria-hidden="true" />}
        </button>

        <div className="speech-status-col">
          <div className="speech-status-head">
            <strong>
              {speechState === 'listening'
                ? 'Listening… speak your answer clearly (Tap square to stop)'
                : speechState === 'simulating'
                ? 'Simulating live spoken answer…'
                : 'Tap the mic and speak your answer'}
            </strong>
            <span className={`mic-timer ${isActive ? 'live' : ''}`}>
              {formatDuration(durationSec)}
            </span>
          </div>
          <p className="speech-status-sub">
            Explain the formula, steps, or reason aloud — AI grades concepts, not spelling.
          </p>
          <div className={`waveform ${isActive ? 'active' : ''}`} aria-hidden="true">
            {barHeights.map((h, i) => (
              <span key={i} className="wave-bar" style={{ height: `${h}px` }} />
            ))}
          </div>
        </div>
      </div>

      {interimText && (
        <div className="speech-interim" aria-live="polite">
          <span className="interim-label">Hearing:</span>
          <span>{interimText}</span>
        </div>
      )}

      {notice && (
        <div className="alert-error" role="status">
          {notice}
        </div>
      )}

      <div className="speech-tools-row">
        <button type="button" className="btn btn-sm" onClick={handleSimulateVoice}>
          <Sparkles size={15} aria-hidden="true" />
          <span>Simulate Voice Demo</span>
        </button>
        <button type="button" className="btn btn-sm" onClick={handleClear} disabled={!value && !isActive}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>Clear</span>
        </button>
        <span className="count-label">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
          {wordCount >= 16 ? ' · Ready for AI check' : ''}
        </span>
      </div>

      <label className="field" htmlFor={`longAnswer-${questionId}`}>
        Your Spoken / Edited Answer
        <textarea
          id={`longAnswer-${questionId}`}
          rows={4}
          placeholder="Tap the mic above and speak — your words appear live here. You can also tap to edit any term."
          value={value}
          onChange={(e) => {
            setInputMode('typed');
            onChange(e.target.value, 'typed', durationSec);
          }}
        />
      </label>
    </div>
  );
}
