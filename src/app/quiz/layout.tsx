import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import JsonLdBreadcrumb from '@/components/seo/JsonLdBreadcrumb';

export const metadata: Metadata = {
  title: '8-Question Solar System Quiz',
  description:
    'Test your intuition on the true scale, temperatures, moons, and light-travel distances of our Solar System.',
};

const quizJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Quiz',
  name: 'Orbitalis 8-Question Solar System Quiz',
  educationalAlignment: {
    '@type': 'AlignmentObject',
    alignmentType: 'educationalSubject',
    targetName: 'Astronomy & Planetary Science',
  },
  about: { '@type': 'Thing', name: 'Solar System' },
};

export default function QuizLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <JsonLdBreadcrumb
        items={[
          { name: 'Guided Tour', url: '/' },
          { name: 'Solar System Quiz', url: '/quiz' },
        ]}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(quizJsonLd) }}
      />
      {children}
    </>
  );
}
