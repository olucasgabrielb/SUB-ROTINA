'use client';

import { useState, useTransition } from 'react';
import {
  addTask,
  checkInWork,
  checkOutWork,
  setStudyHours,
  toggleTask,
} from '@/lib/actions';
import type { DailyLog, TaskItem } from '@/lib/types';

export default function ProductivityColumn({ log }: { log: DailyLog }) {
  return (
    <div>
      <UFRAModule log={log} />
      <C20AKanban log={log} />
      <ResumifyFunnel log={log} />
    </div>
  );
}

function UFRAModule({ log }: { log: DailyLog }) {
  const [hours, setHours] = useState<number>(log.studyHours);
  const [, start] = useTransition();
  return (
    <div className="panel">
      <h2>UFRA · AGRONOMIA</h2>
      <h3>Estudo do dia</h3>
      <div className="row">
        <input
          className="input"
          type="number"
          min={0}
          step={0.25}
          value={hours}
          onChange={(e) => setHours(parseFloat(e.target.value) || 0)}
          style={{ maxWidth: 140 }}
        />
        <button
          className="btn"
          onClick={() => start(() => { setStudyHours(log.date, hours); })}
        >
          Salvar horas
        </button>
        <span className="muted tiny">horas hoje</span>
      </div>
      <div className="section-title">Tarefas do dia</div>
      <TaskList log={log} filter="UFRA" />
    </div>
  );
}

function C20AKanban({ log }: { log: DailyLog }) {
  const c20a = log.tasks.filter((t) => t.context === 'C20A');
  const backlog = c20a.filter((t) => !t.done);
  const done = c20a.filter((t) => t.done);
  return (
    <div className="panel">
      <h2>C20A · KANBAN</h2>
      <h3>Desenvolvimento do portal</h3>
      <div className="kanban">
        <div className="col">
          <h4>Backlog</h4>
          {backlog.slice(0, 3).map((t) => (
            <div key={t.id} className="card">{t.title}</div>
          ))}
        </div>
        <div className="col">
          <h4>Doing</h4>
          {backlog.slice(3, 5).map((t) => (
            <div key={t.id} className="card">{t.title}</div>
          ))}
        </div>
        <div className="col">
          <h4>Review</h4>
        </div>
        <div className="col">
          <h4>Done</h4>
          {done.map((t) => (
            <div key={t.id} className="card" style={{ opacity: 0.6 }}>{t.title}</div>
          ))}
        </div>
      </div>
      <div className="section-title">Tarefas C20A</div>
      <TaskList log={log} filter="C20A" />
    </div>
  );
}

function ResumifyFunnel({ log }: { log: DailyLog }) {
  const stages = ['Lead', 'Contato', 'Proposta', 'Pago', 'Entregue'];
  return (
    <div className="panel">
      <h2>RESUMIFY · FUNIL</h2>
      <h3>Pipeline de clientes</h3>
      <div className="kanban">
        {stages.map((s) => (
          <div key={s} className="col" style={{ minHeight: 60 }}>
            <h4>{s}</h4>
          </div>
        ))}
      </div>
      <div className="tiny muted" style={{ marginTop: 6 }}>
        Fronteira aberta: quando o Resumify gera caixa, é <em>dailyGain</em>, <em>EntradaTesouraria</em> ou renda discricionária? Decida explicitamente.
      </div>
      <div className="section-title">Tarefas Resumify</div>
      <TaskList log={log} filter="RESUMIFY" />
      <CheckInBox log={log} />
    </div>
  );
}

function TaskList({ log, filter }: { log: DailyLog; filter: TaskItem['context'] }) {
  const [pending, start] = useTransition();
  const [title, setTitle] = useState('');
  const items = log.tasks.filter((t) => t.context === filter);
  return (
    <div>
      <ul className="clean">
        {items.length === 0 && <li className="muted tiny">Nenhuma tarefa.</li>}
        {items.map((t) => (
          <li key={t.id}>
            <label className={`task-row ${t.done ? 'done' : ''}`}>
              <input
                type="checkbox"
                checked={t.done}
                disabled={pending}
                onChange={() => start(() => { toggleTask(log.date, t.id); })}
              />
              <span className="ti">{t.title}</span>
              <span className={`tag ${t.context}`}>{t.context}</span>
            </label>
          </li>
        ))}
      </ul>
      <div className="row" style={{ marginTop: 6 }}>
        <input
          className="input"
          placeholder="Nova tarefa…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button
          className="btn"
          disabled={!title.trim() || pending}
          onClick={() => {
            const t = title.trim();
            setTitle('');
            start(() => { addTask(log.date, t, filter); });
          }}
        >
          + Adicionar
        </button>
      </div>
    </div>
  );
}

function CheckInBox({ log }: { log: DailyLog }) {
  const [, start] = useTransition();
  const wc = log.workCheckIn;
  if (!wc) return null;
  return (
    <div className="panel" style={{ marginTop: 12, marginBottom: 0 }}>
      <h2>CHURRASQUEIRO · TER–SÁB</h2>
      <h3>Check-in da diária</h3>
      <div className="spread">
        <div>
          <div className="tiny muted">
            {wc.checkedIn
              ? `Entrou às ${wc.shiftStart ? new Date(wc.shiftStart).toLocaleTimeString('pt-BR') : '—'}`
              : 'Ainda sem check-in.'}
          </div>
          {wc.shiftEnd && (
            <div className="tiny muted">
              Saiu às {new Date(wc.shiftEnd).toLocaleTimeString('pt-BR')} — diária registrada R$ {wc.expectedGain.toFixed(2)}
            </div>
          )}
        </div>
        <div className="row">
          {!wc.checkedIn && (
            <button className="btn primary" onClick={() => start(() => { checkInWork(log.date); })}>
              Check-in
            </button>
          )}
          {wc.checkedIn && !wc.shiftEnd && (
            <button className="btn success" onClick={() => start(() => { checkOutWork(log.date); })}>
              Check-out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
