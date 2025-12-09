import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { SWRConfig } from 'swr';
import './globals.css';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Sistema de Seguimiento de Hábitos',
  description: 'Rastrea tus hábitos diarios, calcula tus rachas y visualiza tu progreso con gráficos interactivos.',
  keywords: ['hábitos', 'productividad', 'seguimiento', 'racha', 'metas'],
  authors: [{ name: 'Habit Tracker Team' }],
  
  // Open Graph
  openGraph: {
    title: 'Sistema de Seguimiento de Hábitos',
    description: 'Rastrea tus hábitos diarios y visualiza tu progreso',
    type: 'website',
    url: 'https://habits.example.com',
    siteName: 'Habit Tracker',
  },
  
  // Twitter Card
  twitter: {
    card: 'summary_large_image',
    title: 'Sistema de Seguimiento de Hábitos',
    description: 'Rastrea tus hábitos diarios y visualiza tu progreso',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#3b82f6',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SWRConfig
          value={{
            revalidateOnFocus: true,
            revalidateOnReconnect: true,
            dedupingInterval: 2000,
            focusThrottleInterval: 5000,
          }}
        >
          {children}
        </SWRConfig>
      </body>
    </html>
  );
}
