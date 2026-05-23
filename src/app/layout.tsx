import './globals.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import BottomNav from '@/components/BottomNav';

export const metadata: Metadata = {
  title: 'Sub-rotina',
  description: 'Calendário + fluxo de caixa + organização de tarefas. Offline-first.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  themeColor: '#faf8ff',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="app">{children}</div>
        <BottomNav />
      </body>
    </html>
  );
}
