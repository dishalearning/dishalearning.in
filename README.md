# Disha Learning (`dishalearning.in`)

High-performance Next.js (App Router + TypeScript) landing page, ad conversion funnel, and speech-first AI diagnostic test scaffolding for **Disha Learning** (Sector 46/C, Chandigarh), styled with the `knowledge-bank` design system and color tokens.

## Architecture Overview

- **Landing & Ad Conversion Funnel** (`src/components/LeadFormCard.tsx`, `src/components/LandingSections.tsx`):
  - Mobile-first lead capture (Name + 10-digit Phone + Class 9/10 + Maths/Science/Both + optional Chapter customization).
  - Captures ad attribution params (`utm_source`, `utm_medium`, `utm_campaign`, `utm_term`, `gclid`, `fbclid`).
  - Google Business Profile section (4.8★ rating summary, student reviews, Sector 46/C address, click-to-load lazy Google Maps embed so initial ad load stays instant).
- **Speech-First Diagnostic Runner** (`src/components/TestRunner.tsx`, `src/components/SpeechLongAnswer.tsx`, `src/lib/speech.ts`):
  - Fast MCQ tap selection + Speech-First Long Answer UI (`en-IN` Web Speech API + Web Audio `AnalyserNode` waveform + "Simulate Voice Demo" fallback + editable transcript).
- **AI Diagnostic Report** (`src/components/DiagnosticReport.tsx`):
  - Strong / Needs Attention / Weak chapter breakdown, NCERT practice roadmap, question-by-question feedback with matched/missing marking-scheme keywords, and faculty callback / WhatsApp lead conversion.

## Wiring the `quiz-engine` API

Open `src/lib/api.ts`:
1. Set `NEXT_PUBLIC_API_BASE_URL` (e.g. `https://api.dishalearning.in` or `http://localhost:8000`).
2. Flip `API_CONFIG.useMock = false` (and `requireOtp: true` if OTP verification is enabled).

Expected endpoints:
- `POST /users` (`LeadUserPayload` → `LeadUserResponse`)
- `POST /users/verify-otp` (`{ mobileNumber, otp }` → `{ verified }`)
- `POST /tests/generate` (`TestGenerationPayload` → `GeneratedTestResponse`)
- `POST /tests/submit` (`{ testId, userId, grade, subject, answers }` → `DiagnosticReportResponse`)
- `POST /leads/callback` (`CallbackRequestPayload` → `CallbackResponse`)

## Development

```bash
npm install
npm run dev
npm run build
```
