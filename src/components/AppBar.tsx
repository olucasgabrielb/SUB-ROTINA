'use client';

import Link from 'next/link';

export default function AppBar({ title }: { title?: string }) {
  return (
    <header className="appbar">
      <Link href="/" className="icon-btn" aria-label="Perfil">◌</Link>
      <div className="brand">{title ?? 'SUB-ROTINA'}</div>
      <button className="icon-btn" aria-label="Notificações">🔔</button>
    </header>
  );
}
