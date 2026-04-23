import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'FocusForge OS - AI-Powered Productivity for Freelancers',
  description: 'Local-first productivity SaaS for freelancers and deep workers. Write better proposals, track streaks, maintain focus.',
  keywords: ['productivity', 'freelance', 'proposals', 'focus', 'writing', 'AI'],
  authors: [{ name: 'FocusForge' }],
};

// Export viewport separately (Next.js 14 requirement)
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
      </body>
    </html>
  );
}