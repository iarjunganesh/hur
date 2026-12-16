import type {Metadata, Viewport} from 'next';
import type {ReactNode} from 'react';
import {THEME_INIT_SCRIPT} from '../web/lib/theme.ts';

const title = 'HuR | Workforce Intelligence Lab';
const description = 'HuR: HR workflows that close on evidence, not reports. Workforce analytics on synthetic data.';

export const metadata: Metadata = {
  title,
  description,
  metadataBase: new URL('https://hur.arjunganesh.dev'),
  alternates: {canonical: '/'},
  openGraph: {
    type: 'website',
    url: '/',
    title,
    description: 'Technology as a resource for humans. HR workflows that close on evidence, not reports. Workforce analytics on synthetic data.',
    images: [{url: '/assets/brand/social-card.png', alt: 'HuR wordmark with the tagline Technology as a resource for humans.'}],
  },
  twitter: {card: 'summary_large_image'},
  icons: {
    icon: [{url: '/assets/brand/icon.svg', type: 'image/svg+xml'}, {url: '/assets/brand/favicon.ico', rel: 'alternate icon'}],
    apple: '/assets/brand/apple-touch-icon.png',
  },
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {themeColor: '#111214', colorScheme: 'light dark'};

export default function RootLayout({children}: Readonly<{children: ReactNode}>) {
  // The inline script sets data-theme on <html> before hydration, so React must not report it.
  return <html lang="en" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{__html: THEME_INIT_SCRIPT}} />
      <link rel="stylesheet" href="/assets/brand/tokens.css" />
      <link rel="stylesheet" href="/styles.css" />
    </head>
    <body>{children}</body>
  </html>;
}
