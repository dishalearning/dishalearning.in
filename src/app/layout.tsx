import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Sans } from 'next/font/google';
import 'katex/dist/katex.min.css';
import './globals.css';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-plex',
});

export const metadata: Metadata = {
  title: 'Disha Learning — Free CBSE Class 9 & 10 Diagnostic Test | Sector 46, Chandigarh',
  description:
    'Check your child’s CBSE Class 9 & 10 Maths & Science readiness with a quick tap-only MCQ checkup. Instant strong & weak chapter report by Disha Learning, Chandigarh (small batches, reasonable fees, est. 2009).',
  openGraph: {
    title: 'Disha Learning — Free CBSE Class 9 & 10 Checkup | Chandigarh',
    description:
      'Tap through quick CBSE MCQs on your phone. Get a clear chapter-by-chapter strength & weakness report from Disha Learning, Sector 46/C, Chandigarh.',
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
    'Offline coaching institute in Sector 46/C, Chandigarh for CBSE Class 9, 10, 11 & 12 Mathematics and Science with small batches, personal attention, and reasonable fees since 2009.',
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
