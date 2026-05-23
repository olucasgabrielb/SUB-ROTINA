'use client';

import { useMemo, useState } from 'react';
import {
  createEvent,
  listCalendars,
  parseNaturalLanguage,
} from '@/lib/clientStore';
import type { EventKind, Recurrence } from '@/lib/types';

const KIND_LABEL: Record<EventKind, string> = {
  EVENT: 'Compromisso',
  TASK: 'Tarefa',
  INCOME: 'Entrada (Receita)',
  EXPENSE: 'Saída (Despesa)',
  PLANNING: 'Planejamento',
  INVESTMENT: 'Investimento',
  GOAL: 'Meta',
};

export default function EventComposer({
  open,
  onClose,
  defaultDate,
}: {
  open: boolean;
  onClose: () => void;
  defaultDate?: string;
}) {
  const calendars = useMemo(() => listCalendars(), []);
  const [nl, setNl] = useState('');
  const [preview, setPreview] = useState<ReturnType<typeof parseNaturalLanguage>>(null);
  const [calendarId, setCalendarId] = useState<string>(calendars[0]?.id ?? '');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<string>(defaultDate ?? new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState<string>('09:00');
  const [allDay, setAllDay] = useState<boolean>(false);
  const [kind, setKind] = useState<EventKind>('EVENT');
  const [amount, setAmount] = useState<string>('');
  const [recFreq, setRecFreq] = useState<Recurrence['freq']>('NONE');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  function tryParse() {
    setError(null);
    const p = parseNaturalLanguage(nl);
    setPreview(p);
    if (!p) {
      setError('Não consegui entender. Tenta algo como: "Reunião amanhã às 15h" ou "Aluguel todo dia 5 -1500".');
      return;
    }
    setTitle(p.title);
    setDate(p.startsAt.slice(0, 10));
    setTime(p.startsAt.slice(11, 16));
    setAllDay(p.allDay);
    setKind(p.kind);
    if (p.amount !== null) setAmount(String(p.amount));
    setRecFreq(p.recurrence.freq);
    if (p.kind !== 'EVENT') {
      const fin = calendars.find((c) => c.kind === 'FINANCE');
      if (fin) setCalendarId(fin.id);
    }
  }

  function save() {
    setError(null);
    if (!title.trim()) {
      setError('Dá um título pelo menos.');
      return;
    }
    const dt = new Date(date + 'T' + (allDay ? '12:00' : (time || '09:00')) + ':00');
    createEvent({
      title: title.trim(),
      calendarId,
      kind,
      startsAt: dt.toISOString(),
      allDay,
      amount: amount ? Number(amount) : null,
      recurrence: { freq: recFreq, interval: 1 },
    });
    onClose();
    setNl('');
    setTitle('');
    setAmount('');
    setPreview(null);
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Novo item</h3>

        <div className="stack" style={{ marginBottom: 12 }}>
          <label className="label tiny muted">Em linguagem natural</label>
          <input
            className="input"
            placeholder='Ex.: "Reunião amanhã às 15h" ou "Aluguel todo dia 5 -1500"'
            value={nl}
            onChange={(e) => setNl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && tryParse()}
          />
          <div className="row">
            <button className="btn small" onClick={tryParse}>Interpretar</button>
            {preview && (
              <span className="chip blue">
                {preview.title} · {preview.startsAt.slice(0, 10)} {!preview.allDay ? preview.startsAt.slice(11, 16) : 'dia todo'} · {KIND_LABEL[preview.kind]}
              </span>
            )}
          </div>
        </div>

        <div className="stack">
          <div>
            <label className="label tiny muted">Título</label>
            <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="row wrap">
            <div className="grow">
              <label className="label tiny muted">Calendário</label>
              <select className="select" value={calendarId} onChange={(e) => setCalendarId(e.target.value)}>
                {calendars.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="grow">
              <label className="label tiny muted">Tipo</label>
              <select className="select" value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
                {Object.entries(KIND_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="row wrap">
            <div className="grow">
              <label className="label tiny muted">Data</label>
              <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="grow">
              <label className="label tiny muted">Hora</label>
              <input className="input" type="time" value={time} disabled={allDay} onChange={(e) => setTime(e.target.value)} />
            </div>
            <label className="row tiny muted" style={{ alignItems: 'center', paddingTop: 18 }}>
              <input type="checkbox" checked={allDay} onChange={(e) => setAllDay(e.target.checked)} />
              o dia todo
            </label>
          </div>

          {(kind === 'INCOME' || kind === 'EXPENSE' || kind === 'INVESTMENT' || kind === 'GOAL') && (
            <div>
              <label className="label tiny muted">Valor (R$)</label>
              <input className="input" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          )}

          <div>
            <label className="label tiny muted">Recorrência</label>
            <select className="select" value={recFreq} onChange={(e) => setRecFreq(e.target.value as Recurrence['freq'])}>
              <option value="NONE">Não repete</option>
              <option value="DAILY">Diária</option>
              <option value="WEEKLY">Semanal</option>
              <option value="MONTHLY">Mensal</option>
              <option value="YEARLY">Anual</option>
            </select>
          </div>

          {error && <div className="alert">{error}</div>}

          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
            <button className="btn ghost" onClick={onClose}>Cancelar</button>
            <button className="btn primary" onClick={save}>Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}
