'use client';

import { occurrenceIsDone, toggleEventDone, deleteEvent, listCalendars } from '@/lib/clientStore';
import type { EventOccurrence } from '@/lib/types';
import { useMemo } from 'react';

const KIND_CLASS: Record<string, string> = {
  EVENT: 'event',
  TASK: 'event',
  INCOME: 'income',
  EXPENSE: 'expense',
  PLANNING: 'planning',
  INVESTMENT: 'investment',
  GOAL: 'goal',
};

const KIND_BADGE: Record<string, { label: string; cls: string }> = {
  INCOME:     { label: '↑ ENTRADA', cls: 'green'  },
  EXPENSE:    { label: '↓ SAÍDA',   cls: 'red'    },
  PLANNING:   { label: '◷ PLAN',    cls: 'yellow' },
  INVESTMENT: { label: '◆ INVEST',  cls: 'blue'   },
  GOAL:       { label: '★ META',    cls: 'purple' },
};

export function EventRow({ occ, showDate = false }: { occ: EventOccurrence; showDate?: boolean }) {
  const calendars = useMemo(() => listCalendars(), []);
  const cal = calendars.find((c) => c.id === occ.event.calendarId);
  const done = occurrenceIsDone(occ);
  const cls = KIND_CLASS[occ.event.kind] ?? 'event';
  const badge = KIND_BADGE[occ.event.kind];

  const time = occ.event.allDay ? 'dia todo' : occ.startsAt.slice(11, 16);
  const amount = occ.event.amount;
  const amountClass = occ.event.kind === 'INCOME' ? 'green' : occ.event.kind === 'EXPENSE' ? 'red' : '';
  const amountStr = amount !== null
    ? `${occ.event.kind === 'EXPENSE' ? '-' : occ.event.kind === 'INCOME' ? '+' : ''}R$ ${Math.abs(amount).toFixed(2)}`
    : null;

  return (
    <div className={`flow-row ${cls} ${done ? 'done' : ''}`}>
      <input
        type="checkbox"
        checked={done}
        onChange={() => toggleEventDone(occ.event.id, occ.startsAt)}
        aria-label="Concluído"
      />
      <div>
        <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
          {badge && <span className={`chip ${badge.cls}`}>{badge.label}</span>}
          {cal && (
            <span className="chip" title={cal.name}>
              <span className="dot-cal" style={{ background: cal.color }} /> {cal.name}
            </span>
          )}
        </div>
        <div style={{ fontWeight: 600, marginTop: 4 }}>{occ.event.title}</div>
        <div className="tiny muted-2" style={{ marginTop: 2 }}>
          {showDate ? `${occ.startsAt.slice(0, 10)} · ` : ''}{time}
          {occ.event.location ? ` · ${occ.event.location}` : ''}
          {occ.event.recurrence.freq !== 'NONE' ? ' · recorrente' : ''}
        </div>
      </div>
      <div className="row" style={{ gap: 8 }}>
        {amountStr && <span className={`numeric amount ${amountClass}`}>{amountStr}</span>}
        <button
          className="btn small ghost"
          aria-label="Excluir"
          title="Excluir"
          onClick={() => {
            if (confirm(`Excluir "${occ.event.title}"?`)) deleteEvent(occ.event.id);
          }}
        >
          ×
        </button>
      </div>
    </div>
  );
}
