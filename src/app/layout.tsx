import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans } from 'next/font/google';
import './globals.css';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex',
});

export const metadata: Metadata = {
  title: 'Disha Learning — Free Class 9 & 10 AI Board Readiness Test | Chandigarh',
  description:
    'Take Disha Learning’s free AI-customized Class 9 & 10 Board Readiness Test (MCQs + Speech-first Long Answers). Spot weak Maths & Science chapters in 8 minutes.',
  openGraph: {
    title: 'Disha Learning — Free Class 9 & 10 AI Board Readiness Test',
    description:
      'Speak or tap your answers in 8 minutes. Get an instant AI chapter-by-chapter strength & weakness report for CBSE Class 9 & 10 Maths & Science.',
    type: 'website',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0B5D46',
};

const localBusinessJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: 'Disha Learning',
  description:
    'Coaching institute in Sector 46/C, Chandigarh for Class 9, 10, 11 & 12 Mathematics and Science, offering AI diagnostic tests for Board exams.',
  telephone: '+91-9779103449',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '#3449, Sector 46/C',
    addressLocality: 'Chandigarh',
    addressRegion: 'CH',
    addressCountry: 'IN',
  },
  aggregateRating: {
    '@type': 'AggregateRating',
    ratingValue: '4.8',
    reviewCount: '36',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={ibmPlexSans.variable}>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
