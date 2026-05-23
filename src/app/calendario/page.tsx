'use client';

import { useMemo, useState } from 'react';
import { useStore } from '@/lib/useStore';
import {
  expandEvents,
  listCalendars,
  projectCashFlow,
  todayId,
  toggleCalendarVisible,
} from '@/lib/clientStore';
import AppBar from '@/components/AppBar';
import EventComposer from '@/components/EventComposer';
import { EventRow } from '@/components/EventRow';

const MONTH_NAMES = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro',
];

export default function CalendarPage() {
  const user = useStore();
  const today = todayId();
  const [cursor, setCursor] = useState<string>(today.slice(0, 7));
  const [selected, setSelected] = useState<string>(today);
  const [composer, setComposer] = useState(false);

  const calendars = useMemo(() => (user ? listCalendars() : []), [user]);
  const yyyy = Number(cursor.slice(0, 4));
  const mm = Number(cursor.slice(5, 7)) - 1;

  const first = new Date(Date.UTC(yyyy, mm, 1));
  const startDow = first.getUTCDay();
  const days: { iso: string; inMonth: boolean }[] = [];
  for (let i = 0; i < startDow; i++) {
    const d = new Date(Date.UTC(yyyy, mm, -startDow + i + 1));
    days.push({ iso: d.toISOString().slice(0, 10), inMonth: false });
  }
  const lastDay = new Date(Date.UTC(yyyy, mm + 1, 0)).getUTCDate();
  for (let d = 1; d <= lastDay; d++) {
    days.push({
      iso: `${yyyy}-${String(mm + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      inMonth: true,
    });
  }
  while (days.length % 7 !== 0 || days.length < 42) {
    const last = new Date(days[days.length - 1].iso + 'T00:00:00Z');
    last.setUTCDate(last.getUTCDate() + 1);
    days.push({ iso: last.toISOString().slice(0, 10), inMonth: last.getUTCMonth() === mm });
    if (days.length >= 42) break;
  }

  const monthFrom = days[0].iso;
  const monthTo = days[days.length - 1].iso;
  const occsAll = useMemo(
    () => (user ? expandEvents(monthFrom + 'T00:00:00', monthTo + 'T23:59:59') : []),
    [user, monthFrom, monthTo]
  );
  const byDay = useMemo(() => {
    const m = new Map<string, typeof occsAll>();
    for (const o of occsAll) {
      const k = o.startsAt.slice(0, 10);
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(o);
    }
    return m;
  }, [occsAll]);

  const flow = useMemo(
    () => (user ? projectCashFlow(today, today.slice(0, 8) + String(Number(today.slice(8, 10)) + 30).padStart(2, '0')) : []),
    [user, today]
  );
  const projectedEom = flow.length > 0 ? flow[flow.length - 1].balanceAfter : user?.config.global.startingCashBalance ?? 0;

  const selectedOccs = useMemo(
    () => (user ? expandEvents(selected + 'T00:00:00', selected + 'T23:59:59') : []),
    [user, selected]
  );

  if (!user) {
    return <><AppBar /><div className="muted-2 tiny">Carregando…</div></>;
  }

  function shiftMonth(delta: number) {
    const d = new Date(Date.UTC(yyyy, mm + delta, 1));
    setCursor(d.toISOString().slice(0, 7));
  }

  return (
    <>
      <AppBar />

      <div className="card">
        <div className="label">Saldo projetado (próximos 30d)</div>
        <div className="display">R$ {projectedEom.toFixed(2)}</div>
      </div>

      <div className="card">
        <div className="label" style={{ marginBottom: 8 }}>Legenda operacional</div>
        <div className="legend">
          {calendars.map((c) => (
            <button
              key={c.id}
              className="item"
              style={{
                background: 'transparent',
                border: 0,
                opacity: c.visible ? 1 : 0.4,
                cursor: 'pointer',
              }}
              onClick={() => toggleCalendarVisible(c.id)}
              title={c.visible ? 'Ocultar' : 'Mostrar'}
            >
              <span className="dot-cal" style={{ background: c.color, width: 10, height: 10 }} />
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="spread" style={{ marginBottom: 8 }}>
          <h3 style={{ margin: 0 }}>{MONTH_NAMES[mm]} {yyyy}</h3>
          <div className="row">
            <button className="btn small" onClick={() => shiftMonth(-1)}>‹</button>
            <button className="btn small" onClick={() => setCursor(today.slice(0, 7))}>hoje</button>
            <button className="btn small" onClick={() => shiftMonth(1)}>›</button>
          </div>
        </div>
        <div className="month-grid">
          {['DOM','SEG','TER','QUA','QUI','SEX','SÁB'].map((d) => (
            <div key={d} className="head">{d}</div>
          ))}
          {days.map((d) => {
            const dayOccs = byDay.get(d.iso) ?? [];
            const isToday = d.iso === today;
            const isSelected = d.iso === selected;
            const dots = Array.from(
              new Set(
                dayOccs
                  .map((o) => calendars.find((c) => c.id === o.event.calendarId)?.color)
                  .filter(Boolean) as string[]
              )
            ).slice(0, 5);
            return (
              <button
                key={d.iso}
                onClick={() => setSelected(d.iso)}
                className={`cell ${d.inMonth ? '' : 'dim'} ${isToday ? 'today' : ''}`}
                style={{
                  textAlign: 'left',
                  border: 0,
                  cursor: 'pointer',
                  background: isSelected ? 'var(--surface-3)' : undefined,
                }}
              >
                <div className="num">{d.iso.slice(8, 10).replace(/^0/, '')}</div>
                <div className="dots">
                  {dots.map((c, i) => (
                    <span key={i} className="dot-cal" style={{ background: c }} />
                  ))}
                </div>
                {dayOccs.length > 0 && (
                  <span className="badge">{dayOccs.length}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="section-title">Agenda · {selected}</div>
      {selectedOccs.length === 0 ? (
        <div className="muted-2 tiny" style={{ padding: 12 }}>Nada agendado nesse dia.</div>
      ) : (
        selectedOccs.map((o) => <EventRow key={o.occurrenceId} occ={o} />)
      )}

      <button className="fab" onClick={() => setComposer(true)} aria-label="Novo">+</button>
      <EventComposer open={composer} onClose={() => setComposer(false)} defaultDate={selected} />
    </>
  );
}
