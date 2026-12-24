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
  metadataBase: new URL('https://dishalearning.in'),
  title: 'Disha Learning — Free CBSE Class 9 & 10 Diagnostic Test | Sector 46, Chandigarh',
  description:
    'Check your child’s CBSE Class 9 & 10 Maths & Science readiness with a quick tap-only MCQ checkup. Instant strong & weak chapter report by Disha Learning, Chandigarh (small batches, reasonable fees, est. 2009).',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Disha Learning — Free CBSE Class 9 & 10 Checkup | Chandigarh',
    description:
      'Tap through quick CBSE MCQs on your phone. Get a clear chapter-by-chapter strength & weakness report from Disha Learning, Sector 46/C, Chandigarh.',
    url: 'https://dishalearning.in/',
    siteName: 'Disha Learning',
    type: 'website',
    images: [
      {
        url: '/logo.png',
        alt: 'Disha Learning, Sector 46/C, Chandigarh',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'Disha Learning — Free CBSE Class 9 & 10 Checkup | Chandigarh',
    description:
      'Free Class 9 & 10 Maths & Science chapter diagnostic by Disha Learning, Sector 46/C, Chandigarh.',
    images: ['/logo.png'],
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
  url: 'https://dishalearning.in/',
  logo: 'https://dishalearning.in/logo.png',
  foundingDate: '2009-11',
  description:
    'Offline coaching institute in Sector 46/C, Chandigarh for CBSE Class 9, 10, 11 & 12 Mathematics and Science with small batches, personal attention, and reasonable fees since 2009.',
  telephone: '+91-9779103449',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '#3449, Sector 46/C',
    addressLocality: 'Chandigarh',
    addressRegion: 'CH',
    postalCode: '160047',
    addressCountry: 'IN',
  },
  areaServed: [
    'Chandigarh',
    'Mohali',
    'Panchkula',
    'Sector 46 Chandigarh',
  ],
  openingHoursSpecification: [
    {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      opens: '13:00',
      closes: '20:00',
    },
  ],
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Disha Learning Coaching Programs',
    itemListElement: [
      {
        '@type': 'Course',
        name: 'Class 9 Mathematics & Science Foundation',
        description: 'Small-batch offline CBSE & NCERT coaching for Class 9 in Chandigarh.',
      },
      {
        '@type': 'Course',
        name: 'Class 10 CBSE Board Mathematics & Science',
        description: 'Small-batch offline CBSE Class 10 board preparation in Sector 46/C, Chandigarh.',
      },
      {
        '@type': 'Course',
        name: 'Class 11 & 12 JEE / NEET Preparation',
        description: 'Offline Mathematics and Science preparation for Class 11 & 12 in Chandigarh.',
      },
    ],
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
