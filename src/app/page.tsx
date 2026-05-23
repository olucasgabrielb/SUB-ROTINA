'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useStore } from '@/lib/useStore';
import {
  computeInsights,
  expandEvents,
  projectCashFlow,
  todayId,
} from '@/lib/clientStore';
import AppBar from '@/components/AppBar';
import EventComposer from '@/components/EventComposer';
import { EventRow } from '@/components/EventRow';

export default function Home() {
  const user = useStore();
  const [composer, setComposer] = useState(false);

  const today = todayId();
  const startOfDay = today + 'T00:00:00';
  const endOfDay = today + 'T23:59:59';
  const occs = useMemo(() => (user ? expandEvents(startOfDay, endOfDay) : []), [user, startOfDay, endOfDay]);
  const flow = useMemo(() => (user ? projectCashFlow(today, today) : []), [user, today]);
  const horizonFlow = useMemo(
    () => (user ? projectCashFlow(today, new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)) : []),
    [user, today]
  );
  const insights = useMemo(() => (user ? computeInsights() : []), [user]);

  if (!user) {
    return (
      <>
        <AppBar />
        <div className="muted-2 tiny">Carregando estado local…</div>
      </>
    );
  }

  const todayFlow = flow[0] ?? { inflow: 0, outflow: 0, balanceAfter: user.config.global.startingCashBalance };
  const balance = user.config.global.startingCashBalance;
  const firstNeg = horizonFlow.find((d) => d.balanceAfter < 0);

  return (
    <>
      <AppBar />

      <div className="kpi-tiles">
        <Link href="/insights" className="tile" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="label">Saldo disponível</div>
          <div className="value">R$ {balance.toFixed(2)}</div>
        </Link>
        <Link href="/fluxo" className="tile" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="label">Saídas previstas hoje</div>
          <div className="value red">R$ {todayFlow.outflow.toFixed(2)}</div>
        </Link>
      </div>

      {insights.length > 0 && (
        <Link href="/insights" className="card tinted" style={{ display: 'block', textDecoration: 'none', color: 'inherit' }}>
          <div className="row" style={{ gap: 8 }}>
            <span style={{ fontSize: 22 }}>◆</span>
            <div>
              <div style={{ fontWeight: 700 }}>Insights da IA</div>
              <div className="tiny muted">{insights[0].body}</div>
            </div>
          </div>
        </Link>
      )}

      <div className="section-title">Agenda & Fluxo — hoje</div>
      <DayTimeline occurrences={occs} />

      {firstNeg && (
        <div className="alert" style={{ marginTop: 12 }}>
          <strong>⚠ Caixa negativo projetado:</strong> seu saldo fica em R$ {firstNeg.balanceAfter.toFixed(2)} no dia {firstNeg.date.slice(8, 10)}/{firstNeg.date.slice(5, 7)}.
        </div>
      )}

      <button className="fab" onClick={() => setComposer(true)} aria-label="Novo">+</button>
      <EventComposer open={composer} onClose={() => setComposer(false)} defaultDate={today} />
    </>
  );
}

function DayTimeline({ occurrences }: { occurrences: ReturnType<typeof expandEvents> }) {
  if (occurrences.length === 0) {
    return <div className="muted-2 tiny" style={{ padding: 12 }}>Sem compromissos hoje. Toque em + para criar.</div>;
  }
  return (
    <div>
      {occurrences.map((o) => (
        <EventRow key={o.occurrenceId} occ={o} />
      ))}
    </div>
  );
}
