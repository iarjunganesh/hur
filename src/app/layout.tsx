import type {Metadata, Viewport} from 'next';
import type {ReactNode} from 'react';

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

export const viewport: Viewport = {themeColor: '#10292e', colorScheme: 'light'};

export default function RootLayout({children}: Readonly<{children: ReactNode}>) {
  return <html lang="en">
    <head>
      <link rel="stylesheet" href="/assets/brand/tokens.css" />
      <link rel="stylesheet" href="/styles.css" />
    </head>
    <body>{children}</body>
  </html>;
}
