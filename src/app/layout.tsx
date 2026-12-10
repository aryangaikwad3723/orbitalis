import type { Metadata, Viewport } from 'next';
import './globals.css';
import ClientShell from '@/components/layout/ClientShell';
import { SITE_URL } from '@/lib/site';

export const viewport: Viewport = {
  themeColor: '#05060A',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Orbitalis — A Journey Through Our Solar System',
    template: '%s | Orbitalis',
  },
  description:
    'The Solar System is mostly empty. Travel from the Sun to Neptune and Voyager 1 in an interactive 3D journey built with real JPL ephemeris data.',
  keywords: [
    'solar system',
    'planets',
    'space',
    'astronomy',
    'interactive 3D',
    'JPL ephemeris',
    'Voyager',
    'Pale Blue Dot',
    'Orbitalis',
  ],
  authors: [{ name: 'Aryan Gaikwad' }],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_URL,
    siteName: 'Orbitalis',
    title: 'Orbitalis — A Journey Through Our Solar System',
    description:
      'Eight worlds. One star. Travel across the real emptiness of our Solar System.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Orbitalis — A Journey Through Our Solar System',
    description:
      'Eight worlds. One star. Travel across the real emptiness of our Solar System.',
  },
  robots: { index: true, follow: true },
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icons/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon',
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Orbitalis',
  url: SITE_URL,
  applicationCategory: 'EducationalApplication',
  operatingSystem: 'Web',
  description:
    'An interactive journey through the true scale and orbital distances of our Solar System.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[#05060A] text-[#F1F2F4]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>

        <div
          aria-live="polite"
          aria-atomic="true"
          id="planet-announcer"
          className="sr-only"
        />

        <ClientShell>{children}</ClientShell>
      </body>
    </html>
  );
}
