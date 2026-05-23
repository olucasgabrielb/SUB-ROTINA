'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS: { href: string; label: string; ico: string }[] = [
  { href: '/',           label: 'Dashboard',  ico: '▦' },
  { href: '/calendario', label: 'Calendário', ico: '▤' },
  { href: '/fluxo',      label: 'Fluxo',      ico: '↕' },
  { href: '/insights',   label: 'Insights',   ico: '◆' },
  { href: '/sistema',    label: 'Sistema',    ico: '⚙' },
];

export default function BottomNav() {
  const path = usePathname();
  return (
    <nav className="bottomnav">
      {ITEMS.map((it) => {
        const active = it.href === '/' ? path === '/' : path.startsWith(it.href);
        return (
          <Link key={it.href} href={it.href} className={active ? 'active' : ''}>
            <span className="ico">{it.ico}</span>
            <span>{it.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
