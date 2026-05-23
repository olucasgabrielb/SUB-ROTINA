'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/lib/useStore';
import { expandEvents, projectCashFlow, todayId } from '@/lib/clientStore';
import AppBar from '@/components/AppBar';
import EventComposer from '@/components/EventComposer';
import { EventRow } from '@/components/EventRow';
import type { EventOccurrence } from '@/lib/types';

type Filter = 'ALL' | 'INCOME' | 'EXPENSE' | 'OVERDUE';

export default function FlowPage() {
  const user = useStore();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [composer, setComposer] = useState(false);

  const today = todayId();
  const horizon = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  const all = useMemo(
    () => (user ? expandEvents(today + 'T00:00:00', horizon + 'T23:59:59') : []),
    [user, today, horizon]
  );
  const flow = useMemo(() => (user ? projectCashFlow(today, horizon) : []), [user, today, horizon]);
  const balance7d = flow.slice(0, 7).reduce((b, d) => b + d.net, user?.config.global.startingCashBalance ?? 0);

  if (!user) return <><AppBar /><div className="muted-2 tiny">Carregando…</div></>;

  const financial = all.filter((o) =>
    ['INCOME', 'EXPENSE', 'PLANNING', 'INVESTMENT', 'GOAL'].includes(o.event.kind)
  );

  const filtered = financial.filter((o) => {
    if (filter === 'ALL') return true;
    if (filter === 'INCOME') return o.event.kind === 'INCOME';
    if (filter === 'EXPENSE') return o.event.kind === 'EXPENSE';
    return false;
  });

  const buckets: { label: string; items: EventOccurrence[] }[] = [
    { label: 'Hoje', items: [] },
    { label: 'Amanhã', items: [] },
    { label: 'Esta semana', items: [] },
    { label: 'Próximas semanas', items: [] },
  ];
  const todayD = new Date(today + 'T00:00:00');
  const tomorrowD = new Date(todayD.getTime() + 86400000);
  const weekEnd = new Date(todayD.getTime() + 7 * 86400000);

  for (const o of filtered) {
    const d = new Date(o.startsAt);
    if (d.toISOString().slice(0, 10) === today) buckets[0].items.push(o);
    else if (d.toISOString().slice(0, 10) === tomorrowD.toISOString().slice(0, 10)) buckets[1].items.push(o);
    else if (d < weekEnd) buckets[2].items.push(o);
    else buckets[3].items.push(o);
  }

  return (
    <>
      <AppBar />

      <h2 style={{ margin: '0 0 4px' }}>Fluxo de Caixa</h2>
      <div className="muted tiny" style={{ marginBottom: 12 }}>
        Controle de liquidez e obrigações operacionais.
      </div>

      <div className="card">
        <div className="label">Saldo projetado (7d)</div>
        <div className="display">R$ {balance7d.toFixed(2)}</div>
      </div>

      <div className="tab-bar">
        <button className={filter === 'ALL' ? 'active' : ''} onClick={() => setFilter('ALL')}>∞ Tudo</button>
        <button className={filter === 'INCOME' ? 'active' : ''} onClick={() => setFilter('INCOME')}>↓ Entradas</button>
        <button className={filter === 'EXPENSE' ? 'active' : ''} onClick={() => setFilter('EXPENSE')}>↑ Saídas</button>
      </div>

      {buckets.map((b) => b.items.length > 0 && (
        <div key={b.label}>
          <div className="section-title">{b.label}</div>
          {b.items.map((o) => <EventRow key={o.occurrenceId} occ={o} showDate />)}
        </div>
      ))}

      {filtered.length === 0 && (
        <div className="muted-2 tiny" style={{ padding: 12 }}>
          Nada agendado financeiramente nos próximos 30 dias.
        </div>
      )}

      <button className="fab" onClick={() => setComposer(true)} aria-label="Novo">+</button>
      <EventComposer open={composer} onClose={() => setComposer(false)} />
    </>
  );
}
